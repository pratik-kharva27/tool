const router = require('express').Router();
const { randomUUID } = require('node:crypto');
const { query, transaction } = require('../config/database');
const { authenticate } = require('../middleware/auth');
const { requirePermission } = require('../middleware/rbac');

const { accountBudget } = require('../middleware/apiBudget');
router.use(authenticate, accountBudget, requirePermission('org:manage_users'));
router.use((req, res, next) => {
  if (!req.user.orgId) return res.status(403).json({ error: 'Select an organization first.' });
  next();
});

router.get('/', async (req, res, next) => {
  try {
    const id = req.user.orgId;
    const [[org], members, activity] = await Promise.all([
      query('SELECT name, plan, max_users AS capacity FROM organizations WHERE id = ?', [id]),
      query('SELECT id, email, first_name, last_name, role FROM users WHERE org_id = ? ORDER BY first_name, last_name', [id]),
      query(`SELECT u.email, a.action, a.created_at, a.details FROM audit_logs a
        JOIN users u ON u.id = a.user_id WHERE u.org_id = ? AND a.action IN ('login_success','role_changed')
        ORDER BY a.created_at DESC LIMIT 25`, [id]),
    ]);
    const [pending]=await query('SELECT target,requested_at FROM plan_requests WHERE org_id=?',[id]);
    res.json({ org, members, activity, pending });
  } catch (err) { next(err); }
});

router.post('/plan',async(req,res,next)=>{
  try{
    const {target}=req.body;
    if(!['free','pro','enterprise','cancel','withdraw'].includes(target))return res.sendStatus(400);
    if(target==='withdraw')await query('DELETE FROM plan_requests WHERE org_id=?',[req.user.orgId]);
    else await query(`INSERT INTO plan_requests(org_id,requested_by,target) VALUES (?,?,?)
      ON DUPLICATE KEY UPDATE requested_by=?,target=?,requested_at=NOW()`,[req.user.orgId,req.user.id,target,req.user.id,target]);
    res.sendStatus(204);
  }catch(e){next(e);}
});

router.patch('/members/:id', async (req, res, next) => {
  const { role } = req.body;
  if (!['viewer', 'member', 'manager'].includes(role) || req.params.id === req.user.id) {
    return res.status(400).json({ error: 'Select a member and a valid role.' });
  }
  try {
    const updated = await transaction(async db => {
      const [[person]] = await db.execute(
        "SELECT email, role FROM users WHERE id = ? AND org_id = ? AND role IN ('member','viewer','manager') FOR UPDATE",
        [req.params.id, req.user.orgId]);
      if (!person) return false;
      if (person.role === role) return true;
      await db.execute('UPDATE users SET role = ? WHERE id = ? AND org_id = ?', [role, req.params.id, req.user.orgId]);
      await db.execute("INSERT INTO audit_logs (id, user_id, action, details) VALUES (?, ?, 'role_changed', ?)",
        [randomUUID(), req.user.id, person.email + ' changed from ' + person.role + ' to ' + role]);
      return true;
    });
    res.sendStatus(updated ? 204 : 404);
  } catch (err) { next(err); }
});

module.exports = router;
