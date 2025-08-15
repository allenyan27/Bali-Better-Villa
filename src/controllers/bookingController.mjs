import Booking from '../models/Booking.mjs';
import Property from '../models/Property.mjs';
import { validateEmail, calculateNights, formatDate } from '../utils/helpers.mjs';

/**
 * @description Booking controller for handling HTTP requests related to bookings
 * @data {Object} Controller object with essential CRUD operations for bookings
 */
class BookingController {
    /**
     * @description Create a new booking
     * @data {Object} req - Express request object
     * @data {Object} res - Express response object
     */
    static async createBooking(req, res) {
        try {
            const {
                propertyId,
                startDate,
                endDate,
                firstName,
                lastName,
                email,
                phone,
                adults = 1,
                children = 0,
                message = '',
                totalAmount = 0,
                currency = 'USD',
                specialRequests = ''
            } = req.body;

            // Validate required fields
            if (!propertyId || isNaN(parseInt(propertyId))) {
                return res.status(400).json({
                    status: 'error',
                    message: 'Valid property ID is required'
                });
            }

            if (!startDate || !endDate) {
                return res.status(400).json({
                    status: 'error',
                    message: 'Start date and end date are required'
                });
            }

            if (!firstName || firstName.trim() === '') {
                return res.status(400).json({
                    status: 'error',
                    message: 'First name is required'
                });
            }

            if (!lastName || lastName.trim() === '') {
                return res.status(400).json({
                    status: 'error',
                    message: 'Last name is required'
                });
            }

            // Validate email if provided
            if (email && !validateEmail(email)) {
                return res.status(400).json({
                    status: 'error',
                    message: 'Invalid email format'
                });
            }

            // Validate dates
            const start = new Date(startDate);
            const end = new Date(endDate);

            if (isNaN(start.getTime()) || isNaN(end.getTime())) {
                return res.status(400).json({
                    status: 'error',
                    message: 'Invalid date format'
                });
            }

            if (start >= end) {
                return res.status(400).json({
                    status: 'error',
                    message: 'End date must be after start date'
                });
            }

            if (start < new Date().setHours(0, 0, 0, 0)) {
                return res.status(400).json({
                    status: 'error',
                    message: 'Start date cannot be in the past'
                });
            }

            // Check if property exists
            const property = await Property.findById(parseInt(propertyId));
            if (!property) {
                return res.status(404).json({
                    status: 'error',
                    message: 'Property not found'
                });
            }

            if (!property.is_active) {
                return res.status(400).json({
                    status: 'error',
                    message: 'Property is not available for booking'
                });
            }

            // Validate guest capacity
            const totalGuests = parseInt(adults);
            if (totalGuests > property.max_guest) {
                return res.status(400).json({
                    status: 'error',
                    message: `Total guests (${totalGuests}) exceeds property capacity (${property.max_guest})`
                });
            }

            // Check availability
            const isAvailable = await Booking.checkAvailability(
                parseInt(propertyId),
                formatDate(start),
                formatDate(end)
            );

            if (!isAvailable) {
                return res.status(409).json({
                    status: 'error',
                    message: 'Property is not available for the selected dates'
                });
            }

            // Create the booking
            const bookingData = {
                propertyId: parseInt(propertyId),
                startDate: formatDate(start),
                endDate: formatDate(end),
                firstName: firstName.trim(),
                lastName: lastName.trim(),
                email: email ? email.trim() : null,
                phone: phone ? phone.trim() : null,
                adults: parseInt(adults),
                children: parseInt(children),
                message: message.trim(),
                totalAmount: parseFloat(totalAmount) || 0,
                currency: currency.toUpperCase(),
                specialRequests: specialRequests.trim()
            };

            const newBooking = await Booking.create(bookingData);

            // Get the full booking details with property information
            const fullBooking = await Booking.findById(newBooking.id);

            res.status(201).json({
                status: 'success',
                message: 'Booking created successfully',
                nights: calculateNights(start, end),
                totalGuests: totalGuests,
                data: fullBooking
            });

        } catch (error) {
            console.error('Error creating booking:', error);
            res.status(500).json({
                status: 'error',
                message: 'Internal server error while creating booking',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    /**
     * @description Get all bookings with optional filters and pagination
     * @data {Object} req - Express request object
     * @data {Object} res - Express response object
     */
    static async getAllBookings(req, res) {
        try {
            const {
                page = 1,
                limit = 10,
                search = '',
                status = null,
                propertyId = null,
                startDate = null,
                endDate = null
            } = req.query;

            // Validate pagination parameters
            const pageNum = parseInt(page, 10);
            const limitNum = parseInt(limit, 10);

            if (isNaN(pageNum) || pageNum < 1) {
                return res.status(400).json({
                    status: 'error',
                    message: 'Page must be a positive integer'
                });
            }

            if (isNaN(limitNum) || limitNum < 1 || limitNum > 100) {
                return res.status(400).json({
                    status: 'error',
                    message: 'Limit must be between 1 and 100'
                });
            }

            // Validate status if provided
            if (status && !['Pending', 'Confirmed', 'Approved', 'Canceled', 'Completed'].includes(status)) {
                return res.status(400).json({
                    status: 'error',
                    message: 'Invalid status value'
                });
            }

            // Validate dates if provided
            let parsedStartDate = null;
            let parsedEndDate = null;

            if (startDate) {
                parsedStartDate = new Date(startDate);
                if (isNaN(parsedStartDate.getTime())) {
                    return res.status(400).json({
                        status: 'error',
                        message: 'Invalid start date format'
                    });
                }
            }

            if (endDate) {
                parsedEndDate = new Date(endDate);
                if (isNaN(parsedEndDate.getTime())) {
                    return res.status(400).json({
                        status: 'error',
                        message: 'Invalid end date format'
                    });
                }
            }

            if (parsedStartDate && parsedEndDate && parsedStartDate >= parsedEndDate) {
                return res.status(400).json({
                    status: 'error',
                    message: 'End date must be after start date'
                });
            }

            // Build filter options
            const filterOptions = {
                page: pageNum,
                limit: limitNum,
                search: search.trim(),
                status: status,
                propertyId: propertyId ? parseInt(propertyId) : null,
                startDate: parsedStartDate ? formatDate(parsedStartDate) : null,
                endDate: parsedEndDate ? formatDate(parsedEndDate) : null
            };

            const result = await Booking.findAll(filterOptions);

            res.status(200).json({
                status: 'success',
                message: 'Bookings retrieved successfully',
                filters: {
                    search: search.trim(),
                    status: status,
                    propertyId: propertyId,
                    startDate: parsedStartDate ? formatDate(parsedStartDate) : null,
                    endDate: parsedEndDate ? formatDate(parsedEndDate) : null
                },
                pagination: result.pagination,
                data: result.bookings
            });

        } catch (error) {
            console.error('Error getting bookings:', error);
            res.status(500).json({
                status: 'error',
                message: 'Internal server error while retrieving bookings',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    /**
     * @description Get a single booking by ID
     * @data {Object} req - Express request object
     * @data {Object} res - Express response object
     */
    static async getBookingById(req, res) {
        try {
            const { id } = req.params;

            // Validate ID parameter
            const bookingId = parseInt(id, 10);
            if (isNaN(bookingId) || bookingId < 1) {
                return res.status(400).json({
                    status: 'error',
                    message: 'Invalid booking ID'
                });
            }

            const booking = await Booking.findById(bookingId);

            if (!booking) {
                return res.status(404).json({
                    status: 'error',
                    message: 'Booking not found'
                });
            }

            // Calculate additional details
            const nights = calculateNights(booking.start_date, booking.end_date);
            const totalGuests = booking.adults + booking.children;

            res.status(200).json({
                status: 'success',
                message: 'Booking retrieved successfully',
                nights: nights,
                totalGuests: totalGuests,
                daysUntilCheckIn: Math.ceil((new Date(booking.start_date) - new Date()) / (1000 * 60 * 60 * 24)),
                data: booking
            });

        } catch (error) {
            console.error('Error getting booking by ID:', error);
            res.status(500).json({
                status: 'error',
                message: 'Internal server error while retrieving booking',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    /**
     * @description Update an existing booking
     * @data {Object} req - Express request object
     * @data {Object} res - Express response object
     */
    static async updateBooking(req, res) {
        try {
            const { id } = req.params;
            const {
                startDate,
                endDate,
                firstName,
                lastName,
                email,
                phone,
                adults,
                children,
                message,
                status,
                totalAmount,
                currency,
                specialRequests
            } = req.body;

            // Validate ID parameter
            const bookingId = parseInt(id, 10);
            if (isNaN(bookingId) || bookingId < 1) {
                return res.status(400).json({
                    status: 'error',
                    message: 'Invalid booking ID'
                });
            }

            // Check if booking exists
            const existingBooking = await Booking.findById(bookingId);
            if (!existingBooking) {
                return res.status(404).json({
                    status: 'error',
                    message: 'Booking not found'
                });
            }

            // Validate email if provided
            if (email && !validateEmail(email)) {
                return res.status(400).json({
                    status: 'error',
                    message: 'Invalid email format'
                });
            }

            // Validate dates if provided
            let parsedStartDate = null;
            let parsedEndDate = null;

            if (startDate || endDate) {
                parsedStartDate = startDate ? new Date(startDate) : new Date(existingBooking.start_date);
                parsedEndDate = endDate ? new Date(endDate) : new Date(existingBooking.end_date);

                if (isNaN(parsedStartDate.getTime()) || isNaN(parsedEndDate.getTime())) {
                    return res.status(400).json({
                        status: 'error',
                        message: 'Invalid date format'
                    });
                }

                if (parsedStartDate >= parsedEndDate) {
                    return res.status(400).json({
                        status: 'error',
                        message: 'End date must be after start date'
                    });
                }

                if (parsedStartDate < new Date().setHours(0, 0, 0, 0)) {
                    return res.status(400).json({
                        status: 'error',
                        message: 'Start date cannot be in the past'
                    });
                }

                // Check availability for new dates (excluding current booking)
                const isAvailable = await Booking.checkAvailability(
                    existingBooking.property_id,
                    formatDate(parsedStartDate),
                    formatDate(parsedEndDate),
                    bookingId
                );

                if (!isAvailable) {
                    return res.status(409).json({
                        status: 'error',
                        message: 'Property is not available for the selected dates'
                    });
                }
            }

            // Validate guest capacity if adults or children are being updated
            if (adults !== undefined || children !== undefined) {
                const newAdults = adults !== undefined ? parseInt(adults) : existingBooking.adults;
                const newChildren = children !== undefined ? parseInt(children) : existingBooking.children;
                const totalGuests = newAdults + newChildren;

                // Get property to check max guest capacity
                const property = await Property.findById(existingBooking.property_id);
                if (totalGuests > property.max_guest) {
                    return res.status(400).json({
                        status: 'error',
                        message: `Total guests (${totalGuests}) exceeds property capacity (${property.max_guest})`
                    });
                }
            }

            // Prepare update data
            const updateData = {};

            if (parsedStartDate) updateData.startDate = formatDate(parsedStartDate);
            if (parsedEndDate) updateData.endDate = formatDate(parsedEndDate);
            if (firstName !== undefined) updateData.firstName = firstName.trim();
            if (lastName !== undefined) updateData.lastName = lastName.trim();
            if (email !== undefined) updateData.email = email ? email.trim() : null;
            if (phone !== undefined) updateData.phone = phone ? phone.trim() : null;
            if (adults !== undefined) updateData.adults = parseInt(adults);
            if (children !== undefined) updateData.children = parseInt(children);
            if (message !== undefined) updateData.message = message.trim();
            if (status !== undefined) updateData.status = status;
            if (totalAmount !== undefined) updateData.totalAmount = parseFloat(totalAmount);
            if (currency !== undefined) updateData.currency = currency.toUpperCase();
            if (specialRequests !== undefined) updateData.specialRequests = specialRequests.trim();

            if (Object.keys(updateData).length === 0) {
                return res.status(400).json({
                    status: 'error',
                    message: 'No valid fields to update'
                });
            }

            // Update the booking
            const updatedBooking = await Booking.update(bookingId, updateData);

            // Get the full booking details with property information
            const fullBooking = await Booking.findById(updatedBooking.id);

            res.status(200).json({
                status: 'success',
                message: 'Booking updated successfully',
                data: {
                    booking: fullBooking,
                    changes: Object.keys(updateData)
                }
            });

        } catch (error) {
            console.error('Error updating booking:', error);
            res.status(500).json({
                status: 'error',
                message: 'Internal server error while updating booking',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    /**
     * @description Delete a booking
     * @data {Object} req - Express request object
     * @data {Object} res - Express response object
     */
    static async deleteBooking(req, res) {
        try {
            const { id } = req.params;

            // Validate ID parameter
            const bookingId = parseInt(id, 10);
            if (isNaN(bookingId) || bookingId < 1) {
                return res.status(400).json({
                    status: 'error',
                    message: 'Invalid booking ID'
                });
            }

            // Check if booking exists
            const existingBooking = await Booking.findById(bookingId);
            if (!existingBooking) {
                return res.status(404).json({
                    status: 'error',
                    message: 'Booking not found'
                });
            }

            // Check if booking can be deleted (business logic)
            if (existingBooking.status === 'Completed') {
                return res.status(400).json({
                    status: 'error',
                    message: 'Cannot delete completed bookings'
                });
            }

            // Delete the booking
            const deletedBooking = await Booking.delete(bookingId);

            res.status(200).json({
                status: 'success',
                message: 'Booking deleted successfully',
                data: {
                    booking: deletedBooking
                }
            });

        } catch (error) {
            console.error('Error deleting booking:', error);
            
            if (error.code === '23503') {
                return res.status(409).json({
                    status: 'error',
                    message: 'Cannot delete booking that has related invoices'
                });
            }

            res.status(500).json({
                status: 'error',
                message: 'Internal server error while deleting booking',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }
}

export default BookingController;