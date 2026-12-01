const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    unique: true,
    sparse: true // Allows multiple null values
  },
  email: {
    type: String,
    required: true,
    unique: true
  },
  password: {
    type: String,
    required: true
  },
  role: {
    type: String,
    // tender_committee: Evaluates bids (technical & financial)
    // technical_evaluator: System support & maintenance (IT)
    enum: ['admin', 'purchasing_officer', 'finance_officer', 'tender_committee', 'technical_evaluator', 'bidder'],
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected', 'active', 'inactive'],
    default: 'pending'
  },
  profile: {
    fullName: {
      type: String,
      required: true
    },
    company: {
      type: String,
      required: true
    },
    department: {
      type: String,
      default: 'External Vendor'
    },
    phone: {
      type: String,
      default: ''
    },
    address: {
      type: String,
      default: ''
    },
    city: {
      type: String,
      default: ''
    },
    region: {
      type: String,
      default: ''
    },
    businessLicense: {
      type: String,
      default: ''
    },
    taxId: {
      type: String,
      default: ''
    },
    website: {
      type: String,
      default: ''
    },
    description: {
      type: String,
      default: ''
    },
    registrationCertificate: {
      type: String,
      default: ''
    },
    profileImage: {
      type: String,
      default: ''
    }
  },
  registeredAt: {
    type: Date,
    default: Date.now
  },
  lastLogin: {
    type: Date
  },
  resetPasswordOtp: {
    type: String
  },
  resetPasswordExpires: {
    type: Date
  }
});

module.exports = mongoose.model('User', userSchema);