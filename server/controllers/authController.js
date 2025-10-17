const User = require('../models/User');
const OTP = require('../models/OTP');
const emailService = require('../utils/emailService');
const { generateOTP } = require('../utils/otpGenerator');
const { validationResult } = require('express-validator');

class AuthController {
  // Signup
  // async signup(req, res) {
  //   try {
  //     const errors = validationResult(req);
  //     if (!errors.isEmpty()) {
  //       return res.status(400).json({
  //         success: false,
  //         message: 'Validation failed',
  //         errors: errors.array()
  //       });
  //     }

  //     const { email, password, firstName, lastName } = req.body;

  //     // Check if user already exists
  //     const existingUser = await User.findOne({ email });
  //     if (existingUser) {
  //       return res.status(409).json({
  //         success: false,
  //         message: 'User already exists with this email address'
  //       });
  //     }

  //     // Create new user
  //     const user = new User({
  //       firstName: firstName.trim(),
  //       lastName: lastName.trim(),
  //       email: email.toLowerCase().trim(),
  //       password: password
  //     });

  //     await user.save();

  //     // Generate OTP
  //     const otp = generateOTP();
  //     const otpRecord = new OTP({
  //       email: email.toLowerCase().trim(),
  //       otp: otp,
  //       type: 'verification',
  //       expiresAt: new Date(Date.now() + 10 * 60 * 1000) // 10 minutes
  //     });

  //     await otpRecord.save();

  //     // Send OTP email
  //     const emailSent = await emailService.sendOTP(email, otp, 'verification');
      
  //     if (!emailSent) {
  //       // If email fails, delete the user and OTP
  //       await User.deleteOne({ _id: user._id });
  //       await OTP.deleteOne({ _id: otpRecord._id });
        
  //       return res.status(500).json({
  //         success: false,
  //         message: 'Failed to send verification email. Please try again.'
  //       });
  //     }

  //     res.status(201).json({
  //       success: true,
  //       message: 'Account created successfully! Please check your email for verification code.',
  //       data: {
  //         email: user.email,
  //         firstName: user.firstName,
  //         lastName: user.lastName
  //       }
  //     });

  //   } catch (error) {
  //     console.error('Signup error:', error);
      
  //     // Handle duplicate key error
  //     if (error.code === 11000) {
  //       return res.status(409).json({
  //         success: false,
  //         message: 'User already exists with this email address'
  //       });
  //     }

  //     res.status(500).json({
  //       success: false,
  //       message: 'Internal server error. Please try again later.'
  //     });
  //   }
  // }

  async signup(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }

      const { email, password, firstName, lastName } = req.body;

      // Normalize email
      const normalizedEmail = email.toLowerCase().trim();
      console.log('Signup attempt for normalized email:', normalizedEmail);

      // Check if user already exists with case-insensitive search
      const existingUser = await User.findOne({ 
        email: { $regex: new RegExp(`^${normalizedEmail}$`, 'i') }
      });

      if (existingUser) {
        console.log('User already exists with email:', existingUser.email);
        return res.status(409).json({
          success: false,
          message: 'User already exists with this email address. Please try logging in or use a different email.'
        });
      }

      // Create new user
      const user = new User({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: normalizedEmail,
        password: password
      });

      console.log('Creating new user:', { email: user.email, firstName: user.firstName });

      await user.save();
      console.log('User created successfully with ID:', user._id);

      // Generate OTP
      const otp = generateOTP();
      console.log('Generated OTP for', user.email, ':', otp);

      // Delete any existing OTPs for this email
      await OTP.deleteMany({ 
        email: normalizedEmail, 
        type: 'verification' 
      });

      const otpRecord = new OTP({
        email: normalizedEmail,
        otp: otp,
        type: 'verification',
        expiresAt: new Date(Date.now() + 10 * 60 * 1000) // 10 minutes
      });

      await otpRecord.save();
      console.log('OTP record saved for:', normalizedEmail);

      // Send OTP email
      const emailSent = await emailService.sendOTP(normalizedEmail, otp, 'verification');
      
      if (!emailSent) {
        console.error('Failed to send email for:', normalizedEmail);
        // If email fails, delete the user and OTP
        await User.deleteOne({ _id: user._id });
        await OTP.deleteOne({ _id: otpRecord._id });
        
        return res.status(500).json({
          success: false,
          message: 'Failed to send verification email. Please try again.'
        });
      }

      console.log('Email sent successfully to:', normalizedEmail);

      res.status(201).json({
        success: true,
        message: 'Account created successfully! Please check your email for verification code.',
        data: {
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName
        }
      });

    } catch (error) {
      console.error('Signup error details:', {
        message: error.message,
        code: error.code,
        keyPattern: error.keyPattern,
        keyValue: error.keyValue
      });
      
      // Handle duplicate key error
      if (error.code === 11000) {
        // Check which field caused the duplicate
        if (error.keyPattern && error.keyPattern.email) {
          return res.status(409).json({
            success: false,
            message: 'This email address is already registered. Please try logging in or use a different email.'
          });
        }
      }

      res.status(500).json({
        success: false,
        message: 'Internal server error. Please try again later.'
      });
    }
  }

  // Verify OTP
  // async verifyOTP(req, res) {
  //   try {
  //     const { email, otp, type } = req.body;

  //     const otpRecord = await OTP.findOne({
  //       email,
  //       otp,
  //       type,
  //       expiresAt: { $gt: new Date() }
  //     });

  //     if (!otpRecord) {
  //       return res.status(400).json({
  //         success: false,
  //         message: 'Invalid or expired OTP'
  //       });
  //     }

  //     if (otpRecord.attempts >= 3) {
  //       return res.status(400).json({
  //         success: false,
  //         message: 'Too many failed attempts. Please request a new OTP.'
  //       });
  //     }

  //     // Update user verification status
  //     if (type === 'verification') {
  //       await User.findOneAndUpdate(
  //         { email },
  //         { isVerified: true }
  //       );
  //     }

  //     // Delete OTP record
  //     await OTP.deleteOne({ _id: otpRecord._id });

  //     res.json({
  //       success: true,
  //       message: type === 'verification' ? 'Email verified successfully' : 'OTP verified successfully'
  //     });

  //   } catch (error) {
  //     console.error('OTP verification error:', error);
  //     res.status(500).json({
  //       success: false,
  //       message: 'Internal server error'
  //     });
  //   }
  // }

  async verifyOTP(req, res) {
    try {
      const { email, otp, type } = req.body;

      console.log('=== OTP VERIFICATION ===');
      console.log('Email:', email);
      console.log('OTP:', otp);
      console.log('Type:', type);

      const normalizedEmail = email.toLowerCase().trim();

      // Find OTP record
      const otpRecord = await OTP.findOne({
        email: normalizedEmail,
        otp: otp,
        type: type
      });

      if (!otpRecord || otpRecord.expiresAt < new Date()) {
        return res.status(400).json({
          success: false,
          message: 'Invalid or expired OTP'
        });
      }

      if (otpRecord.attempts >= 3) {
        return res.status(400).json({
          success: false,
          message: 'Too many failed attempts. Please request a new OTP.'
        });
      }

      // Handle different OTP types differently
      if (type === 'verification') {
        // For account verification: delete OTP after successful verification
        await OTP.deleteOne({ _id: otpRecord._id });
        console.log('OTP deleted after account verification');
        
        // Update user verification status
        await User.findOneAndUpdate(
          { email: normalizedEmail },
          { isVerified: true }
        );
        console.log('User email verified');
        
      } else if (type === 'reset') {
        // For password reset: mark OTP as verified but don't delete yet
        otpRecord.verified = true;
        await otpRecord.save();
        console.log('OTP marked as verified for password reset (not deleted)');
      }

      res.json({
        success: true,
        message: type === 'verification' ? 'Email verified successfully' : 'OTP verified successfully'
      });

    } catch (error) {
      console.error('OTP verification error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }

  // Resendverification OTP
  async resendVerification(req, res) {
    try {
      const { email } = req.body;

      const user = await User.findOne({ email });
      if (!user) {
        // Don't reveal if user exists
        return res.json({
          success: true,
          message: 'If the email exists, a new verification OTP has been sent'
        });
      }

      if (user.isVerified) {
        return res.status(400).json({
          success: false,
          message: 'Email is already verified'
        });
      }

      // Delete any existing OTP for this email
      await OTP.deleteMany({ email, type: 'verification' });

      // Generate and send new OTP
      const otp = generateOTP();
      const otpRecord = new OTP({
        email,
        otp,
        type: 'verification',
        expiresAt: new Date(Date.now() + 10 * 60 * 1000) // 10 minutes
      });

      await otpRecord.save();
      await emailService.sendOTP(email, otp, 'verification');

      res.json({
        success: true,
        message: 'New verification OTP sent to your email'
      });

    } catch (error) {
      console.error('Resend verification error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }

  // Login
  async login(req, res) {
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

      // Find user with password
      const user = await User.findOne({ email }).select('+password');
      
      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'Invalid email or password'
        });
      }

      // Check if account is locked
      if (user.isLocked()) {
        return res.status(423).json({
          success: false,
          message: 'Account temporarily locked. Please try again later.'
        });
      }

      // Check password
      const isPasswordValid = await user.correctPassword(password, user.password);
      
      if (!isPasswordValid) {
        await user.incrementLoginAttempts();
        return res.status(401).json({
          success: false,
          message: 'Invalid email or password'
        });
      }

      // Check if email is verified
      if (!user.isVerified) {
        return res.status(403).json({
          success: false,
          message: 'Please verify your email before logging in'
        });
      }

      // Reset login attempts
      await User.updateOne(
        { _id: user._id },
        { 
          $set: { lastLogin: new Date() },
          $unset: { lockUntil: 1, loginAttempts: 1 }
        }
      );

      // Set session
      req.session.user = {
        id: user._id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        isFbConnected: user.isFbConnected
      };

      res.json({
        success: true,
        message: 'Login successful',
        data: {
          user: {
            id: user._id,
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName,
            isFbConnected: user.isFbConnected
          }
        }
      });

    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }

  // Forgot password
  async forgotPassword(req, res) {
    try {
      const { email } = req.body;

      const user = await User.findOne({ email });
      if (!user) {
        // Don't reveal if user exists
        return res.json({
          success: true,
          message: 'If the email exists, a reset OTP has been sent'
        });
      }

      // Generate and send OTP
      const otp = generateOTP();
      const otpRecord = new OTP({
        email,
        otp,
        type: 'reset',
        expiresAt: new Date(Date.now() + 10 * 60 * 1000) // 10 minutes
      });

      await otpRecord.save();
      await emailService.sendOTP(email, otp, 'reset');

      res.json({
        success: true,
        message: 'If the email exists, a reset OTP has been sent'
      });

    } catch (error) {
      console.error('Forgot password error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }

  // Reset password
  // async resetPassword(req, res) {
  //   try {
  //     const errors = validationResult(req);
  //     if (!errors.isEmpty()) {
  //       return res.status(400).json({
  //         success: false,
  //         message: 'Validation failed',
  //         errors: errors.array()
  //       });
  //     }

  //     const { email, otp, newPassword } = req.body;

  //     // Verify OTP first
  //     const otpRecord = await OTP.findOne({
  //       email,
  //       otp,
  //       type: 'reset',
  //       expiresAt: { $gt: new Date() }
  //     });

  //     if (!otpRecord) {
  //       return res.status(400).json({
  //         success: false,
  //         message: 'Invalid or expired OTP'
  //       });
  //     }

  //     // Update password
  //     const user = await User.findOne({ email });
  //     user.password = newPassword;
  //     await user.save();

  //     // Delete OTP record
  //     await OTP.deleteOne({ _id: otpRecord._id });

  //     res.json({
  //       success: true,
  //       message: 'Password reset successfully'
  //     });

  //   } catch (error) {
  //     console.error('Reset password error:', error);
  //     res.status(500).json({
  //       success: false,
  //       message: 'Internal server error'
  //     });
  //   }
  // }

  async resetPassword(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }

      const { email, otp, newPassword } = req.body;

      console.log('=== PASSWORD RESET ===');
      console.log('Email:', email);
      console.log('OTP:', otp);

      const normalizedEmail = email.toLowerCase().trim();

      // Find verified OTP record for password reset
      const otpRecord = await OTP.findOne({
        email: normalizedEmail,
        otp: otp,
        type: 'reset',
        verified: true
      });

      if (!otpRecord) {
        console.log('No verified OTP found for password reset');
        return res.status(400).json({
          success: false,
          message: 'Invalid or expired OTP. Please restart the reset process.'
        });
      }

      // Check if OTP is still valid (not expired)
      if (otpRecord.expiresAt < new Date()) {
        console.log('OTP expired');
        await OTP.deleteOne({ _id: otpRecord._id });
        return res.status(400).json({
          success: false,
          message: 'OTP has expired. Please request a new one.'
        });
      }

      console.log('Verified OTP found, proceeding with password reset');

      // Update password
      const user = await User.findOne({ email: normalizedEmail });
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      user.password = newPassword;
      await user.save();

      // Delete the OTP record after successful password reset
      await OTP.deleteOne({ _id: otpRecord._id });
      console.log('OTP deleted after successful password reset');

      res.json({
        success: true,
        message: 'Password reset successfully'
      });

    } catch (error) {
      console.error('Reset password error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }

  // Logout
  logout(req, res) {
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({
          success: false,
          message: 'Logout failed'
        });
      }
      
      res.clearCookie('instabot.sid');
      res.json({
        success: true,
        message: 'Logout successful'
      });
    });
  }

  // Get session
  getSession(req, res) {
    if (req.session.user) {
      res.json({
        success: true,
        data: {
          user: req.session.user
        }
      });
    } else {
      res.json({
        success: false,
        data: null
      });
    }
  }
}

module.exports = new AuthController();