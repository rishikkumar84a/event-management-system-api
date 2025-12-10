const Event = require('../models/Event');
const Registration = require('../models/Registration');
const ApiError = require('../utils/ApiError');

// @desc    Register for an event
// @route   POST /api/events/:id/register
// @access  Private (User only)
const registerForEvent = async (req, res, next) => {
  try {
    const eventId = req.params.id;
    const userId = req.user._id;

    // Check if user is admin
    if (req.user.role === 'admin') {
      return next(
        new ApiError('Admins cannot register for events', 403)
      );
    }

    // Find event
    const event = await Event.findById(eventId);

    if (!event) {
      return next(new ApiError('Event not found', 404));
    }

    // Check if event is approved
    if (event.status !== 'approved') {
      return next(
        new ApiError('Cannot register for events that are not approved', 400)
      );
    }

    // Check if event date has not passed
    const eventDate = new Date(event.date);
    const currentDate = new Date();
    
    if (eventDate < currentDate) {
      return next(
        new ApiError('Cannot register for events that have already passed', 400)
      );
    }

    // Check if user is already registered
    const existingRegistration = await Registration.findOne({
      user: userId,
      event: eventId,
    });

    if (existingRegistration) {
      return next(
        new ApiError('You are already registered for this event', 400)
      );
    }

    // Check capacity
    const registrationCount = await Registration.countDocuments({
      event: eventId,
    });

    if (registrationCount >= event.capacity) {
      return next(new ApiError('Event is full', 400));
    }

    // Create registration
    const registration = await Registration.create({
      user: userId,
      event: eventId,
    });

    // Populate the registration data
    const populatedRegistration = await Registration.findById(
      registration._id
    )
      .populate('user', 'name email')
      .populate('event', 'title date time location');

    res.status(201).json({
      success: true,
      message: 'Successfully registered for event',
      data: populatedRegistration,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Cancel registration for an event
// @route   DELETE /api/events/:id/cancel
// @access  Private (User only)
const cancelRegistration = async (req, res, next) => {
  try {
    const eventId = req.params.id;
    const userId = req.user._id;

    // Find registration
    const registration = await Registration.findOne({
      user: userId,
      event: eventId,
    });

    if (!registration) {
      return next(
        new ApiError('Registration not found for this event', 404)
      );
    }

    // Delete registration
    await Registration.findByIdAndDelete(registration._id);

    res.status(200).json({
      success: true,
      message: 'Registration cancelled successfully',
      data: {},
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current user's registrations
// @route   GET /api/registrations/me
// @access  Private
const getMyRegistrations = async (req, res, next) => {
  try {
    const registrations = await Registration.find({ user: req.user._id })
      .populate('event', 'title description date time location capacity status')
      .sort({ registeredAt: -1 });

    res.status(200).json({
      success: true,
      data: {
        registrations,
        count: registrations.length,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  registerForEvent,
  cancelRegistration,
  getMyRegistrations,
};
