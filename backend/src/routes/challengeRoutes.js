const express = require('express');
const router = express.Router();
const {
  getChallenges,
  startTemplateChallenge,
  startCustomChallenge,
  cancelChallenge
} = require('../controllers/challengeController');
const { protect } = require('../middleware/auth');

router.route('/')
  .get(protect, getChallenges);

router.route('/start/:id')
  .post(protect, startTemplateChallenge);

router.route('/custom')
  .post(protect, startCustomChallenge);

router.route('/cancel/:userChallengeId')
  .delete(protect, cancelChallenge);

module.exports = router;
