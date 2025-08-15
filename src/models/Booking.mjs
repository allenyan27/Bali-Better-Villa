import { query } from '../config/database.mjs';
import { generateBookingId, calculateNights, formatDate } from '../utils/helpers.mjs';

/**
 * @description Booking model for managing property reservations
 * @data {Object} Booking model with CRUD operations
 */
class Booking {
    /**
     * @description Create a new booking
     * @data {Object} bookingData - Booking data object
     */
    static async create(bookingData) {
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
        } = bookingData;

        const bookingId = generateBookingId();
        const nights = calculateNights(startDate, endDate);

        const text = `
            INSERT INTO bookings (
                booking_id, property_id, start_date, end_date, nights,
                first_name, last_name, email, phone, adults, children,
                message, total_amount, currency, special_requests
            ) 
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15) 
            RETURNING *
        `;

        const values = [
            bookingId, propertyId, startDate, endDate, nights,
            firstName, lastName, email, phone, adults, children,
            message, totalAmount, currency, specialRequests
        ];

        const result = await query(text, values);
        return result.rows[0];
    }

    /**
     * @description Get all bookings with optional filters and pagination
     * @data {Object} options - Query options (page, limit, status, propertyId, etc.)
     */
    static async findAll(options = {}) {
        const {
            page = 1,
            limit = 10,
            status = null,
            propertyId = null,
            startDate = null,
            endDate = null,
            search = ''
        } = options;

        const offset = (page - 1) * limit;
        const conditions = [];
        const values = [];
        let paramCount = 1;

        if (status) {
            conditions.push(`b.status = $${paramCount}`);
            values.push(status);
            paramCount++;
        }

        if (propertyId) {
            conditions.push(`b.property_id = $${paramCount}`);
            values.push(propertyId);
            paramCount++;
        }

        if (startDate) {
            conditions.push(`b.start_date >= $${paramCount}`);
            values.push(startDate);
            paramCount++;
        }

        if (endDate) {
            conditions.push(`b.end_date <= $${paramCount}`);
            values.push(endDate);
            paramCount++;
        }

        if (search) {
            conditions.push(`(
                b.booking_id ILIKE $${paramCount} OR 
                b.first_name ILIKE $${paramCount} OR 
                b.last_name ILIKE $${paramCount} OR 
                b.email ILIKE $${paramCount} OR
                p.name ILIKE $${paramCount}
            )`);
            values.push(`%${search}%`);
            paramCount++;
        }

        const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

        // Get total count
        const countText = `
            SELECT COUNT(*) 
            FROM bookings b 
            LEFT JOIN properties p ON b.property_id = p.id 
            ${whereClause}
        `;
        const countResult = await query(countText, values);
        const total = parseInt(countResult.rows[0].count);

        // Get bookings with property and area information
        const text = `
            SELECT 
                b.*,
                p.name as property_name,
                p.slug as property_slug,
                p.image as property_image,
                a.name as area_name,
                a.slug as area_slug,
                i.invoice_number,
                i.payment_status,
                i.total_amount as invoice_total
            FROM bookings b
            LEFT JOIN properties p ON b.property_id = p.id
            LEFT JOIN areas a ON p.area_id = a.id
            LEFT JOIN invoices i ON i.booking_id = b.id
            ${whereClause}
            ORDER BY b.created_at DESC 
            LIMIT $${paramCount} OFFSET $${paramCount + 1}
        `;

        values.push(limit, offset);
        const result = await query(text, values);

        return {
            bookings: result.rows,
            pagination: {
                currentPage: page,
                totalPages: Math.ceil(total / limit),
                totalItems: total,
                itemsPerPage: limit,
                hasNextPage: page < Math.ceil(total / limit),
                hasPrevPage: page > 1
            }
        };
    }

    /**
     * @description Find booking by ID with full details
     * @data {number} id - Booking ID
     */
    static async findById(id) {
        const text = `
            SELECT 
                b.*,
                p.name as property_name,
                p.slug as property_slug,
                p.image as property_image,
                p.max_guest,
                a.name as area_name,
                a.slug as area_slug,
                i.invoice_number,
                i.payment_status,
                i.total_amount as invoice_total,
                i.due_date as invoice_due_date
            FROM bookings b
            LEFT JOIN properties p ON b.property_id = p.id
            LEFT JOIN areas a ON p.area_id = a.id
            LEFT JOIN invoices i ON i.booking_id = b.id
            WHERE b.id = $1
        `;

        const result = await query(text, [id]);
        return result.rows[0];
    }

    /**
     * @description Find booking by booking ID
     * @data {string} bookingId - Booking reference ID
     */
    static async findByBookingId(bookingId) {
        const text = `
            SELECT 
                b.*,
                p.name as property_name,
                p.slug as property_slug,
                p.image as property_image,
                a.name as area_name,
                a.slug as area_slug,
                i.invoice_number,
                i.payment_status,
                i.total_amount as invoice_total
            FROM bookings b
            LEFT JOIN properties p ON b.property_id = p.id
            LEFT JOIN areas a ON p.area_id = a.id
            LEFT JOIN invoices i ON i.booking_id = b.id
            WHERE b.booking_id = $1
        `;

        const result = await query(text, [bookingId]);
        return result.rows[0];
    }

    /**
     * @description Update booking by ID
     * @data {number} id - Booking ID
     * @data {Object} updateData - Data to update
     */
    static async update(id, updateData) {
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
        } = updateData;

        const updates = [];
        const values = [];
        let paramCount = 1;

        if (startDate !== undefined && endDate !== undefined) {
            updates.push(`start_date = $${paramCount}`);
            values.push(startDate);
            paramCount++;
            
            updates.push(`end_date = $${paramCount}`);
            values.push(endDate);
            paramCount++;
            
            updates.push(`nights = $${paramCount}`);
            values.push(calculateNights(startDate, endDate));
            paramCount++;
        } else if (startDate !== undefined) {
            updates.push(`start_date = $${paramCount}`);
            values.push(startDate);
            paramCount++;
        } else if (endDate !== undefined) {
            updates.push(`end_date = $${paramCount}`);
            values.push(endDate);
            paramCount++;
        }

        if (firstName !== undefined) {
            updates.push(`first_name = $${paramCount}`);
            values.push(firstName);
            paramCount++;
        }

        if (lastName !== undefined) {
            updates.push(`last_name = $${paramCount}`);
            values.push(lastName);
            paramCount++;
        }

        if (email !== undefined) {
            updates.push(`email = $${paramCount}`);
            values.push(email);
            paramCount++;
        }

        if (phone !== undefined) {
            updates.push(`phone = $${paramCount}`);
            values.push(phone);
            paramCount++;
        }

        if (adults !== undefined) {
            updates.push(`adults = $${paramCount}`);
            values.push(adults);
            paramCount++;
        }

        if (children !== undefined) {
            updates.push(`children = $${paramCount}`);
            values.push(children);
            paramCount++;
        }

        if (message !== undefined) {
            updates.push(`message = $${paramCount}`);
            values.push(message);
            paramCount++;
        }

        if (status !== undefined) {
            updates.push(`status = $${paramCount}`);
            values.push(status);
            paramCount++;
        }

        if (totalAmount !== undefined) {
            updates.push(`total_amount = $${paramCount}`);
            values.push(totalAmount);
            paramCount++;
        }

        if (currency !== undefined) {
            updates.push(`currency = $${paramCount}`);
            values.push(currency);
            paramCount++;
        }

        if (specialRequests !== undefined) {
            updates.push(`special_requests = $${paramCount}`);
            values.push(specialRequests);
            paramCount++;
        }

        if (updates.length === 0) {
            throw new Error('No valid fields to update');
        }

        values.push(id);
        const text = `
            UPDATE bookings 
            SET ${updates.join(', ')} 
            WHERE id = $${paramCount}
            RETURNING *
        `;

        const result = await query(text, values);
        return result.rows[0];
    }

    /**
     * @description Update booking status
     * @data {number} id - Booking ID
     * @data {string} status - New status
     */
    static async updateStatus(id, status) {
        const text = `
            UPDATE bookings 
            SET status = $1 
            WHERE id = $2
            RETURNING *
        `;

        const result = await query(text, [status, id]);
        return result.rows[0];
    }

    /**
     * @description Delete booking by ID
     * @data {number} id - Booking ID
     */
    static async delete(id) {
        const text = 'DELETE FROM bookings WHERE id = $1 RETURNING *';
        const result = await query(text, [id]);
        return result.rows[0];
    }

    /**
     * @description Check availability for a property in date range
     * @data {number} propertyId - Property ID
     * @data {Date} startDate - Check-in date
     * @data {Date} endDate - Check-out date
     * @data {number} excludeBookingId - Booking ID to exclude (for updates)
     */
    static async checkAvailability(propertyId, startDate, endDate, excludeBookingId = null) {
        let text = `
            SELECT COUNT(*) as conflicting_bookings
            FROM bookings 
            WHERE property_id = $1 
            AND status IN ('Confirmed', 'Approved')
            AND (
                (start_date <= $2 AND end_date > $2) OR
                (start_date < $3 AND end_date >= $3) OR
                (start_date >= $2 AND end_date <= $3)
            )
        `;

        const values = [propertyId, startDate, endDate];

        if (excludeBookingId) {
            text += ' AND id != $4';
            values.push(excludeBookingId);
        }

        const result = await query(text, values);
        return parseInt(result.rows[0].conflicting_bookings) === 0;
    }

    /**
     * @description Get booking statistics
     * @data {Object} options - Filter options (startDate, endDate, propertyId)
     */
    static async getStats(options = {}) {
        const { startDate, endDate, propertyId } = options;
        
        const conditions = [];
        const values = [];
        let paramCount = 1;

        if (startDate) {
            conditions.push(`b.start_date >= $${paramCount}`);
            values.push(startDate);
            paramCount++;
        }

        if (endDate) {
            conditions.push(`b.end_date <= $${paramCount}`);
            values.push(endDate);
            paramCount++;
        }

        if (propertyId) {
            conditions.push(`b.property_id = $${paramCount}`);
            values.push(propertyId);
            paramCount++;
        }

        const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

        const text = `
            SELECT 
                COUNT(*) as total_bookings,
                COUNT(CASE WHEN status = 'Pending' THEN 1 END) as pending_bookings,
                COUNT(CASE WHEN status = 'Confirmed' THEN 1 END) as confirmed_bookings,
                COUNT(CASE WHEN status = 'Approved' THEN 1 END) as approved_bookings,
                COUNT(CASE WHEN status = 'Canceled' THEN 1 END) as canceled_bookings,
                COUNT(CASE WHEN status = 'Completed' THEN 1 END) as completed_bookings,
                SUM(total_amount) as total_revenue,
                AVG(total_amount) as average_booking_value,
                SUM(nights) as total_nights,
                AVG(nights) as average_nights_per_booking,
                SUM(adults + children) as total_guests,
                AVG(adults + children) as average_guests_per_booking
            FROM bookings b
            ${whereClause}
        `;

        const result = await query(text, values);
        return result.rows[0];
    }

    /**
     * @description Get upcoming bookings
     * @data {number} days - Number of days ahead to look
     * @data {number} limit - Maximum number of bookings to return
     */
    static async getUpcomingBookings(days = 30, limit = 10) {
        const text = `
            SELECT 
                b.*,
                p.name as property_name,
                p.slug as property_slug,
                a.name as area_name
            FROM bookings b
            LEFT JOIN properties p ON b.property_id = p.id
            LEFT JOIN areas a ON p.area_id = a.id
            WHERE b.start_date BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '${days} days'
            AND b.status IN ('Confirmed', 'Approved')
            ORDER BY b.start_date ASC
            LIMIT $1
        `;

        const result = await query(text, [limit]);
        return result.rows;
    }

    /**
     * @description Get bookings by guest email
     * @data {string} email - Guest email address
     */
    static async findByGuestEmail(email) {
        const text = `
            SELECT 
                b.*,
                p.name as property_name,
                p.slug as property_slug,
                a.name as area_name,
                i.invoice_number,
                i.payment_status
            FROM bookings b
            LEFT JOIN properties p ON b.property_id = p.id
            LEFT JOIN areas a ON p.area_id = a.id
            LEFT JOIN invoices i ON i.booking_id = b.id
            WHERE b.email = $1
            ORDER BY b.created_at DESC
        `;

        const result = await query(text, [email]);
        return result.rows;
    }
}

export default Booking;