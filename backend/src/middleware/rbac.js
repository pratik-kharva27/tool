/**
 * Role-Based Access Control Middleware
 *
 * Roles hierarchy: super_admin > org_admin > manager > member > viewer
 * Each role inherits permissions from lower roles.
 */

const ROLES = {
  super_admin: 5,
  org_admin: 4,
  manager: 3,
  member: 2,
  viewer: 1,
};

const PERMISSIONS = {
  // Remote sessions
  'session:create': ['member', 'manager', 'org_admin', 'super_admin'],
  'session:join': ['member', 'manager', 'org_admin', 'super_admin'],
  'session:control': ['member', 'manager', 'org_admin', 'super_admin'],
  'session:view': ['viewer', 'member', 'manager', 'org_admin', 'super_admin'],
  'session:manage': ['manager', 'org_admin', 'super_admin'],

  // Meetings
  'meeting:create': ['member', 'manager', 'org_admin', 'super_admin'],
  'meeting:join': ['viewer', 'member', 'manager', 'org_admin', 'super_admin'],
  'meeting:record': ['member', 'manager', 'org_admin', 'super_admin'],
  'meeting:manage': ['manager', 'org_admin', 'super_admin'],

  // File transfer
  'file:upload': ['member', 'manager', 'org_admin', 'super_admin'],
  'file:download': ['viewer', 'member', 'manager', 'org_admin', 'super_admin'],
  'file:delete': ['manager', 'org_admin', 'super_admin'],

  // Organization management
  'org:manage_users': ['org_admin', 'super_admin'],
  'org:manage_settings': ['org_admin', 'super_admin'],
  'org:view_audit': ['org_admin', 'super_admin'],

  // Admin
  'admin:full_access': ['super_admin'],
};

/**
 * Check if a role has a specific permission
 */
function hasPermission(role, permission) {
  const allowed = PERMISSIONS[permission];
  if (!allowed) return false;
  return allowed.includes(role);
}

/**
 * Middleware: require specific permission(s)
 * @param  {...string} permissions - One or more permission strings
 */
function requirePermission(...permissions) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const userRole = req.user.role;
    const hasAll = permissions.every((perm) => hasPermission(userRole, perm));

    if (!hasAll) {
      return res.status(403).json({
        error: 'Insufficient permissions',
        required: permissions,
        current: userRole,
      });
    }

    next();
  };
}

/**
 * Middleware: require minimum role level
 */
function requireRole(minRole) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const userLevel = ROLES[req.user.role] || 0;
    const requiredLevel = ROLES[minRole] || 0;

    if (userLevel < requiredLevel) {
      return res.status(403).json({
        error: `Minimum role '${minRole}' required`,
        current: req.user.role,
      });
    }

    next();
  };
}

/**
 * Middleware: check resource ownership or admin
 */
function requireOwnerOrAdmin(getOwnerId) {
  return async (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Admins always have access
    if (ROLES[req.user.role] >= ROLES.org_admin) {
      return next();
    }

    try {
      const ownerId = await getOwnerId(req);
      if (ownerId === req.user.id) {
        return next();
      }

      return res.status(403).json({ error: 'Access denied' });
    } catch (err) {
      next(err);
    }
  };
}

module.exports = {
  ROLES,
  PERMISSIONS,
  hasPermission,
  requirePermission,
  requireRole,
  requireOwnerOrAdmin,
};
