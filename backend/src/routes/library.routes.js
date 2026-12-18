const express = require('express');
const crypto = require('node:crypto');
const fs = require('node:fs/promises');
const { query, transaction } = require('../config/database');
const { requirePermission } = require('../middleware/rbac');

const run = handler => (req,res,next) => handler(req,res,next).catch(next);
const digest = value => crypto.createHash('sha256').update(value).digest('hex');
const missing = res => res.status(404).json({error:'This item is no longer available.'});
const active = ' LEFT JOIN file_locations l ON l.file_id=f.id ';
const own = 'SELECT f.* FROM files f'+active+'WHERE f.id=? AND f.user_id=? AND l.deleted_at IS NULL';
const receive = requirePermission('file:download');
const manage = requirePermission('file:upload');

exports.download = run(async (req,res) => {
  res.set({'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer'});
  const [f] = await query(`SELECT f.file_path,f.original_name FROM file_links k JOIN files f ON f.id=k.file_id
    ${active} WHERE k.digest=? AND k.expires_at>UTC_TIMESTAMP() AND l.deleted_at IS NULL`,[digest(req.params.code)]);
  if (!f) return missing(res);
  res.type('application/octet-stream').download(f.file_path,f.original_name);
});

exports.library = (upload,checksum) => {
  const router = express.Router();
  const shared = ` FROM folder_readers r JOIN file_folders d ON d.id=r.folder_id
    JOIN users u ON u.id=d.owner_id WHERE r.reader_id=? AND u.org_id=?`;
  router.get('/shared',receive,run(async(req,res)=>{
    res.json(await query('SELECT d.id,d.name,u.email'+shared,[req.user.id,req.user.orgId]));
  }));
  router.get('/shared/:folder',receive,run(async(req,res)=>{
    const [folder] = await query('SELECT d.id'+shared+' AND d.id=?',[req.user.id,req.user.orgId,req.params.folder]);
    if (!folder) return missing(res);
    res.json(await query('SELECT f.id,f.original_name,f.size_bytes FROM files f'+active+
      'JOIN file_folders d ON d.owner_id=f.user_id AND d.id=l.folder_id WHERE l.folder_id=? AND l.deleted_at IS NULL',[folder.id]));
  }));
  router.get('/shared/:folder/:file',receive,run(async(req,res)=>{
    const [f] = await query(`SELECT f.file_path,f.original_name FROM files f ${active}
      JOIN file_folders d ON d.id=l.folder_id AND d.owner_id=f.user_id JOIN folder_readers r ON r.folder_id=d.id
      JOIN users u ON u.id=d.owner_id WHERE r.reader_id=? AND u.org_id=? AND d.id=? AND f.id=? AND l.deleted_at IS NULL`,
      [req.user.id,req.user.orgId,req.params.folder,req.params.file]);
    if (!f) return missing(res);
    res.download(f.file_path,f.original_name);
  }));
  router.use('/folders/:folder/readers',manage,run(async(req,res,next)=>{
    const [folder]=await query('SELECT id FROM file_folders WHERE id=? AND owner_id=?',[req.params.folder,req.user.id]);
    if (!folder) return missing(res);
    next();
  }));
  router.get('/folders/:folder/readers',run(async(req,res)=>{
    res.json(await query(`SELECT u.id,u.email FROM users u JOIN folder_readers r ON r.reader_id=u.id WHERE r.folder_id=?`,[req.params.folder]));
  }));
  router.post('/folders/:folder/readers',run(async(req,res)=>{
    const email=req.body.email;
    if(typeof email!=='string') return missing(res);
    const [person]=await query('SELECT id FROM users WHERE email=? AND org_id=? AND id<>?',[email.trim(),req.user.orgId,req.user.id]);
    if(!person) return res.status(400).json({error:'Enter the email of another member of your organization.'});
    await query('INSERT INTO folder_readers(folder_id,reader_id) VALUES (?,?) ON DUPLICATE KEY UPDATE reader_id=reader_id',[req.params.folder,person.id]);
    res.sendStatus(204);
  }));
  router.delete('/folders/:folder/readers/:reader',run(async(req,res)=>{
    await query('DELETE FROM folder_readers WHERE folder_id=? AND reader_id=?',[req.params.folder,req.params.reader]);
    res.sendStatus(204);
  }));
  router.use('/manage/:file',manage,run(async(req,res,next)=>{
    const [file]=await query(own,[req.params.file,req.user.id]);
    if(!file) return missing(res);
    req.current=file;
    next();
  }));
  router.get('/manage/:file',run(async(req,res)=>{
    const links=await query('SELECT id,expires_at FROM file_links WHERE file_id=? AND expires_at>UTC_TIMESTAMP()',[req.current.id]);
    const versions=await query('SELECT id,size_bytes,saved_at FROM file_versions WHERE file_id=? ORDER BY id DESC',[req.current.id]);
    res.json({links,versions});
  }));
  router.post('/manage/:file/links',run(async(req,res)=>{
    const {hours}=req.body;
    if(![1,24,168].includes(hours)) return res.status(400).json({error:'Choose a valid expiration.'});
    const code=crypto.randomBytes(32).toString('hex');
    const id=crypto.randomUUID();
    await query('INSERT INTO file_links(id,file_id,digest,expires_at) VALUES (?,?,?,DATE_ADD(UTC_TIMESTAMP(),INTERVAL ? HOUR))',
      [id,req.current.id,digest(code),hours]);
    res.status(201).json({id,code});
  }));
  router.delete('/manage/:file/links/:id',run(async(req,res)=>{
    await query('DELETE FROM file_links WHERE file_id=? AND id=?',[req.current.id,req.params.id]);
    res.sendStatus(204);
  }));

  async function replace(req,uploaded) {
    return transaction(async db=>{
      const [[current]]=await db.execute(own+' FOR UPDATE',[req.current.id,req.user.id]);
      if(!current) return false;
      let version=uploaded;
      if(!version){
        const [[old]]=await db.execute('SELECT * FROM file_versions WHERE file_id=? AND id=? FOR UPDATE',[current.id,req.params.version]);
        if(!old) return false;
        await fs.access(old.file_path);
        version=old;
      }
      await db.execute(`INSERT INTO file_versions(file_id,stored_name,file_path,size_bytes,mime_type,checksum)
        VALUES (?,?,?,?,?,?)`,[current.id,current.stored_name,current.file_path,current.size_bytes,current.mime_type,current.checksum]);
      if(!uploaded) await db.execute('DELETE FROM file_versions WHERE id=?',[version.id]);
      await db.execute('UPDATE files SET stored_name=?,file_path=?,size_bytes=?,mime_type=?,checksum=? WHERE id=?',
        [version.stored_name,version.file_path,version.size_bytes,version.mime_type,version.checksum,current.id]);
      await db.execute('DELETE FROM file_links WHERE file_id=?',[current.id]);
      return true;
    });
  }
  router.post('/manage/:file/versions',upload.single('file'),run(async(req,res)=>{
    const f=req.file;
    if(!f) return res.status(400).json({error:'Select a file.'});
    let saved=false;
    try {
      if(f.originalname!==req.current.original_name) return res.status(400).json({error:'Choose a file with the same name.'});
      saved=await replace(req,{stored_name:f.filename,file_path:f.path,size_bytes:f.size,mime_type:f.mimetype,checksum:await checksum(f.path)});
      if(!saved) return missing(res);
      res.sendStatus(204);
    } finally { if(!saved) await fs.rm(f.path,{force:true}); }
  }));
  router.post('/manage/:file/versions/:version',run(async(req,res)=>{
    if(!await replace(req)) return missing(res);
    res.sendStatus(204);
  }));
  return router;
};
