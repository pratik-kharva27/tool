const router = require('express').Router();
const { randomUUID } = require('node:crypto');
const { authenticate } = require('../middleware/auth');
const { requirePermission } = require('../middleware/rbac');
const { query, transaction } = require('../config/database');

const run = fn => (req, res, next) => fn(req, res, next).catch(next);
const invalid = (res, error) => res.status(400).json({ error });
router.use(authenticate, (req, res, next) => {
  if (!req.user.orgId) return res.status(403).json({ error: 'Join an organization to use team chat.' });
  next();
});

const access = `FROM conversations c LEFT JOIN conversation_members m ON m.room=c.id AND m.person=?
  WHERE c.org_id=? AND (c.kind='channel' OR m.person IS NOT NULL)`;
const directory = "SELECT id, CONCAT_WS(' ',first_name,last_name) AS name FROM users WHERE org_id=?";
router.get('/', run(async (req, res) => {
  const {id,orgId} = req.user;
  const rooms = await query(`SELECT c.id,c.kind,c.title,
    (SELECT COUNT(*) FROM conversation_posts p WHERE p.room=c.id AND p.sender<>? AND p.seq>COALESCE(m.last_seen,0)) AS unread,
    (SELECT COUNT(*) FROM conversation_posts p WHERE p.room=c.id AND p.mention=? AND p.seq>COALESCE(m.last_seen,0)) AS mentions,
    (SELECT GROUP_CONCAT(person) FROM conversation_members WHERE room=c.id AND person<>? AND c.kind='direct') AS peer
    ${access} ORDER BY unread DESC,c.title`, [id,id,id,id,orgId]);
  res.json({ rooms, people: await query(directory, [orgId]), me:id });
}));

function notify(req, members) {
  const io = req.app.get('io');
  for (const member of members) io.to('user:' + member.id).emit('conversations:update');
}

router.post('/', run(async (req, res) => {
  const {kind, people = [], title = ''} = req.body;
  if (!['direct','group','channel'].includes(kind) || typeof title !== 'string' ||
      !Array.isArray(people) || people.length > 100 || people.some(id => typeof id !== 'string'))
    return invalid(res,'Choose a conversation type and members.');
  const ids = [...new Set([req.user.id,...people])].sort();
  if ((kind === 'direct' && ids.length !== 2) || (kind === 'group' && ids.length < 3) ||
      (kind !== 'direct' && (!title.trim() || title.length > 80))) return invalid(res,'Check the name and number of members.');
  const org = await query(directory,[req.user.orgId]);
  if (!ids.every(id => org.some(p => p.id === id))) return invalid(res,'Select colleagues from this organization.');
  const key = kind === 'channel' ? 'c:'+title.trim() : kind === 'direct' ? 'd:'+ids.join(':') : null;
  const room = await transaction(async db => {
    const id = randomUUID();
    await db.execute(`INSERT INTO conversations (id,org_id,kind,title,identity_key) VALUES (?,?,?,?,?)
      ON DUPLICATE KEY UPDATE id=id`,[id,req.user.orgId,kind,kind === 'direct' ? 'Private chat' : title.trim(),key]);
    if (key) {
      const [[existing]] = await db.execute('SELECT id FROM conversations WHERE org_id=? AND identity_key=?',[req.user.orgId,key]);
      if (existing.id !== id) return existing.id;
    }
    if (kind !== 'channel') for (const user of ids)
      await db.execute('INSERT INTO conversation_members (room,person) VALUES (?,?)',[id,user]);
    return id;
  });
  notify(req,org.filter(p => kind === 'channel' || ids.includes(p.id)));
  res.status(201).json({id:room});
}));

router.use('/:room',run(async (req,res,next) => {
  const [room] = await query('SELECT c.id,c.kind '+access+' AND c.id=?',[req.user.id,req.user.orgId,req.params.room]);
  if (!room) return res.sendStatus(404);
  req.members = await query(`SELECT u.id,CAST(COALESCE(m.last_seen,0) AS UNSIGNED) AS seen FROM users u
    LEFT JOIN conversation_members m ON m.room=? AND m.person=u.id
    WHERE u.org_id=? AND (?='channel' OR m.person IS NOT NULL)`,[room.id,req.user.orgId,room.kind]);
  next();
}));

const attachmentJoin = `LEFT JOIN files f ON f.id=p.attachment AND f.user_id=p.sender
  AND NOT EXISTS (SELECT 1 FROM file_locations l WHERE l.file_id=f.id AND l.deleted_at IS NOT NULL)
  AND EXISTS (SELECT 1 FROM users owner WHERE owner.id=f.user_id AND owner.org_id=?)`;
router.get('/:room',run(async (req,res) => {
  const posts = await query(`SELECT p.*,f.original_name AS filename FROM conversation_posts p
    ${attachmentJoin} WHERE p.room=? ORDER BY p.seq DESC LIMIT 100`,[req.user.orgId,req.params.room]);
  const reactions = posts.length ? await query(`SELECT r.* FROM conversation_reactions r JOIN conversation_posts p ON p.seq=r.post
    WHERE p.room=? AND p.seq>=?`,[req.params.room,posts[posts.length-1].seq]) : [];
  res.json({posts:posts.reverse(),members:req.members,reactions});
}));

router.post('/:room',run(async (req,res) => {
  const {body='',attachment=null,mention=null} = req.body;
  if (typeof body !== 'string' || (!body.trim() && !attachment) || body.length > 4000 ||
      (mention !== null && !req.members.some(p => p.id === mention && p.id !== req.user.id)))
    return invalid(res,'Write a message and select a valid recipient.');
  if (attachment !== null && (typeof attachment !== 'string' || !(await query(`SELECT f.id FROM files f
    LEFT JOIN file_locations l ON l.file_id=f.id WHERE f.id=? AND f.user_id=? AND l.deleted_at IS NULL`,
    [attachment,req.user.id])).length)) return invalid(res,'Select an available file you own.');
  const result = await query('INSERT INTO conversation_posts(room,sender,body,mention,attachment) VALUES (?,?,?,?,?)',
    [req.params.room,req.user.id,body.trim(),mention,attachment]);
  notify(req,req.members);
  res.status(201).json({seq:result.insertId});
}));

router.get('/:room/:seq/file',requirePermission('file:download'),run(async (req,res) => {
  const [file] = await query(`SELECT f.file_path,f.original_name FROM conversation_posts p ${attachmentJoin}
    WHERE p.room=? AND p.seq=? AND f.id IS NOT NULL`,[req.user.orgId,req.params.room,req.params.seq]);
  if (!file) return res.sendStatus(404);
  res.download(file.file_path,file.original_name);
}));

router.post('/:room/:seq/:action',run(async (req,res) => {
  const {room,seq,action} = req.params;
  if (!Number.isSafeInteger(Number(seq)) || !(await query('SELECT seq FROM conversation_posts WHERE room=? AND seq=?',[room,seq])).length)
    return res.sendStatus(404);
  if (action === 'read') {
    if (req.members.find(m => m.id === req.user.id)?.seen >= Number(seq)) return res.sendStatus(204);
    await query(`INSERT INTO conversation_members(room,person,last_seen) VALUES (?,?,?)
      ON DUPLICATE KEY UPDATE last_seen=GREATEST(last_seen,?)`,[room,req.user.id,seq,seq]);
  } else if (action === 'react') {
    const {emoji} = req.body;
    if (!['','like','heart','celebrate'].includes(emoji)) return invalid(res,'Choose a supported reaction.');
    if (emoji) await query(`INSERT INTO conversation_reactions(post,person,emoji) VALUES (?,?,?)
      ON DUPLICATE KEY UPDATE emoji=?`,[seq,req.user.id,emoji,emoji]);
    else await query('DELETE FROM conversation_reactions WHERE post=? AND person=?',[seq,req.user.id]);
  } else return res.sendStatus(404);
  notify(req,req.members);
  res.sendStatus(204);
}));

module.exports = router;
