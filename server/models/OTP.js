const { userDB } = require('../config/database');
const mongoose = require('mongoose');

const otpSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    lowercase: true,
    trim: true
  },
  otp: {
    type: String,
    required: true
  },
  type: {
    type: String,
    enum: ['verification', 'reset'],
    required: true
  },
  expiresAt: {
    type: Date,
    required: true,
    index: { expires: '10m' } 
  },
  attempts: {
    type: Number,
    default: 0
  },
  verified: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Compound index for efficient queries
otpSchema.index({ email: 1, type: 1 });

module.exports = userDB.model('OTP', otpSchema);