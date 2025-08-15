import express from 'express';
import BookingController from '../controllers/bookingController.mjs';
import { 
    validateBooking, 
    validateBookingUpdate,
    validatePagination 
} from '../middleware/validation.mjs';

const router = express.Router();

/**
 * @description Booking routes configuration for property management system
 * @data {Object} Express router with essential booking endpoints only
 */

/**
 * @description Get all bookings with optional filters, pagination, and search
 * @route GET /api/bookings
 * @access Public
 * @data {Object} Query parameters: page, limit, search, status, propertyId, startDate, endDate
 */
router.get('/', validatePagination, BookingController.getAllBookings);

/**
 * @description Create a new booking
 * @route POST /api/bookings
 * @access Public
 * @data {Object} Request body: { propertyId, startDate, endDate, firstName, lastName, email?, phone?, adults, children?, message?, totalAmount?, currency?, specialRequests? }
 */
router.post('/', validateBooking, BookingController.createBooking);

/**
 * @description Get booking by ID
 * @route GET /api/bookings/:id
 * @access Public
 * @data {Object} URL parameter: id (integer)
 */
router.get('/:id(\\d+)', BookingController.getBookingById);

/**
 * @description Update a booking by ID
 * @route PUT /api/bookings/:id
 * @access Public
 * @data {Object} URL parameter: id (integer)
 * @data {Object} Request body: { startDate?, endDate?, firstName?, lastName?, email?, phone?, adults?, children?, message?, status?, totalAmount?, currency?, specialRequests? }
 */
router.put('/:id(\\d+)', validateBookingUpdate, BookingController.updateBooking);

/**
 * @description Delete a booking by ID
 * @route DELETE /api/bookings/:id
 * @access Public
 * @data {Object} URL parameter: id (integer)
 */
router.delete('/:id(\\d+)', BookingController.deleteBooking);

/**
 * @description Get bookings by property ID with pagination and filters
 * @route GET /api/bookings/property/:propertyId
 * @access Public
 * @data {Object} URL parameter: propertyId (integer)
 * @data {Object} Query parameters: page, limit, search, status, startDate, endDate
 */
router.get('/property/:propertyId(\\d+)', 
    (req, res, next) => {
        // Add propertyId to query for filtering
        req.query.propertyId = req.params.propertyId;
        next();
    },
    validatePagination,
    BookingController.getAllBookings
);

/**
 * @description Get bookings by status with pagination and filters
 * @route GET /api/bookings/status/:status
 * @access Public
 * @data {Object} URL parameter: status (string: Pending, Confirmed, Approved, Canceled, Completed)
 * @data {Object} Query parameters: page, limit, search, propertyId, startDate, endDate
 */
router.get('/status/:status', 
    (req, res, next) => {
        const { status } = req.params;
        if (!['Pending', 'Confirmed', 'Approved', 'Canceled', 'Completed'].includes(status)) {
            return res.status(400).json({
                status: 'error',
                message: 'Invalid status. Must be one of: Pending, Confirmed, Approved, Canceled, Completed'
            });
        }
        // Add status to query for filtering
        req.query.status = status;
        next();
    },
    validatePagination,
    BookingController.getAllBookings
);

/**
 * @description Search bookings with multiple filters
 * @route GET /api/bookings/search
 * @access Public
 * @data {Object} Query parameters: page, limit, search, status, propertyId, startDate, endDate
 */
router.get('/search', validatePagination, BookingController.getAllBookings);

/**
 * @description Handle invalid routes for bookings
 * @route ALL /api/bookings/*
 * @access Public
 * @data {Object} Error response for undefined booking routes
 */
router.all('*', (req, res) => {
    res.status(404).json({
        status: 'error',
        message: `Route ${req.originalUrl} not found`,
        availableRoutes: {
            'GET /api/bookings': 'Get all bookings with filters and pagination',
            'POST /api/bookings': 'Create a new booking',
            'GET /api/bookings/:id': 'Get booking by ID',
            'PUT /api/bookings/:id': 'Update booking by ID',
            'DELETE /api/bookings/:id': 'Delete booking by ID',
            'GET /api/bookings/property/:propertyId': 'Get bookings by property ID',
            'GET /api/bookings/status/:status': 'Get bookings by status',
            'GET /api/bookings/search': 'Search bookings with filters'
        }
    });
});

export default router;