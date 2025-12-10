const { body, validationResult } = require('express-validator');
const Event = require('../models/Event');
const Registration = require('../models/Registration');
const ApiError = require('../utils/ApiError');

// @desc    Create a new event
// @route   POST /api/events
// @access  Private
const createEvent = async (req, res, next) => {
  try {
    const { title, description, date, time, location, capacity } = req.body;

    const event = await Event.create({
      title,
      description,
      date,
      time,
      location,
      capacity,
      createdBy: req.user._id,
      status: 'pending',
    });

    res.status(201).json({
      success: true,
      message: 'Event created successfully and pending approval',
      data: event,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all events (approved only for non-admin)
// @route   GET /api/events
// @access  Public
const getEvents = async (req, res, next) => {
  try {
    const {
      date,
      startDate,
      endDate,
      location,
      availableOnly,
      page = 1,
      limit = 10,
    } = req.query;

    // Build query
    let query = {};

    // Non-admin users can only see approved events
    if (!req.user || req.user.role !== 'admin') {
      query.status = 'approved';
    }

    // Filter by exact date
    if (date) {
      const filterDate = new Date(date);
      query.date = {
        $gte: new Date(filterDate.setHours(0, 0, 0, 0)),
        $lt: new Date(filterDate.setHours(23, 59, 59, 999)),
      };
    }

    // Filter by date range
    if (startDate && endDate) {
      query.date = {
        $gte: new Date(startDate),
        $lte: new Date(endDate),
      };
    }

    // Filter by location
    if (location) {
      query.location = { $regex: location, $options: 'i' };
    }

    // Calculate pagination
    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const skip = (pageNum - 1) * limitNum;

    // Get events
    let events = await Event.find(query)
      .populate('createdBy', 'name email')
      .sort({ date: 1 })
      .limit(limitNum)
      .skip(skip);

    // Filter by availability if requested
    if (availableOnly === 'true') {
      const eventsWithAvailability = await Promise.all(
        events.map(async (event) => {
          const registrationCount = await Registration.countDocuments({
            event: event._id,
          });
          const remaining = event.capacity - registrationCount;
          return { event, remaining };
        })
      );

      events = eventsWithAvailability
        .filter((item) => item.remaining > 0)
        .map((item) => item.event);
    }

    // Get total count for pagination
    const total = await Event.countDocuments(query);

    res.status(200).json({
      success: true,
      data: {
        events,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          totalPages: Math.ceil(total / limitNum),
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single event by ID
// @route   GET /api/events/:id
// @access  Public
const getEventById = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id).populate(
      'createdBy',
      'name email'
    );

    if (!event) {
      return next(new ApiError('Event not found', 404));
    }

    // Non-admin users can only see approved events
    if (event.status !== 'approved' && (!req.user || req.user.role !== 'admin')) {
      return next(new ApiError('Event not found', 404));
    }

    // Get registration count
    const registrationCount = await Registration.countDocuments({
      event: event._id,
    });

    const remainingCapacity = event.capacity - registrationCount;

    res.status(200).json({
      success: true,
      data: {
        ...event.toObject(),
        registrationCount,
        remainingCapacity,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update event
// @route   PUT /api/events/:id
// @access  Private
const updateEvent = async (req, res, next) => {
  try {
    let event = await Event.findById(req.params.id);

    if (!event) {
      return next(new ApiError('Event not found', 404));
    }

    // Check authorization - only creator or admin can update
    if (
      event.createdBy.toString() !== req.user._id.toString() &&
      req.user.role !== 'admin'
    ) {
      return next(
        new ApiError('Not authorized to update this event', 403)
      );
    }

    const { title, description, date, time, location, capacity } = req.body;

    event = await Event.findByIdAndUpdate(
      req.params.id,
      {
        title,
        description,
        date,
        time,
        location,
        capacity,
      },
      {
        new: true,
        runValidators: true,
      }
    );

    res.status(200).json({
      success: true,
      message: 'Event updated successfully',
      data: event,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete event
// @route   DELETE /api/events/:id
// @access  Private
const deleteEvent = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      return next(new ApiError('Event not found', 404));
    }

    // Check authorization - only creator or admin can delete
    if (
      event.createdBy.toString() !== req.user._id.toString() &&
      req.user.role !== 'admin'
    ) {
      return next(
        new ApiError('Not authorized to delete this event', 403)
      );
    }

    // Delete associated registrations
    await Registration.deleteMany({ event: event._id });

    // Delete event
    await Event.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: 'Event deleted successfully',
      data: {},
    });
  } catch (error) {
    next(error);
  }
};

// Validation rules
const eventValidation = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Title is required')
    .isLength({ min: 3 })
    .withMessage('Title must be at least 3 characters'),
  body('description')
    .trim()
    .notEmpty()
    .withMessage('Description is required')
    .isLength({ min: 10 })
    .withMessage('Description must be at least 10 characters'),
  body('date')
    .notEmpty()
    .withMessage('Date is required')
    .isISO8601()
    .withMessage('Please provide a valid date'),
  body('time').trim().notEmpty().withMessage('Time is required'),
  body('location').trim().notEmpty().withMessage('Location is required'),
  body('capacity')
    .notEmpty()
    .withMessage('Capacity is required')
    .isInt({ min: 1 })
    .withMessage('Capacity must be at least 1'),
];

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation error',
      errors: errors.array().map((err) => ({
        field: err.path,
        message: err.msg,
      })),
    });
  }
  next();
};

module.exports = {
  createEvent,
  getEvents,
  getEventById,
  updateEvent,
  deleteEvent,
  eventValidation,
  validate,
};
