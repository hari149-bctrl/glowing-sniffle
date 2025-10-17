const Admin = require('../models/Admin');
const User = require('../models/User');
const { validationResult } = require('express-validator');

class AdminController {
  // Admin login
  async adminLogin(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }

      const { email, password } = req.body;

      console.log('=== ADMIN LOGIN ATTEMPT ===');
      console.log('Email:', email);

      // Find active admin from admin database
      const admin = await Admin.findActiveByEmail(email).select('+password');

      if (!admin) {
        console.log('Admin not found or inactive');
        return res.status(401).json({
          success: false,
          message: 'Invalid admin credentials'
        });
      }

      // Check if admin account is locked
      if (admin.isLocked()) {
        console.log('Admin account is locked');
        return res.status(423).json({
          success: false,
          message: 'Account temporarily locked due to too many failed attempts'
        });
      }

      // Check password
      const isPasswordValid = await admin.correctPassword(password, admin.password);
      
      if (!isPasswordValid) {
        console.log('Invalid admin password');
        
        // Increment login attempts
        await admin.incrementLoginAttempts();
        
        return res.status(401).json({
          success: false,
          message: 'Invalid admin credentials'
        });
      }

      // Reset login attempts on successful login
      if (admin.loginAttempts > 0) {
        admin.loginAttempts = 0;
        admin.lockUntil = undefined;
      }

      // Update last login
      admin.lastLogin = new Date();
      await admin.save();

      // Set admin session
      req.session.admin = {
        id: admin._id,
        email: admin.email,
        firstName: admin.firstName,
        lastName: admin.lastName,
        role: admin.role,
        permissions: admin.permissions,
        isAdmin: true
      };

      console.log('Admin login successful:', admin.email);

      res.json({
        success: true,
        message: 'Admin login successful',
        data: {
          admin: {
            id: admin._id,
            email: admin.email,
            firstName: admin.firstName,
            lastName: admin.lastName,
            role: admin.role,
            permissions: admin.permissions
          }
        }
      });

    } catch (error) {
      console.error('Admin login error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }

  // Get admin session
  getAdminSession(req, res) {
    if (req.session.admin && req.session.admin.isAdmin) {
      res.json({
        success: true,
        data: {
          admin: req.session.admin
        }
      });
    } else {
      res.json({
        success: false,
        data: null
      });
    }
  }

  // Get all users with pagination (from user database)
  async getUsers(req, res) {
    try {
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 10;
      const skip = (page - 1) * limit;

      // Check if admin has user management permission
      if (!req.session.admin.permissions.includes('user_management') && req.session.admin.role !== 'super_admin') {
        return res.status(403).json({
          success: false,
          message: 'Insufficient permissions for user management'
        });
      }

      // Get users from user database (exclude passwords)
      const users = await User.find({})
        .select('-password -facebookAccessToken')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit);

      // Get total count for pagination
      const totalUsers = await User.countDocuments();
      const totalPages = Math.ceil(totalUsers / limit);

      res.json({
        success: true,
        data: {
          users,
          currentPage: page,
          totalPages,
          totalUsers,
          hasNext: page < totalPages,
          hasPrev: page > 1
        }
      });

    } catch (error) {
      console.error('Get users error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch users'
      });
    }
  }

  // Get single user details (from user database)
  async getUser(req, res) {
    try {
      const userId = req.params.id;

      // Check permissions
      if (!req.session.admin.permissions.includes('user_management') && req.session.admin.role !== 'super_admin') {
        return res.status(403).json({
          success: false,
          message: 'Insufficient permissions'
        });
      }

      const user = await User.findById(userId)
        .select('-password -facebookAccessToken');

      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      res.json({
        success: true,
        data: {
          user
        }
      });

    } catch (error) {
      console.error('Get user error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch user details'
      });
    }
  }

  // Block user (in user database)
  async blockUser(req, res) {
    try {
      const userId = req.params.id;
      const adminId = req.session.admin.id;

      // Check permissions
      if (!req.session.admin.permissions.includes('user_management') && req.session.admin.role !== 'super_admin') {
        return res.status(403).json({
          success: false,
          message: 'Insufficient permissions for user management'
        });
      }

      const user = await User.findById(userId);

      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      if (user.isBlocked) {
        return res.status(400).json({
          success: false,
          message: 'User is already blocked'
        });
      }

      // Block the user
      user.isBlocked = true;
      user.blockedAt = new Date();
      user.blockedBy = adminId;
      user.blockReason = 'Blocked by administrator';

      await user.save();

      console.log(`User ${user.email} blocked by admin ${req.session.admin.email}`);

      res.json({
        success: true,
        message: 'User blocked successfully'
      });

    } catch (error) {
      console.error('Block user error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to block user'
      });
    }
  }

  // Unblock user (in user database)
  async unblockUser(req, res) {
    try {
      const userId = req.params.id;

      // Check permissions
      if (!req.session.admin.permissions.includes('user_management') && req.session.admin.role !== 'super_admin') {
        return res.status(403).json({
          success: false,
          message: 'Insufficient permissions for user management'
        });
      }

      const user = await User.findById(userId);

      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      if (!user.isBlocked) {
        return res.status(400).json({
          success: false,
          message: 'User is not blocked'
        });
      }

      // Unblock the user
      user.isBlocked = false;
      user.blockedAt = undefined;
      user.blockedBy = undefined;
      user.blockReason = undefined;

      await user.save();

      console.log(`User ${user.email} unblocked by admin ${req.session.admin.email}`);

      res.json({
        success: true,
        message: 'User unblocked successfully'
      });

    } catch (error) {
      console.error('Unblock user error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to unblock user'
      });
    }
  }

  // Delete user (from user database)
  async deleteUser(req, res) {
    try {
      const userId = req.params.id;

      // Check permissions
      if (!req.session.admin.permissions.includes('user_management') && req.session.admin.role !== 'super_admin') {
        return res.status(403).json({
          success: false,
          message: 'Insufficient permissions for user management'
        });
      }

      const user = await User.findById(userId);

      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      // Delete the user
      await User.findByIdAndDelete(userId);

      console.log(`User ${user.email} deleted by admin ${req.session.admin.email}`);

      res.json({
        success: true,
        message: 'User deleted successfully'
      });

    } catch (error) {
      console.error('Delete user error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to delete user'
      });
    }
  }

  // Bulk actions (on user database)
  async bulkAction(req, res) {
    try {
      const { action, userIds } = req.body;

      // Check permissions
      if (!req.session.admin.permissions.includes('user_management') && req.session.admin.role !== 'super_admin') {
        return res.status(403).json({
          success: false,
          message: 'Insufficient permissions for user management'
        });
      }

      if (!action || !userIds || !Array.isArray(userIds) || userIds.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Invalid bulk action request'
        });
      }

      let result;

      switch (action) {
        case 'block':
          result = await User.updateMany(
            { _id: { $in: userIds } },
            { 
              isBlocked: true,
              blockedAt: new Date(),
              blockedBy: req.session.admin.id,
              blockReason: 'Bulk action by administrator'
            }
          );
          break;

        case 'unblock':
          result = await User.updateMany(
            { _id: { $in: userIds } },
            { 
              isBlocked: false,
              blockedAt: undefined,
              blockedBy: undefined,
              blockReason: undefined
            }
          );
          break;

        case 'delete':
          result = await User.deleteMany({
            _id: { $in: userIds }
          });
          break;

        default:
          return res.status(400).json({
            success: false,
            message: 'Invalid bulk action'
          });
      }

      console.log(`Bulk action "${action}" performed by admin ${req.session.admin.email} on ${userIds.length} users`);

      res.json({
        success: true,
        message: `Bulk action completed successfully`,
        data: {
          action,
          processedCount: result.modifiedCount || result.deletedCount
        }
      });

    } catch (error) {
      console.error('Bulk action error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to perform bulk action'
      });
    }
  }

  // Get statistics (from both databases)
  async getStatistics(req, res) {
    try {
      // Check permissions
      if (!req.session.admin.permissions.includes('reports') && req.session.admin.role !== 'super_admin') {
        return res.status(403).json({
          success: false,
          message: 'Insufficient permissions for viewing reports'
        });
      }

      // User statistics from user database
      const totalUsers = await User.countDocuments();
      const activeUsers = await User.countDocuments({ isBlocked: false });
      const blockedUsers = await User.countDocuments({ isBlocked: true });
      const verifiedUsers = await User.countDocuments({ isVerified: true });

      // Admin statistics from admin database
      const totalAdmins = await Admin.countDocuments({ isActive: true });
      const superAdmins = await Admin.countDocuments({ role: 'super_admin', isActive: true });

      // Recent registrations (last 30 days)
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const recentRegistrations = await User.countDocuments({
        createdAt: { $gte: thirtyDaysAgo }
      });

      res.json({
        success: true,
        data: {
          users: {
            total: totalUsers,
            active: activeUsers,
            blocked: blockedUsers,
            verified: verifiedUsers,
            recent: recentRegistrations
          },
          admins: {
            total: totalAdmins,
            superAdmins: superAdmins
          }
        }
      });

    } catch (error) {
      console.error('Get statistics error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch statistics'
      });
    }
  }

  // Admin logout
  adminLogout(req, res) {
    req.session.destroy((err) => {
      if (err) {
        console.error('Admin logout error:', err);
        return res.status(500).json({
          success: false,
          message: 'Logout failed'
        });
      }
      
      res.clearCookie('instabot.sid');
      
      res.json({
        success: true,
        message: 'Admin logout successful'
      });
    });
  }
}

module.exports = new AdminController();