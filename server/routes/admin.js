const express = require('express');
const { body } = require('express-validator');
const adminController = require('../controllers/adminController');
const { validateRequest } = require('../middleware/validation');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();

// Admin login validation
const adminLoginValidation = [
    body('email')
        .isEmail()
        .normalizeEmail()
        .withMessage('Please provide a valid email address'),
    body('password')
        .notEmpty()
        .withMessage('Password is required')
        .isLength({ min: 6 })
        .withMessage('Password must be at least 6 characters')
];

// Public routes
router.post('/login', adminLoginValidation, validateRequest, adminController.adminLogin);
router.get('/session', adminController.getAdminSession);
router.post('/logout', adminController.adminLogout);

// Protected admin routes (require admin authentication)
router.use(requireAdmin);

// User management routes
router.get('/users', adminController.getUsers);
router.get('/users/:id', adminController.getUser);
router.post('/users/:id/block', adminController.blockUser);
router.post('/users/:id/unblock', adminController.unblockUser);
router.delete('/users/:id', adminController.deleteUser);
router.post('/users/bulk-action', adminController.bulkAction);

// Statistics route
router.get('/statistics', adminController.getStatistics);

module.exports = router;