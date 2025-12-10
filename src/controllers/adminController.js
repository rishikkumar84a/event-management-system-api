const Event = require('../models/Event');
const ApiError = require('../utils/ApiError');

// @desc    Get all events (admin only - all statuses)
// @route   GET /api/admin/events
// @access  Private/Admin
const getAllEvents = async (req, res, next) => {
  try {
    const { status, date, location, page = 1, limit = 10 } = req.query;

    // Build query
    let query = {};

    // Filter by status
    if (status) {
      query.status = status;
    }

    // Filter by date
    if (date) {
      const filterDate = new Date(date);
      query.date = {
        $gte: new Date(filterDate.setHours(0, 0, 0, 0)),
        $lt: new Date(filterDate.setHours(23, 59, 59, 999)),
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
    const events = await Event.find(query)
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 })
      .limit(limitNum)
      .skip(skip);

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

// @desc    Approve event
// @route   POST /api/admin/events/:id/approve
// @access  Private/Admin
const approveEvent = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      return next(new ApiError('Event not found', 404));
    }

    if (event.status !== 'pending') {
      return next(
        new ApiError(
          `Cannot approve event with status '${event.status}'. Only pending events can be approved`,
          400
        )
      );
    }

    event.status = 'approved';
    await event.save();

    res.status(200).json({
      success: true,
      message: 'Event approved successfully',
      data: event,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Reject event
// @route   POST /api/admin/events/:id/reject
// @access  Private/Admin
const rejectEvent = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      return next(new ApiError('Event not found', 404));
    }

    if (event.status === 'rejected') {
      return next(new ApiError('Event is already rejected', 400));
    }

    event.status = 'rejected';
    await event.save();

    res.status(200).json({
      success: true,
      message: 'Event rejected successfully',
      data: event,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllEvents,
  approveEvent,
  rejectEvent,
};
