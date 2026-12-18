const router = require('express').Router();
const { randomUUID } = require('node:crypto');
const { query, transaction } = require('../config/database');

const route = handler => (req, res, next) => handler(req, res).catch(next);
const hostOnly = async (req, res, next) => {
  try {
    const [room] = await query("SELECT id FROM meetings WHERE id = ? AND host_user_id = ? AND status = 'active'",
      [req.params.id, req.user.id]);
    if (!room) return res.status(403).json({ error: 'Only the current host can manage admission.' });
    next();
  } catch (error) { next(error); }
};

router.get('/:id/lobby', hostOnly, route(async (req, res) => {
  const guests = await query(
    `SELECT l.id, u.first_name, u.last_name FROM meeting_lobby l JOIN users u ON u.id = l.user_id
     WHERE l.meeting_id = ? AND l.decision = 'waiting' AND l.requested_at > NOW() - INTERVAL 15 MINUTE
     ORDER BY l.requested_at`, [req.params.id]);
  res.json({ guests });
}));

router.post('/:id/lobby/:request', hostOnly, route(async (req, res) => {
  const { decision } = req.body;
  if (!['admit', 'decline'].includes(decision)) return res.sendStatus(400);
  const params = [req.params.id, req.params.request];
  const [guest] = await query('SELECT user_id FROM meeting_lobby WHERE meeting_id = ? AND id = ?', params);
  if (!guest) return res.sendStatus(404);
  const result = await query(
    "UPDATE meeting_lobby SET decision = ? WHERE meeting_id = ? AND id = ? AND decision = 'waiting' AND requested_at > NOW() - INTERVAL 15 MINUTE",
    [decision, ...params]);
  if (!result.affectedRows) return res.sendStatus(409);
  const io = req.app.get('io');
  io.to('user:' + guest.user_id).emit('lobby:decision', req.params.request);
  io.to('user:' + req.user.id).emit('lobby:update', req.params.id);
  res.sendStatus(204);
}));

router.delete('/:id/lobby/:request', route(async (req, res) => {
  await query('DELETE FROM meeting_lobby WHERE meeting_id = ? AND user_id = ? AND id = ?',
    [req.params.id, req.user.id, req.params.request]);
  const [meeting] = await query('SELECT host_user_id FROM meetings WHERE id = ?', [req.params.id]);
  if (meeting) req.app.get('io').to('user:' + meeting.host_user_id).emit('lobby:update', req.params.id);
  res.sendStatus(204);
}));

const selectTools = `SELECT t.*, m.host_user_id FROM meeting_tools t
  JOIN meetings m ON m.id = t.meeting_id JOIN meeting_participants p ON p.meeting_id = m.id
  WHERE m.id = ? AND p.user_id = ? AND m.status = 'active' AND p.status = 'active'`;

function snapshot(row, userId) {
  const { notes, revision, poll } = row;
  const result = { notes: notes || '', revision, poll: null };
  if (poll) {
    const counts = poll.options.map(() => 0);
    for (const vote of Object.values(poll.votes)) counts[vote]++;
    result.poll = {
      id: poll.id, question: poll.question, options: poll.options, closed: poll.closed,
      quiz: poll.correct !== null, selection: poll.votes[userId] ?? null,
      counts: poll.closed || row.host_user_id === userId ? counts : null,
      correct: poll.closed ? poll.correct : null,
    };
  }
  return result;
}

router.get('/:id/tools', route(async (req, res) => {
  const [row] = await query(selectTools, [req.params.id, req.user.id]);
  if (!row) return res.sendStatus(403);
  res.json(snapshot(row, req.user.id));
}));

router.post('/:id/tools', route(async (req, res) => {
  const { action, question, options, correct = null, selection, id, notes, revision } = req.body;
  const result = await transaction(async db => {
    const [[row]] = await db.execute(selectTools + ' FOR UPDATE', [req.params.id, req.user.id]);
    if (!row) return { error: 'Join the meeting first.' };
    if (action === 'notes') {
      if (typeof notes !== 'string' || notes.length > 10000) return { error: 'Notes can contain up to 10,000 characters.' };
      if (row.revision !== revision) return { error: 'Someone updated these notes. Copy your draft before reloading.' };
      await db.execute('UPDATE meeting_tools SET notes = ?, revision = revision + 1 WHERE meeting_id = ?', [notes, row.meeting_id]);
      row.notes = notes;
      row.revision++;
      return snapshot(row, req.user.id);
    }
    if (action !== 'vote' && row.host_user_id !== req.user.id) return { error: 'Only the host can manage a poll.' };
    if (action === 'start') {
      if (row.poll && !row.poll.closed) return { error: 'Close the current poll first.' };
      if (typeof question !== 'string' || !question.trim() || question.length > 200 ||
          !Array.isArray(options) || options.length < 2 || options.length > 6 ||
          options.some(o => typeof o !== 'string' || !o.trim() || o.length > 100) ||
          new Set(options.map(o => o.trim().toLowerCase())).size !== options.length ||
          (correct !== null && (!Number.isInteger(correct) || !options[correct]))) {
        return { error: 'Enter a question and two to six different answers.' };
      }
      row.poll = { id: randomUUID(), question: question.trim(), options: options.map(o => o.trim()), correct, votes: {}, closed: false };
    } else {
      if (!row.poll || row.poll.closed || row.poll.id !== id) return { error: 'This poll is no longer open.' };
      if (action === 'close') row.poll.closed = true;
      else if (action === 'vote' && Number.isInteger(selection) && row.poll.options[selection]) {
        if (Object.hasOwn(row.poll.votes, req.user.id)) return { error: 'Your vote was already recorded.' };
        row.poll.votes[req.user.id] = selection;
      } else return { error: 'Choose an answer.' };
    }
    await db.execute('UPDATE meeting_tools SET poll = ? WHERE meeting_id = ?', [JSON.stringify(row.poll), row.meeting_id]);
    return snapshot(row, req.user.id);
  });
  if (result.error) return res.status(409).json(result);
  const io = req.app.get('io');
  if (action !== 'vote') io.to('meeting:' + req.params.id).emit('tools:update', action);
  res.json(result);
}));

module.exports = router;
