const express = require('express');
const router = express.Router();
const { registerUser, loginUser, verifyEmail, resendVerification, googleAuth } = require('../controllers/authController');

router.post('/register', registerUser);
router.post('/login', loginUser);
router.get('/verify-email', verifyEmail);
router.post('/resend-verification', resendVerification);
router.post('/google', googleAuth);

module.exports = router;
