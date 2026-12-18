const { query } = require('../config/database');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const { setUserOnline, setUserOffline } = require('../config/redis');

/**
 * WebRTC Signaling Service
 *
 * Handles WebSocket connections for:
 * 1. Remote control session signaling (P2P)
 * 2. Meeting room signaling (SFU via mediasoup)
 * 3. Real-time chat
 * 4. Presence/online status
 */
function setupSignaling(io) {
  // Authentication middleware for Socket.IO
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token || socket.handshake.query.token;
      if (!token) {
        return next(new Error('Authentication required'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      if (!decoded.userId || decoded.purpose) return next(new Error('Please sign in again.'));
      const [state]=await query('SELECT generation FROM account_state WHERE user_id=?',[decoded.userId]);
      if ((state?.generation??0)!==(decoded.generation??0)) return next(new Error('Please sign in again.'));
      socket.userId = decoded.userId;
      socket.userEmail = decoded.email;
      socket.userRole = decoded.role;
      next();
    } catch (err) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`User connected: ${socket.userId} (${socket.id})`);

    // Track online status
    setUserOnline(socket.userId, socket.id);

    // Join user's personal room for direct messages
    socket.join(`user:${socket.userId}`);

    // ─── Remote Control Signaling ────────────────────────────

    /**
     * Host creates a remote session room
     */
    socket.on('session:create', ({ sessionId }) => {
      socket.join(`session:${sessionId}`);
      socket.sessionId = sessionId;
      socket.sessionRole = 'host';
      console.log(`Session created: ${sessionId} by ${socket.userId}`);
    });

    /**
     * Client joins a remote session
     */
    socket.on('session:join', ({ sessionId }) => {
      socket.join(`session:${sessionId}`);
      socket.sessionId = sessionId;
      socket.sessionRole = 'client';

      // Notify the host
      socket.to(`session:${sessionId}`).emit('session:peer-joined', {
        userId: socket.userId,
        socketId: socket.id,
      });
    });

    /**
     * WebRTC offer (from client to host or vice versa)
     */
    socket.on('session:offer', ({ sessionId, offer, targetSocketId }) => {
      if (targetSocketId) {
        io.to(targetSocketId).emit('session:offer', {
          offer,
          fromSocketId: socket.id,
          fromUserId: socket.userId,
        });
      } else {
        socket.to(`session:${sessionId}`).emit('session:offer', {
          offer,
          fromSocketId: socket.id,
          fromUserId: socket.userId,
        });
      }
    });

    /**
     * WebRTC answer
     */
    socket.on('session:answer', ({ sessionId, answer, targetSocketId }) => {
      if (targetSocketId) {
        io.to(targetSocketId).emit('session:answer', {
          answer,
          fromSocketId: socket.id,
        });
      } else {
        socket.to(`session:${sessionId}`).emit('session:answer', {
          answer,
          fromSocketId: socket.id,
        });
      }
    });

    /**
     * ICE candidate exchange
     */
    socket.on('session:ice-candidate', ({ sessionId, candidate, targetSocketId }) => {
      if (targetSocketId) {
        io.to(targetSocketId).emit('session:ice-candidate', {
          candidate,
          fromSocketId: socket.id,
        });
      } else {
        socket.to(`session:${sessionId}`).emit('session:ice-candidate', {
          candidate,
          fromSocketId: socket.id,
        });
      }
    });

    /**
     * Remote input events (keyboard, mouse) from controller to host
     */
    socket.on('session:input', ({ sessionId, inputEvent }) => {
      socket.to(`session:${sessionId}`).emit('session:input', {
        inputEvent,
        fromUserId: socket.userId,
      });
    });

    /**
     * Clipboard sync between host and client
     */
    socket.on('session:clipboard', ({ sessionId, clipboardData }) => {
      socket.to(`session:${sessionId}`).emit('session:clipboard', {
        clipboardData,
        fromUserId: socket.userId,
      });
    });

    /**
     * Session quality/settings updates
     */
    socket.on('session:quality', ({ sessionId, quality }) => {
      socket.to(`session:${sessionId}`).emit('session:quality', { quality });
    });

    /**
     * End remote session
     */
    socket.on('session:end', ({ sessionId }) => {
      io.to(`session:${sessionId}`).emit('session:ended', {
        endedBy: socket.userId,
      });

      // Remove all sockets from room
      io.in(`session:${sessionId}`).socketsLeave(`session:${sessionId}`);
    });

    // ─── Meeting Signaling ───────────────────────────────────

    /**
     * Join meeting room
     */
    function departMeeting(graceMs = 0) {
      const meetingId = socket.meetingId;
      if (!meetingId) return;
      const room = 'meeting:' + meetingId;
      socket.meetingId = null;
      socket.leave(room);
      io.to(room).emit('meeting:peer-left', { socketId: socket.id, userId: socket.userId });
      const finalize = async () => {
        const members = io.sockets.adapter.rooms.get(room) || [];
        for (const id of members) {
          if (io.sockets.sockets.get(id)?.userId === socket.userId) return;
        }
        try {
          await query("UPDATE meeting_participants SET status = 'left', left_at = NOW() WHERE meeting_id = ? AND user_id = ? AND status = 'active'",
            [meetingId, socket.userId]);
        } catch (err) {
          console.error('Could not update attendance', err.message);
          return false;
        }
      };
      if (graceMs) setTimeout(finalize, graceMs).unref();
      else return finalize();
    }

    socket.on('meeting:join', async ({ meetingId, displayName }) => {
      try {
        const [member] = await query(
          `SELECT p.status, m.enable_chat,m.host_user_id,
           EXISTS(SELECT 1 FROM room_modes b WHERE b.meeting_id=m.id AND b.webinar=TRUE) AS webinar,
           EXISTS(SELECT 1 FROM meeting_chat_settings c WHERE c.meeting_id = m.id) AS save_chat,
           EXISTS(SELECT 1 FROM recordings r WHERE r.meeting_id = m.id AND r.status = 'recording') AS recording
           FROM meeting_participants p JOIN meetings m ON p.meeting_id = m.id
           WHERE p.meeting_id = ? AND p.user_id = ? AND m.status = 'active' AND p.status = 'active'`,
          [meetingId, socket.userId]);
        if (!socket.connected || socket.meetingId === meetingId) return;
        if (!member) return socket.emit('meeting:expired');
        if (socket.meetingId) departMeeting();
        socket.audience=Boolean(member.webinar && member.host_user_id!==socket.userId);
        socket.chatEnabled = Boolean(member.enable_chat);
        socket.saveChat = Boolean(member.save_chat && member.enable_chat);
        socket.emit('meeting:recording', { active: Boolean(member.recording) });
      } catch (error) {
        console.error('Meeting admission failed', error.message);
        return;
      }
      socket.join(`meeting:${meetingId}`);
      socket.meetingId = meetingId;
      socket.handRaised = false;
      socket.displayName = typeof displayName === 'string' ? displayName.slice(0, 255) : 'Participant';
      if (socket.saveChat) {
        query(`SELECT id, sender_id AS userId, display_name AS displayName, message, sent_at AS timestamp, edited
          FROM meeting_messages WHERE meeting_id = ? ORDER BY seq DESC LIMIT 100`, [meetingId])
          .then(rows => {
            if (socket.meetingId === meetingId) socket.emit('chat:history', rows.reverse());
          }).catch(() => socket.emit('chat:error', 'Could not load older messages.'));
      }

      // Get all participants in the room
      const room = io.sockets.adapter.rooms.get(`meeting:${meetingId}`);
      const participants = [];
      if (room) {
        for (const id of room) {
          const s = io.sockets.sockets.get(id);
          if (s && s.id !== socket.id) {
            participants.push({
              socketId: s.id,
              userId: s.userId,
              displayName: s.displayName,
              audience:s.audience,
              handRaised: s.handRaised,
            });
          }
        }
      }

      // Send existing participants to the new joiner
      socket.emit('meeting:participants', { participants });

      // Notify others about new participant
      socket.to(`meeting:${meetingId}`).emit('meeting:peer-joined', {
        socketId: socket.id,
        userId: socket.userId,
        displayName, audience:socket.audience,
      });
    });

    /**
     * Meeting WebRTC offer (for SFU or mesh)
     */
    socket.on('meeting:offer', ({ meetingId, offer, targetSocketId }) => {
      const peer=io.sockets.sockets.get(targetSocketId);
      if(!socket.meetingId||socket.meetingId!==meetingId||peer?.meetingId!==meetingId||(socket.audience&&peer.audience))return;
      io.to(targetSocketId).emit('meeting:offer', {
        offer,
        fromSocketId: socket.id,
        fromUserId: socket.userId,
      });
    });

    socket.on('meeting:answer', ({ meetingId, answer, targetSocketId }) => {
      const peer=io.sockets.sockets.get(targetSocketId);
      if(!socket.meetingId||socket.meetingId!==meetingId||peer?.meetingId!==meetingId||(socket.audience&&peer.audience))return;
      io.to(targetSocketId).emit('meeting:answer', {
        answer,
        fromSocketId: socket.id,
      });
    });

    socket.on('meeting:ice-candidate', ({ meetingId, candidate, targetSocketId }) => {
      const peer=io.sockets.sockets.get(targetSocketId);
      if(!socket.meetingId||socket.meetingId!==meetingId||peer?.meetingId!==meetingId||(socket.audience&&peer.audience))return;
      io.to(targetSocketId).emit('meeting:ice-candidate', {
        candidate,
        fromSocketId: socket.id,
      });
    });

    /**
     * Media state changes (mute/unmute, camera on/off)
     */
    socket.on('meeting:caption', text => {
      if (socket.audience || !socket.meetingId || typeof text !== 'string' || !text.trim() || text.length > 1500) return;
      const now = Date.now();
      if (now - (socket.lastCaption || 0) < 150) return;
      socket.lastCaption = now;
      io.to('meeting:' + socket.meetingId).emit('meeting:caption', {
        speaker: socket.displayName || 'Participant', text: text.trim(), time: now,
      });
    });

    socket.on('meeting:feedback', ({ handRaised, reaction } = {}) => {
      if (!socket.meetingId) return;
      const feedback = { socketId: socket.id, name: socket.displayName || 'Participant' };
      if (typeof handRaised === 'boolean') {
        socket.handRaised = handRaised;
        feedback.handRaised = handRaised;
      } else if (['clap', 'like', 'celebrate'].includes(reaction)) {
        feedback.reaction = reaction;
      } else return;
      io.to('meeting:' + socket.meetingId).emit('meeting:feedback', feedback);
    });

    socket.on('meeting:media-state', ({ meetingId, audio, video, screenShare }) => {
      socket.to(`meeting:${meetingId}`).emit('meeting:media-state', {
        socketId: socket.id,
        userId: socket.userId,
        audio,
        video,
        screenShare,
      });
    });

    /**
     * Screen share start/stop
     */
    socket.on('meeting:screen-share', ({ meetingId, action }) => {
      socket.to(`meeting:${meetingId}`).emit('meeting:screen-share', {
        socketId: socket.id,
        userId: socket.userId,
        action, // 'start' or 'stop'
      });
    });

    /**
     * Leave meeting
     */
    socket.on('meeting:leave', async ({ meetingId }, acknowledge) => {
      const joined = socket.meetingId === meetingId;
      const success = joined && await departMeeting() !== false;
      if (typeof acknowledge === 'function') acknowledge(success);
    });

    // ─── Real-time Chat ──────────────────────────────────────

    socket.on('chat:message', async ({ roomId, message } = {}) => {
      if (!socket.rooms.has(roomId) || typeof message !== 'string' || !message.trim() || message.length > 4000) return;
      const meeting = socket.meetingId && roomId === 'meeting:' + socket.meetingId;
      if (meeting && !socket.chatEnabled) return;
      const chat = {
        id: uuidv4(), userId: socket.userId, displayName: socket.displayName || 'Participant',
        message: message.trim(), type: 'text', timestamp: new Date(),
      };
      try {
        if (meeting && socket.saveChat) {
          await query(`INSERT INTO meeting_messages (id, meeting_id, sender_id, display_name, message, sent_at)
            VALUES (?, ?, ?, ?, ?, ?)`, [chat.id, socket.meetingId, chat.userId, chat.displayName, chat.message, chat.timestamp]);
        }
        io.to(roomId).emit('chat:message', chat);
      } catch {
        socket.emit('chat:error', 'Message was not sent. Please try again.');
      }
    });

    socket.on('chat:edit', async ({ id, message } = {}) => {
      const meetingId = socket.meetingId;
      if (!meetingId || !socket.saveChat || typeof message !== 'string' || !message.trim() || message.length > 4000) return;
      try {
        const result = await query(
          'UPDATE meeting_messages SET message = ?, edited = TRUE WHERE id = ? AND meeting_id = ? AND sender_id = ?',
          [message.trim(), id, meetingId, socket.userId]);
        if (result.affectedRows) io.to('meeting:' + meetingId).emit('chat:edited', { id, message: message.trim() });
      } catch {
        socket.emit('chat:error', 'Could not save that edit.');
      }
    });

    // ─── Whiteboard / Annotation ─────────────────────────────

    socket.on('whiteboard:draw', ({ roomId, drawData }) => {
      socket.to(roomId).emit('whiteboard:draw', {
        drawData,
        userId: socket.userId,
      });
    });

    socket.on('whiteboard:clear', ({ roomId }) => {
      socket.to(roomId).emit('whiteboard:clear', { userId: socket.userId });
    });

    // ─── File Transfer Progress ──────────────────────────────

    socket.on('file:progress', ({ sessionId, fileId, progress, speed }) => {
      socket.to(`session:${sessionId}`).emit('file:progress', {
        fileId,
        progress,
        speed,
        fromUserId: socket.userId,
      });
    });

    // ─── Disconnect ──────────────────────────────────────────

    socket.on('disconnect', (reason) => {
      console.log(`User disconnected: ${socket.userId} (${reason})`);

      setUserOffline(socket.userId);

      // Notify session peers
      if (socket.sessionId) {
        socket.to(`session:${socket.sessionId}`).emit('session:peer-disconnected', {
          userId: socket.userId,
          socketId: socket.id,
        });
      }

      departMeeting(reason === 'client namespace disconnect' ? 0 : 15000);
    });
  });

  return io;
}

module.exports = { setupSignaling };
