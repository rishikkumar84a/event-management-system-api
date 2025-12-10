const express = require('express');
const {
  createEvent,
  getEvents,
  getEventById,
  updateEvent,
  deleteEvent,
  eventValidation,
  validate,
} = require('../controllers/eventController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// Public routes
router.get('/', getEvents);
router.get('/:id', getEventById);

// Protected routes
router.post('/', protect, eventValidation, validate, createEvent);
router.put('/:id', protect, eventValidation, validate, updateEvent);
router.delete('/:id', protect, deleteEvent);

module.exports = router;
