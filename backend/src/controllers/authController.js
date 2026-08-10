const crypto = require('crypto');
const User = require('../models/User');
const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');
const { sendVerificationEmail, sendPasswordResetEmail } = require('../utils/sendEmail');
const { validatePasswordStrength } = require('../utils/passwordValidation');

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'maxxfit_jwt_secret_token_key_987654321', {
    expiresIn: '30d',
  });
};

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
const registerUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, error: 'Please provide an email and password' });
    }

    const pwdError = validatePasswordStrength(password);
    if (pwdError) {
      return res.status(400).json({ success: false, error: pwdError });
    }

    // Check if user exists
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ success: false, error: 'User already exists' });
    }

    // Generate email verification token
    const verificationToken = crypto.randomBytes(32).toString('hex');
    const verificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    // Create user (not verified yet)
    const user = await User.create({
      email,
      password,
      isEmailVerified: false,
      emailVerificationToken: verificationToken,
      emailVerificationExpires: verificationExpires,
      linkedAuthProviders: ['email'],
    });

    if (user) {
      let emailSent = false;

      // Send verification email
      try {
        await sendVerificationEmail(email, verificationToken, req);
        emailSent = true;
      } catch (emailErr) {
        console.error('[Auth Error] Failed to send verification email during registration:', emailErr.message);
        // Don't fail the registration if email fails — user can resend
      }

      res.status(201).json({
        success: true,
        emailSent,
        message: emailSent
          ? 'Registration successful. Please check your email to verify your account.'
          : 'Registration successful, but we had trouble sending the verification email automatically. Please click "Resend verification email".',
        email: user.email,
      });
    } else {
      res.status(400).json({ success: false, error: 'Invalid user data' });
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Authenticate a user
// @route   POST /api/auth/login
// @access  Public
const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, error: 'Please provide an email and password' });
    }

    // Check for user email
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ success: false, error: 'Invalid email or password' });
    }

    // Check password
    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, error: 'Invalid email or password' });
    }

    // Block unverified local accounts
    const isEmailUser = user.linkedAuthProviders?.includes('email') || user.authProvider === 'local' || user.authProvider === 'email';
    if (isEmailUser && user.isEmailVerified === false) {
      return res.status(403).json({
        success: false,
        error: 'Please verify your email before logging in.',
        code: 'EMAIL_NOT_VERIFIED',
        email: user.email,
      });
    }

    res.status(200).json({
      success: true,
      _id: user._id,
      email: user.email,
      isOnboarded: user.isOnboarded,
      sidebarPinned: user.sidebarPinned || false,
      sidebarWidth: user.sidebarWidth || 280,
      token: generateToken(user._id),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Verify email address via token
// @route   GET /api/auth/verify-email?token=xxx
// @access  Public
const verifyEmail = async (req, res, next) => {
  try {
    const { token } = req.query;

    if (!token) {
      return res.status(400).json({ success: false, error: 'Verification token is required' });
    }

    const user = await User.findOne({
      emailVerificationToken: token,
      emailVerificationExpires: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({
        success: false,
        error: 'Invalid or expired verification link. Please request a new one.',
      });
    }

    // Mark as verified and clear token
    user.isEmailVerified = true;
    user.emailVerificationToken = undefined;
    user.emailVerificationExpires = undefined;
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Email verified successfully! You can now log in.',
      _id: user._id,
      email: user.email,
      isOnboarded: user.isOnboarded,
      sidebarPinned: user.sidebarPinned || false,
      sidebarWidth: user.sidebarWidth || 280,
      token: generateToken(user._id),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Resend verification email
// @route   POST /api/auth/resend-verification
// @access  Public
const resendVerification = async (req, res, next) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ success: false, error: 'Email is required' });
    }

    const user = await User.findOne({ email });

    if (!user) {
      // Don't reveal whether email exists
      return res.status(200).json({ success: true, message: 'If that email is registered, a verification link has been sent.' });
    }

    if (user.isEmailVerified) {
      return res.status(400).json({ success: false, error: 'This account is already verified. Please log in.' });
    }

    // Generate new token
    const verificationToken = crypto.randomBytes(32).toString('hex');
    user.emailVerificationToken = verificationToken;
    user.emailVerificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await user.save();

    try {
      await sendVerificationEmail(email, verificationToken, req);
      res.status(200).json({ success: true, message: 'Verification email sent. Please check your inbox.' });
    } catch (emailErr) {
      console.error('[Auth Error] Failed to resend verification email:', emailErr.message);
      return res.status(500).json({
        success: false,
        error: 'Failed to send verification email. Please check that email settings are configured properly or try again later.'
      });
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Google OAuth sign-in / sign-up
// @route   POST /api/auth/google
// @access  Public
const googleAuth = async (req, res, next) => {
  try {
    const { idToken } = req.body;
    if (!idToken) {
      return res.status(400).json({ success: false, error: 'ID token is required' });
    }

    const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
    const ticket = await client.verifyIdToken({
      idToken,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const { sub: googleId, email, name, given_name, family_name } = ticket.getPayload();
    const displayName = name || [given_name, family_name].filter(Boolean).join(' ') || '';

    // Find existing user by googleId or email
    let user = await User.findOne({ $or: [{ googleId }, { email }] });

    if (user) {
      let changed = false;
      // Link Google to an existing email/password account if not already linked
      if (!user.googleId) {
        user.googleId = googleId;
        changed = true;
      }

      // Auto-verify account since Google OAuth proves email ownership
      if (!user.isEmailVerified) {
        user.isEmailVerified = true;
        changed = true;
      }

      // Ensure google is in linkedAuthProviders uniquely
      if (!user.linkedAuthProviders || !user.linkedAuthProviders.includes('google')) {
        user.linkedAuthProviders = user.linkedAuthProviders || [];
        user.linkedAuthProviders.push('google');
        changed = true;
      }

      // Populate name if the user doesn't have one yet
      if (displayName && (!user.profile || !user.profile.name)) {
        if (!user.profile) user.profile = {};
        user.profile.name = displayName;
        changed = true;
      }
      if (changed) await user.save();
    } else {
      // Create brand-new Google user — auto-verified
      user = await User.create({
        email,
        googleId,
        authProvider: 'google',
        isEmailVerified: true,
        isOnboarded: false,
        profile: { name: displayName },
        linkedAuthProviders: ['google'],
        hasPassword: false,
      });
    }

    res.status(200).json({
      success: true,
      _id: user._id,
      email: user.email,
      name: user.profile?.name || displayName || '',
      profile: user.profile || { name: displayName },
      isOnboarded: user.isOnboarded,
      sidebarPinned: user.sidebarPinned || false,
      sidebarWidth: user.sidebarWidth || 280,
      token: generateToken(user._id),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Set password for Google OAuth users
// @route   POST /api/auth/set-password
// @access  Private
const setPassword = async (req, res, next) => {
  try {
    const { newPassword, confirmPassword } = req.body;
    
    if (!newPassword || !confirmPassword) {
      return res.status(400).json({ success: false, error: 'Please provide both new password and confirm password' });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({ success: false, error: 'Passwords do not match' });
    }

    const pwdError = validatePasswordStrength(newPassword);
    if (pwdError) {
      return res.status(400).json({ success: false, error: pwdError });
    }

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    // Determine if eligible
    if (user.hasPassword) {
      return res.status(400).json({ success: false, error: 'User already has a password. Use change password instead.' });
    }

    user.password = newPassword;
    
    // Add 'email' to linkedAuthProviders uniquely
    if (!user.linkedAuthProviders.includes('email')) {
      user.linkedAuthProviders.push('email');
    }
    
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Password set successfully. You can now sign in using either Google or your email and password.',
      user: {
        _id: user._id,
        email: user.email,
        isOnboarded: user.isOnboarded,
        hasPassword: true,
        linkedAuthProviders: user.linkedAuthProviders,
        profile: user.profile
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Change password for users
// @route   POST /api/auth/change-password
// @access  Private
const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;

    if (!currentPassword || !newPassword || !confirmPassword) {
      return res.status(400).json({ success: false, error: 'Please provide current password, new password, and confirm password' });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({ success: false, error: 'New passwords do not match' });
    }

    const pwdError = validatePasswordStrength(newPassword);
    if (pwdError) {
      return res.status(400).json({ success: false, error: pwdError });
    }

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    // Determine if eligible
    if (!user.hasPassword) {
      return res.status(400).json({ success: false, error: 'User does not have a password. Use set password instead.' });
    }

    // Verify current password
    const isMatch = await user.matchPassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({ success: false, error: 'Incorrect current password' });
    }

    // Prevent using the same password again
    const isSame = await user.matchPassword(newPassword);
    if (isSame) {
      return res.status(400).json({ success: false, error: 'New password cannot be the same as your current password' });
    }

    user.password = newPassword;
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Password changed successfully.',
      user: {
        _id: user._id,
        email: user.email,
        isOnboarded: user.isOnboarded,
        hasPassword: true,
        linkedAuthProviders: user.linkedAuthProviders,
        profile: user.profile
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Request password reset email
// @route   POST /api/auth/forgot-password
// @access  Public
const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ success: false, error: 'Please provide an email address' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      console.log('[Password Reset] Request received for unregistered email:', normalizedEmail);
      return res.status(404).json({
        success: false,
        error: 'No account found with this email address. Please check your spelling or create a new account.',
        notFound: true
      });
    }

    // Handle Google-only users without a password
    const isGoogleOnly = user.linkedAuthProviders?.length === 1 && user.linkedAuthProviders[0] === 'google' && !user.hasPassword;
    if (isGoogleOnly) {
      console.log('[Password Reset] Request rejected for Google-only account:', normalizedEmail);
      return res.status(400).json({
        success: false,
        error: 'Accounts created with Google cannot use password reset. Please sign in with Google, or set a password from your Profile page once logged in.',
        isGoogleOnly: true
      });
    }

    // Generate unhashed 256-bit token
    const rawToken = crypto.randomBytes(32).toString('hex');

    // Hash token using SHA-256 for database storage
    const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');

    // Overwrite/clear any active token so only the latest request remains valid
    user.passwordResetToken = hashedToken;
    user.passwordResetExpires = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes

    await user.save({ validateBeforeSave: false });

    // Send email with unhashed token
    try {
      await sendPasswordResetEmail(user.email, rawToken, req);
      console.log('[Password Reset] Password reset email successfully dispatched to:', user.email);
    } catch (emailErr) {
      console.error('Failed to send password reset email:', emailErr.message);
      user.passwordResetToken = undefined;
      user.passwordResetExpires = undefined;
      await user.save({ validateBeforeSave: false });

      return res.status(500).json({
        success: false,
        error: 'Failed to send password reset email. Please try again later.'
      });
    }

    res.status(200).json({
      success: true,
      message: 'If an account with that email exists, a password reset link has been sent.'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Verify password reset token validity
// @route   GET /api/auth/verify-reset-token
// @access  Public
const verifyResetToken = async (req, res, next) => {
  try {
    const { token } = req.query;

    if (!token) {
      return res.status(400).json({ success: false, error: 'Reset token is required' });
    }

    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    const user = await User.findOne({
      passwordResetToken: hashedToken,
      passwordResetExpires: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).json({
        success: false,
        error: 'Password reset link is invalid or has expired.'
      });
    }

    res.status(200).json({ success: true });
  } catch (error) {
    next(error);
  }
};

// @desc    Reset password using token
// @route   POST /api/auth/reset-password
// @access  Public
const resetPassword = async (req, res, next) => {
  try {
    const { token, password } = req.body;

    if (!token || !password) {
      return res.status(400).json({ success: false, error: 'Please provide both token and new password' });
    }

    const pwdError = validatePasswordStrength(password);
    if (pwdError) {
      return res.status(400).json({ success: false, error: pwdError });
    }

    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    const user = await User.findOne({
      passwordResetToken: hashedToken,
      passwordResetExpires: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).json({
        success: false,
        error: 'Password reset link is invalid or has expired.'
      });
    }

    // Set new password
    user.password = password;
    user.hasPassword = true;

    // Ensure 'email' provider is linked
    if (!user.linkedAuthProviders) {
      user.linkedAuthProviders = [];
    }
    if (!user.linkedAuthProviders.includes('email')) {
      user.linkedAuthProviders.push('email');
    }
    user.linkedAuthProviders = [...new Set(user.linkedAuthProviders)];

    // Clear reset token fields so link cannot be reused
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;

    await user.save();

    res.status(200).json({
      success: true,
      message: 'Password reset successful. You can now log in with your new password.'
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  registerUser,
  loginUser,
  verifyEmail,
  resendVerification,
  googleAuth,
  setPassword,
  changePassword,
  forgotPassword,
  verifyResetToken,
  resetPassword,
};

