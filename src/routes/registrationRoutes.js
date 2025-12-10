const express = require('express');
const {
  registerForEvent,
  cancelRegistration,
  getMyRegistrations,
} = require('../controllers/registrationController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// All registration routes require authentication
router.use(protect);

router.get('/me', getMyRegistrations);

module.exports = router;
