const express = require('express');
const router = express.Router();
const { registerUser, loginUser, verifyEmail, resendVerification, googleAuth, setPassword, changePassword } = require('../controllers/authController');
const { protect } = require('../middleware/auth');

router.post('/register', registerUser);
router.post('/login', loginUser);
router.get('/verify-email', verifyEmail);
router.post('/resend-verification', resendVerification);
router.post('/google', googleAuth);

router.post('/set-password', protect, setPassword);
router.post('/change-password', protect, changePassword);

module.exports = router;
