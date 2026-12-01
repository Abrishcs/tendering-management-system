const express = require('express');
const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const AuditLog = require('../models/AuditLog');
const { protect, authorize } = require('../middleware/auth');
const { sendEmail } = require('../utils/email');
const router = express.Router();

// Public: Login
router.post('/login', async (req, res) => {
  try {
    const { email, username, password } = req.body || {};
    console.log(`[LOGIN ATTEMPT] Email: '${email}', Username: '${username}', Password Length: ${password ? password.length : 0}`);

    if (!password || (!email && !username)) {
      return res.status(400).json({ success: false, message: 'email or username and password are required' });
    }

    // Find by email or username
    const user = await User.findOne(
      email ? { email } : { username }
    );

    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    // Only allow login for active internal users or approved bidders
    const isAllowed = user.status === 'active' || user.status === 'approved';
    if (!isAllowed) {
      return res.status(403).json({ success: false, message: `Account status '${user.status}' is not allowed to log in` });
    }

    // Issue JWTs
    const accessToken = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET || 'your-secret-key-change-in-production',
      { expiresIn: '1h' }
    );

    const refreshToken = jwt.sign(
      { id: user._id },
      process.env.REFRESH_TOKEN_SECRET || 'your-refresh-secret-key-change-in-production',
      { expiresIn: '7d' }
    );

    // Set Refresh Token in HttpOnly cookie
    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
    });

    // Update last login asynchronously
    try { await User.findByIdAndUpdate(user._id, { lastLogin: new Date() }); } catch (e) { }

    return res.json({
      success: true,
      message: 'Login successful',
      data: {
        token: accessToken,
        refreshToken: refreshToken, // Also return in body for mobile apps
        user: {
          id: user._id,
          _id: user._id,
          email: user.email,
          username: user.username,
          role: user.role,
          status: user.status,
          profile: user.profile
        }
      }
    });
  } catch (error) {
    console.error('[USER API] Login error:', error);
    return res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
});

// Refresh Token Route
router.post('/refresh-token', async (req, res) => {
  try {
    const refreshToken = req.cookies.refreshToken || req.body.refreshToken;

    if (!refreshToken) {
      return res.status(401).json({ success: false, message: 'Refresh token required' });
    }

    const decoded = jwt.verify(
      refreshToken,
      process.env.REFRESH_TOKEN_SECRET || 'your-refresh-secret-key-change-in-production'
    );

    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({ success: false, message: 'User not found' });
    }

    const accessToken = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET || 'your-secret-key-change-in-production',
      { expiresIn: '1h' }
    );

    return res.json({
      success: true,
      data: { token: accessToken }
    });
  } catch (error) {
    console.error('[USER API] Refresh token error:', error);
    return res.status(401).json({ success: false, message: 'Invalid refresh token' });
  }
});

// Logout Route
router.post('/logout', (req, res) => {
  res.clearCookie('refreshToken');
  return res.json({ success: true, message: 'Logged out successfully' });
});

// Get all users
router.get('/', protect, authorize('admin'), async (req, res) => {
  try {
    const users = await User.find().sort({ registeredAt: -1 });
    res.json({ success: true, data: users });
  } catch (error) {
    console.error('[USER API] Error fetching users:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching users',
      error: error.message
    });
  }
});

// Update Profile Route
router.put('/profile', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const { fullName, phone, companyName, address, city, region, tinNumber, department } = req.body;

    // Update profile fields
    if (!user.profile) user.profile = {};

    if (fullName !== undefined) user.profile.fullName = fullName;
    if (phone !== undefined) user.profile.phone = phone;
    if (companyName !== undefined) user.profile.companyName = companyName;
    if (address !== undefined) user.profile.address = address;
    if (city !== undefined) user.profile.city = city;
    if (region !== undefined) user.profile.region = region;
    if (tinNumber !== undefined) user.profile.tinNumber = tinNumber;
    if (department !== undefined) user.profile.department = department;

    await user.save();

    try {
      await AuditLog.create({
        action: 'user.profile_update',
        actorId: req.user?._id,
        actorRole: req.user?.role,
        entityType: 'User',
        entityId: String(user._id),
        changes: req.body,
        ip: req.ip
      });
    } catch (e) { }

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: {
        id: user._id,
        email: user.email,
        username: user.username,
        role: user.role,
        profile: user.profile
      }
    });
  } catch (error) {
    console.error('[USER API] Error updating profile:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Get current user (Session Check)
router.get('/me', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    res.json({
      success: true,
      data: {
        id: user._id,
        email: user.email,
        username: user.username,
        role: user.role,
        status: user.status,
        profile: user.profile
      }
    });
  } catch (error) {
    console.error('[USER API] Error fetching current user:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Change Password Route
router.put('/change-password', protect, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ success: false, message: 'Please provide both current and new password' });
    }

    // Password Strength Validation
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    if (!passwordRegex.test(newPassword)) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 8 characters and include uppercase, lowercase, number, and special character'
      });
    }

    const user = await User.findById(req.user._id);

    // Check current password
    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Incorrect current password' });
    }

    // Hash new password
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(newPassword, salt);
    await user.save();

    res.json({ success: true, message: 'Password updated successfully' });
  } catch (error) {
    console.error('[USER API] Error changing password:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Register new bidder
router.post('/register', async (req, res) => {
  try {
    const {
      companyName,
      contactPerson,
      email,
      phone,
      address,
      city,
      region,
      website,
      description,
      password,
      registrationCertificate
    } = req.body;

    console.log('[USER API] Registering bidder:', { email, companyName });

    // 1. Basic Required Fields Validation
    if (!companyName || !contactPerson || !email || !phone || !password || !registrationCertificate) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required fields including the Company Registration Certificate'
      });
    }

    // 2. Email Validation
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address'
      });
    }

    // 3. Phone Validation (Ethiopian format)
    const phoneRegex = /^(?:\+251|0)[97]\d{8}$/;
    if (!phoneRegex.test(phone.replace(/\s/g, ''))) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid Ethiopian phone number (e.g., 0912345678 or +251912345678)'
      });
    }

    // 4. Password Strength Validation
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    if (!passwordRegex.test(password)) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 8 characters and include uppercase, lowercase, number, and special character'
      });
    }

    // 5. Website Validation (Optional)
    if (website) {
      try {
        new URL(website.startsWith('http') ? website : `https://${website}`);
      } catch (_) {
        return res.status(400).json({
          success: false,
          message: 'Please provide a valid website URL'
        });
      }
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'An account with this email already exists'
      });
    }

    // Hash password
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // Generate unique username from email
    const baseUsername = email.split('@')[0].toLowerCase().replace(/[^a-z0-9]/g, '');
    let username = baseUsername;
    let usernameExists = await User.findOne({ username });
    let counter = 1;

    // Ensure username is unique
    while (usernameExists) {
      username = `${baseUsername}${counter}`;
      usernameExists = await User.findOne({ username });
      counter++;
    }

    // Create new user
    const newUser = new User({
      username,
      email,
      password: hashedPassword,
      role: 'bidder',
      status: 'pending', // Awaiting admin approval
      profile: {
        fullName: contactPerson,
        company: companyName,
        department: 'External Vendor',
        phone: phone || '',
        address: address || '',
        city: city || '',
        region: region || '',
        website: website || '',
        description: description || '',
        registrationCertificate: registrationCertificate || ''
      }
    });

    await newUser.save();

    // Notify admins about new bidder registration
    try {
      const { notifyAdmins } = require('../utils/notificationHelper');
      await notifyAdmins(
        'bidder_registered',
        'New Bidder Registered',
        `${contactPerson} from ${companyName} has registered and is awaiting approval`,
        newUser._id.toString(),
        'user'
      );
    } catch (err) {
      console.error('Error creating notification:', err);
    }

    res.status(201).json({
      success: true,
      message: 'Registration submitted successfully. Awaiting admin approval.',
      data: {
        id: newUser._id,
        email: newUser.email,
        role: newUser.role,
        status: newUser.status
      }
    });
  } catch (error) {
    console.error('[USER API] Error registering bidder:', error);

    // Handle specific error types
    let errorMessage = error.message;
    let statusCode = 500;

    if (error.name === 'ValidationError') {
      statusCode = 400;
      const validationErrors = Object.values(error.errors).map(err => err.message).join(', ');
      errorMessage = `Validation error: ${validationErrors}`;
    } else if (error.code === 11000) {
      // Duplicate key error
      statusCode = 400;
      const field = Object.keys(error.keyPattern || {})[0] || 'email';
      if (field === 'username') {
        errorMessage = 'Registration failed due to username conflict. Please try again or contact support.';
      } else if (field === 'email') {
        errorMessage = 'An account with this email already exists.';
      } else {
        errorMessage = `A user with this ${field} already exists.`;
      }
    } else if (error.name === 'CastError') {
      statusCode = 400;
      errorMessage = `Invalid ${error.path}: ${error.value}`;
    }

    res.status(statusCode).json({
      success: false,
      message: errorMessage,
      error: errorMessage
    });
  }
});

// Register new user (admin/internal)
router.post('/', protect, authorize('admin'), async (req, res) => {
  try {
    const incoming = req.body || {};
    console.log('[USER API] Creating user:', incoming);

    // Normalize role naming inconsistencies from frontend
    const roleMap = {
      purchase_officer: 'purchasing_officer'
    };
    const normalizedRole = roleMap[incoming.role] || incoming.role;

    // 1. Basic Required Fields Validation
    if (!incoming.email || !incoming.password || !normalizedRole) {
      return res.status(400).json({
        success: false,
        message: 'Email, Password, and Role are required'
      });
    }

    // 2. Email Validation
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!emailRegex.test(incoming.email)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address'
      });
    }

    // 3. Password Strength Validation
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    if (!passwordRegex.test(incoming.password)) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 8 characters and include uppercase, lowercase, number, and special character'
      });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email: incoming.email });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'User with this email already exists'
      });
    }

    // Ensure password exists
    if (!incoming.password || String(incoming.password).length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Password is required and must be at least 8 characters'
      });
    }

    // Hash password
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(incoming.password, saltRounds);

    // Generate unique username from email if not provided
    let username = incoming.username;
    if (!username) {
      const baseUsername = incoming.email.split('@')[0].toLowerCase().replace(/[^a-z0-9]/g, '');
      username = baseUsername;
      let usernameExists = await User.findOne({ username });
      let counter = 1;

      // Ensure username is unique
      while (usernameExists) {
        username = `${baseUsername}${counter}`;
        usernameExists = await User.findOne({ username });
        counter++;
      }
    }

    // Accept both flattened and properly nested profile structures
    const profile = incoming.profile || {
      fullName: incoming.fullName,
      company: incoming.company,
      department: incoming.department,
      phone: incoming.phone,
      address: incoming.address
    };

    // Basic validation for required profile fields
    if (!profile || !profile.fullName || !profile.company) {
      return res.status(400).json({
        success: false,
        message: 'Profile fullName and company are required'
      });
    }

    const user = new User({
      username,
      email: incoming.email,
      password: hashedPassword,
      role: normalizedRole,
      status: incoming.status || 'active',
      profile,
      registeredAt: incoming.registeredAt || new Date()
    });

    await user.save();
    try { await AuditLog.create({ action: 'user.create', actorId: req.user?._id, actorRole: req.user?.role, entityType: 'User', entityId: String(user._id), changes: { email: user.email, role: user.role }, ip: req.ip }); } catch (e) { }

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: {
        id: user._id,
        email: user.email,
        role: user.role,
        status: user.status
      }
    });
  } catch (error) {
    console.error('[USER API] Error creating user:', error);

    // Handle Mongoose validation errors
    let errorMessage = error.message;
    let statusCode = 500;

    if (error.name === 'ValidationError') {
      statusCode = 400;
      const validationErrors = Object.values(error.errors).map(err => err.message).join(', ');
      errorMessage = `Validation error: ${validationErrors}`;
    } else if (error.code === 11000) {
      // Duplicate key error
      statusCode = 400;
      const field = Object.keys(error.keyPattern || {})[0] || 'email';
      if (field === 'username') {
        errorMessage = 'Username conflict occurred. Please try again.';
      } else {
        errorMessage = `User with this ${field} already exists`;
      }
    } else if (error.name === 'CastError') {
      statusCode = 400;
      errorMessage = `Invalid ${error.path}: ${error.value}`;
    }

    res.status(statusCode).json({
      success: false,
      message: 'Error registering user',
      error: errorMessage
    });
  }
});

// Get pending bidder registrations
router.get('/pending', protect, authorize('admin'), async (req, res) => {
  try {
    const pendingUsers = await User.find({
      status: 'pending',
      role: 'bidder'
    }).sort({ registeredAt: -1 });

    res.json({ success: true, data: pendingUsers });
  } catch (error) {
    console.error('[USER API] Error fetching pending users:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching pending users',
      error: error.message
    });
  }
});

// Helper function to send approval email notification
async function sendApprovalEmail(user) {
  if (!user || user.role !== 'bidder' || !user.email) {
    return;
  }

  const companyName = user.profile?.company || user.profile?.fullName || 'Your Company';
  const fullName = user.profile?.fullName || 'Valued Bidder';

  const emailSubject = '🎉 Your Bidder Registration Has Been Approved!';

  const emailHtml = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <style>
        body {
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
          line-height: 1.6;
          color: #333;
          max-width: 600px;
          margin: 0 auto;
          padding: 20px;
          background-color: #f5f5f5;
        }
        .container {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          border-radius: 12px;
          padding: 30px;
          box-shadow: 0 10px 25px rgba(0,0,0,0.1);
        }
        .content {
          background: white;
          border-radius: 8px;
          padding: 30px;
          margin-top: 20px;
        }
        .header {
          text-align: center;
          color: white;
          margin-bottom: 20px;
        }
        .header h1 {
          margin: 0;
          font-size: 28px;
          font-weight: 700;
        }
        .icon {
          font-size: 64px;
          margin-bottom: 10px;
        }
        .greeting {
          font-size: 18px;
          color: #333;
          margin-bottom: 20px;
        }
        .message {
          color: #555;
          font-size: 16px;
          margin-bottom: 25px;
        }
        .highlight {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          padding: 20px;
          border-radius: 8px;
          margin: 25px 0;
          text-align: center;
          font-weight: 600;
        }
        .info-box {
          background: #f8f9fa;
          border-left: 4px solid #667eea;
          padding: 15px;
          margin: 20px 0;
          border-radius: 4px;
        }
        .button {
          display: inline-block;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          padding: 14px 30px;
          text-decoration: none;
          border-radius: 6px;
          font-weight: 600;
          margin: 20px 0;
          text-align: center;
        }
        .footer {
          text-align: center;
          color: #888;
          font-size: 14px;
          margin-top: 30px;
          padding-top: 20px;
          border-top: 1px solid #eee;
        }
        .company-details {
          background: #f8f9fa;
          padding: 15px;
          border-radius: 6px;
          margin: 15px 0;
        }
        .company-details strong {
          color: #667eea;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <div class="icon">✅</div>
          <h1>Registration Approved!</h1>
        </div>
        <div class="content">
          <div class="greeting">
            <strong>Dear ${fullName},</strong>
          </div>
          
          <div class="message">
            We are pleased to inform you that your bidder registration for <strong>${companyName}</strong> has been reviewed and <strong>approved</strong> by our administration team.
          </div>
          
          <div class="highlight">
            🎉 Your account is now active and ready to use!
          </div>
          
          <div class="info-box">
            <strong>What's Next?</strong><br>
            You can now log in to the WSU Tendering System and start participating in tender opportunities. Browse available tenders, submit bids, and track your applications all in one place.
          </div>
          
          <div style="text-align: center;">
            <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/login" class="button">
              Access Your Account
            </a>
          </div>
          
          <div class="company-details">
            <strong>Registration Details:</strong><br>
            Company: ${companyName}<br>
            Email: ${user.email}<br>
            Status: <strong style="color: #28a745;">Approved ✓</strong>
          </div>
          
          <div class="message">
            If you have any questions or need assistance, please don't hesitate to contact our support team.
          </div>
          
          <div class="footer">
            <p>Best regards,<br><strong>WSU Tendering System Administration</strong></p>
            <p style="font-size: 12px; color: #999;">
              This is an automated email. Please do not reply to this message.
            </p>
          </div>
        </div>
      </div>
    </body>
    </html>
  `;

  try {
    await sendEmail({
      to: user.email,
      subject: emailSubject,
      html: emailHtml
    });
    console.log(`[EMAIL] Approval notification sent to ${user.email}`);
  } catch (error) {
    console.error(`[EMAIL] Failed to send approval email to ${user.email}:`, error.message);
    // Don't throw - email failure shouldn't block the approval
  }
}

// Approve/reject bidder registration
router.patch('/:userId/approve', protect, authorize('admin'), async (req, res) => {
  try {
    const { userId } = req.params;
    const { status } = req.body; // 'approved' or 'rejected'

    console.log('[USER API] Approving/rejecting user:', userId, status);

    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Status must be either "approved" or "rejected"'
      });
    }

    // Get user before update to check if status is changing from pending
    const oldUser = await User.findById(userId);
    const wasPending = oldUser && oldUser.status === 'pending';

    const user = await User.findByIdAndUpdate(
      userId,
      { status },
      { new: true }
    );

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Audit Log
    try {
      await AuditLog.create({
        action: `user.${status}`,
        actorId: req.user?._id,
        actorRole: req.user?.role,
        entityType: 'User',
        entityId: String(user._id),
        metadata: {
          username: user.username,
          email: user.email,
          company: user.profile?.company,
          previousStatus: oldUser?.status
        },
        ip: req.ip
      });
    } catch (e) { console.error('Audit Log Error:', e); }

    // Send email notification if bidder is being approved
    if (status === 'approved' && user.role === 'bidder' && wasPending) {
      await sendApprovalEmail(user);

      // Also create in-app notification for the bidder
      try {
        const { createNotification } = require('../utils/notificationHelper');
        await createNotification(
          user._id,
          'user_approved',
          'Registration Approved! 🎉',
          'Your bidder registration has been approved. You can now participate in tenders.',
          user._id.toString(),
          'user'
        );
      } catch (err) {
        console.error('Error creating notification:', err);
      }
    }

    try { await AuditLog.create({ action: 'user.approval', actorId: req.user?._id, actorRole: req.user?.role, entityType: 'User', entityId: String(user._id), changes: { status }, ip: req.ip }); } catch (e) { }
    res.json({
      success: true,
      message: `User ${status} successfully`,
      data: user
    });
  } catch (error) {
    console.error('[USER API] Error approving/rejecting user:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Update user
router.patch('/:userId', protect, authorize('admin'), async (req, res) => {
  try {
    const { userId } = req.params;
    const updateData = { ...(req.body || {}) };

    console.log('[USER API] Updating user:', userId, updateData);

    // Get user before update to check if status is changing from pending to approved
    const oldUser = await User.findById(userId);
    const wasPending = oldUser && oldUser.status === 'pending';
    const isBeingApproved = updateData.status === 'approved';

    // If password provided, hash it securely before updating
    if (updateData.password) {
      const saltRounds = 10;
      try {
        const hashedPassword = await bcrypt.hash(updateData.password, saltRounds);
        updateData.password = hashedPassword;
      } catch (e) {
        return res.status(400).json({ success: false, message: 'Failed to hash password' });
      }
    }

    const updatedUser = await User.findByIdAndUpdate(userId, updateData, { new: true });

    if (!updatedUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Send email notification if bidder status changed from pending to approved
    if (isBeingApproved && wasPending && updatedUser.role === 'bidder') {
      await sendApprovalEmail(updatedUser);
    }

    try { await AuditLog.create({ action: 'user.update', actorId: req.user?._id, actorRole: req.user?.role, entityType: 'User', entityId: String(updatedUser._id), changes: updateData, ip: req.ip }); } catch (e) { }
    res.json({
      success: true,
      message: 'User updated successfully',
      data: updatedUser
    });
  } catch (error) {
    console.error('[USER API] Error updating user:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating user',
      error: error.message
    });
  }
});

// Delete user
router.delete('/:userId', protect, authorize('admin'), async (req, res) => {
  try {
    const { userId } = req.params;

    console.log('[USER API] Deleting user:', userId);

    const deletedUser = await User.findByIdAndDelete(userId);

    if (!deletedUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    try { await AuditLog.create({ action: 'user.delete', actorId: req.user?._id, actorRole: req.user?.role, entityType: 'User', entityId: String(userId), ip: req.ip }); } catch (e) { }
    res.json({
      success: true,
      message: 'User deleted successfully'
    });
  } catch (error) {
    console.error('[USER API] Error deleting user:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting user',
      error: error.message
    });
  }
});

// Forgot Password - Request OTP
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, message: 'Email is required' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ success: false, message: 'User with this email does not exist' });
    }

    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    // Set expiration to 15 minutes
    const expires = new Date();
    expires.setMinutes(expires.getMinutes() + 15);

    user.resetPasswordOtp = otp;
    user.resetPasswordExpires = expires;
    await user.save();

    // Send email
    const emailHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <h2 style="color: #4CAF50;">Password Reset Request</h2>
        <p>You requested a password reset for your WSU Tendering System account.</p>
        <p>Your One-Time Password (OTP) is:</p>
        <h1 style="background: #f5f5f5; padding: 10px; text-align: center; letter-spacing: 5px;">${otp}</h1>
        <p>This OTP is valid for 15 minutes.</p>
        <p>If you did not request this, please ignore this email.</p>
      </div>
    `;

    try {
      await sendEmail({
        to: user.email,
        subject: 'WSU Tendering System - Password Reset OTP',
        html: emailHtml
      });

      res.json({ success: true, message: 'OTP sent to your email' });
    } catch (emailError) {
      console.error('Error sending email:', emailError);
      user.resetPasswordOtp = undefined;
      user.resetPasswordExpires = undefined;
      await user.save();
      return res.status(500).json({ success: false, message: 'Error sending email. Please try again later.' });
    }

  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Verify OTP
router.post('/verify-otp', async (req, res) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) {
      return res.status(400).json({ success: false, message: 'Email and OTP are required' });
    }

    const user = await User.findOne({
      email,
      resetPasswordOtp: otp,
      resetPasswordExpires: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).json({ success: false, message: 'Invalid or expired OTP' });
    }

    res.json({ success: true, message: 'OTP verified successfully' });

  } catch (error) {
    console.error('Verify OTP error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Reset Password
router.post('/reset-password', async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;

    if (!email || !otp || !newPassword) {
      return res.status(400).json({ success: false, message: 'Email, OTP, and new password are required' });
    }

    // Validate password strength
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    if (!passwordRegex.test(newPassword)) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 8 characters and include uppercase, lowercase, number, and special character'
      });
    }

    const user = await User.findOne({
      email,
      resetPasswordOtp: otp,
      resetPasswordExpires: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).json({ success: false, message: 'Invalid or expired OTP' });
    }

    // Hash new password
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(newPassword, saltRounds);

    user.password = hashedPassword;
    user.resetPasswordOtp = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    res.json({ success: true, message: 'Password reset successfully. You can now login with your new password.' });

  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

const upload = require('../middleware/upload');
const fs = require('fs');
const path = require('path');
const { cloudinary, isConfigured } = require('../config/cloudinary');

// Upload Profile Image
router.post('/:userId/profile-image', protect, upload.single('image'), async (req, res) => {
  try {
    const { userId } = req.params;
    const currentUserId = req.user._id.toString();

    console.log(`[USER API] Profile image upload attempt for userId: ${userId} by requester: ${currentUserId}`);

    // Ensure user can only update their own profile unless admin
    if (currentUserId !== userId && req.user.role !== 'admin' && currentUserId !== '000000000000000000000000') {
      console.warn(`[USER API] Unauthorized profile update attempt. Requester: ${currentUserId}, Target: ${userId}`);
      return res.status(403).json({ success: false, message: 'Not authorized to update this profile' });
    }

    if (!req.file) {
      console.warn('[USER API] No image file provided in request');
      return res.status(400).json({ success: false, message: 'No image file provided' });
    }

    let fileUrl = null;
    const localPath = req.file.path;
    // Use full URL for local uploads to avoid proxy issues
    const baseUrl = process.env.BASE_URL || 'http://localhost:5000';
    const localUrl = `${baseUrl}/uploads/${req.file.filename}`;
    fileUrl = localUrl;

    // Attempt Cloudinary upload
    if (isConfigured && fs.existsSync(localPath)) {
      try {
        const uploadResult = await cloudinary.uploader.upload(localPath, {
          folder: 'profiles',
          resource_type: 'image',
          access_mode: 'public',
          use_filename: true,
          unique_filename: true
        });

        if (uploadResult && uploadResult.secure_url) {
          fileUrl = uploadResult.secure_url;
          // Remove local file
          try { fs.unlinkSync(localPath); } catch (e) { }
        }
      } catch (cloudErr) {
        console.error('Cloudinary upload failed:', cloudErr);
      }
    }

    // Handle mock user for demo purposes
    if (userId === '000000000000000000000000') {
      console.log('[USER API] Mock user profile image update successful (Demo Mode)');
      return res.json({
        success: true,
        message: 'Profile image updated successfully (Demo Mode)',
        data: { profileImage: fileUrl }
      });
    }

    // Update user profile
    const user = await User.findById(userId);
    if (!user) {
      console.warn(`[USER API] User not found for ID: ${userId}`);
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (!user.profile) user.profile = {};
    user.profile.profileImage = fileUrl;
    await user.save();

    res.json({
      success: true,
      message: 'Profile image updated successfully',
      data: { profileImage: fileUrl }
    });

  } catch (error) {
    console.error('Profile image upload error:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
});

module.exports = router;