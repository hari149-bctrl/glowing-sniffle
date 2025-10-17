const requireAuth = (req, res, next) => {
    if (!req.session.user) {
        return res.status(401).json({
            success: false,
            message: 'Authentication required'
        });
    }
    next();
};

const requireAdmin = (req, res, next) => {
    if (!req.session.admin || !req.session.admin.isAdmin) {
        return res.status(403).json({
            success: false,
            message: 'Admin access required'
        });
    }
    next();
};

const optionalAuth = (req, res, next) => {
    if (req.session.user) {
        req.user = req.session.user;
    }
    next();
};

module.exports = {
    requireAuth,
    requireAdmin,
    optionalAuth
};