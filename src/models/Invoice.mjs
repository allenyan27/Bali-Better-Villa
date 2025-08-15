import { query } from '../config/database.mjs';
import { generateInvoiceNumber, formatDate } from '../utils/helpers.mjs';

/**
 * @description Invoice model for managing booking invoices and payments
 * @data {Object} Invoice model with CRUD operations
 */
class Invoice {
    /**
     * @description Create a new invoice
     * @data {Object} invoiceData - Invoice data object
     */
    static async create(invoiceData) {
        const {
            bookingId,
            subtotal,
            taxAmount = 0,
            taxRate = 0,
            discountAmount = 0,
            totalAmount,
            currency = 'USD',
            paymentMethod = null,
            dueDate = null,
            notes = '',
            invoiceDate = new Date()
        } = invoiceData;

        const invoiceNumber = generateInvoiceNumber();

        const text = `
            INSERT INTO invoices (
                invoice_number, booking_id, subtotal, tax_amount, tax_rate,
                discount_amount, total_amount, currency, payment_method,
                due_date, notes, invoice_date
            ) 
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) 
            RETURNING *
        `;

        const values = [
            invoiceNumber, bookingId, subtotal, taxAmount, taxRate,
            discountAmount, totalAmount, currency, paymentMethod,
            dueDate, notes, formatDate(invoiceDate)
        ];

        const result = await query(text, values);
        return result.rows[0];
    }

    /**
     * @description Get all invoices with optional filters and pagination
     * @data {Object} options - Query options (page, limit, paymentStatus, bookingId, etc.)
     */
    static async findAll(options = {}) {
        const {
            page = 1,
            limit = 10,
            paymentStatus = null,
            bookingId = null,
            propertyId = null,
            startDate = null,
            endDate = null,
            search = ''
        } = options;

        const offset = (page - 1) * limit;
        const conditions = [];
        const values = [];
        let paramCount = 1;

        if (paymentStatus) {
            conditions.push(`i.payment_status = $${paramCount}`);
            values.push(paymentStatus);
            paramCount++;
        }

        if (bookingId) {
            conditions.push(`i.booking_id = $${paramCount}`);
            values.push(bookingId);
            paramCount++;
        }

        if (propertyId) {
            conditions.push(`b.property_id = $${paramCount}`);
            values.push(propertyId);
            paramCount++;
        }

        if (startDate) {
            conditions.push(`i.invoice_date >= $${paramCount}`);
            values.push(startDate);
            paramCount++;
        }

        if (endDate) {
            conditions.push(`i.invoice_date <= $${paramCount}`);
            values.push(endDate);
            paramCount++;
        }

        if (search) {
            conditions.push(`(
                i.invoice_number ILIKE $${paramCount} OR 
                b.booking_id ILIKE $${paramCount} OR 
                b.first_name ILIKE $${paramCount} OR 
                b.last_name ILIKE $${paramCount} OR
                p.name ILIKE $${paramCount}
            )`);
            values.push(`%${search}%`);
            paramCount++;
        }

        const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

        // Get total count
        const countText = `
            SELECT COUNT(*) 
            FROM invoices i 
            LEFT JOIN bookings b ON i.booking_id = b.id 
            LEFT JOIN properties p ON b.property_id = p.id 
            ${whereClause}
        `;
        const countResult = await query(countText, values);
        const total = parseInt(countResult.rows[0].count);

        // Get invoices with booking and property information
        const text = `
            SELECT 
                i.*,
                b.booking_id as booking_reference,
                b.first_name,
                b.last_name,
                b.email,
                b.start_date,
                b.end_date,
                b.nights,
                b.adults,
                b.children,
                b.status as booking_status,
                p.name as property_name,
                p.slug as property_slug,
                a.name as area_name,
                a.slug as area_slug
            FROM invoices i
            LEFT JOIN bookings b ON i.booking_id = b.id
            LEFT JOIN properties p ON b.property_id = p.id
            LEFT JOIN areas a ON p.area_id = a.id
            ${whereClause}
            ORDER BY i.created_at DESC 
            LIMIT $${paramCount} OFFSET $${paramCount + 1}
        `;

        values.push(limit, offset);
        const result = await query(text, values);

        return {
            invoices: result.rows,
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
     * @description Find invoice by ID with full details
     * @data {number} id - Invoice ID
     */
    static async findById(id) {
        const text = `
            SELECT 
                i.*,
                b.booking_id as booking_reference,
                b.first_name,
                b.last_name,
                b.email,
                b.phone,
                b.start_date,
                b.end_date,
                b.nights,
                b.adults,
                b.children,
                b.status as booking_status,
                b.message,
                b.special_requests,
                p.name as property_name,
                p.slug as property_slug,
                p.image as property_image,
                a.name as area_name,
                a.slug as area_slug
            FROM invoices i
            LEFT JOIN bookings b ON i.booking_id = b.id
            LEFT JOIN properties p ON b.property_id = p.id
            LEFT JOIN areas a ON p.area_id = a.id
            WHERE i.id = $1
        `;

        const result = await query(text, [id]);
        return result.rows[0];
    }

    /**
     * @description Find invoice by invoice number
     * @data {string} invoiceNumber - Invoice number
     */
    static async findByInvoiceNumber(invoiceNumber) {
        const text = `
            SELECT 
                i.*,
                b.booking_id as booking_reference,
                b.first_name,
                b.last_name,
                b.email,
                b.phone,
                b.start_date,
                b.end_date,
                b.nights,
                b.adults,
                b.children,
                b.status as booking_status,
                p.name as property_name,
                p.slug as property_slug,
                a.name as area_name,
                a.slug as area_slug
            FROM invoices i
            LEFT JOIN bookings b ON i.booking_id = b.id
            LEFT JOIN properties p ON b.property_id = p.id
            LEFT JOIN areas a ON p.area_id = a.id
            WHERE i.invoice_number = $1
        `;

        const result = await query(text, [invoiceNumber]);
        return result.rows[0];
    }

    /**
     * @description Find invoice by booking ID
     * @data {number} bookingId - Booking ID
     */
    static async findByBookingId(bookingId) {
        const text = `
            SELECT 
                i.*,
                b.booking_id as booking_reference,
                b.first_name,
                b.last_name,
                b.email,
                p.name as property_name,
                p.slug as property_slug,
                a.name as area_name
            FROM invoices i
            LEFT JOIN bookings b ON i.booking_id = b.id
            LEFT JOIN properties p ON b.property_id = p.id
            LEFT JOIN areas a ON p.area_id = a.id
            WHERE i.booking_id = $1
        `;

        const result = await query(text, [bookingId]);
        return result.rows[0];
    }

    /**
     * @description Update invoice by ID
     * @data {number} id - Invoice ID
     * @data {Object} updateData - Data to update
     */
    static async update(id, updateData) {
        const {
            subtotal,
            taxAmount,
            taxRate,
            discountAmount,
            totalAmount,
            currency,
            paymentStatus,
            paymentMethod,
            paymentDate,
            dueDate,
            notes
        } = updateData;

        const updates = [];
        const values = [];
        let paramCount = 1;

        if (subtotal !== undefined) {
            updates.push(`subtotal = $${paramCount}`);
            values.push(subtotal);
            paramCount++;
        }

        if (taxAmount !== undefined) {
            updates.push(`tax_amount = $${paramCount}`);
            values.push(taxAmount);
            paramCount++;
        }

        if (taxRate !== undefined) {
            updates.push(`tax_rate = $${paramCount}`);
            values.push(taxRate);
            paramCount++;
        }

        if (discountAmount !== undefined) {
            updates.push(`discount_amount = $${paramCount}`);
            values.push(discountAmount);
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

        if (paymentStatus !== undefined) {
            updates.push(`payment_status = $${paramCount}`);
            values.push(paymentStatus);
            paramCount++;
        }

        if (paymentMethod !== undefined) {
            updates.push(`payment_method = $${paramCount}`);
            values.push(paymentMethod);
            paramCount++;
        }

        if (paymentDate !== undefined) {
            updates.push(`payment_date = $${paramCount}`);
            values.push(paymentDate);
            paramCount++;
        }

        if (dueDate !== undefined) {
            updates.push(`due_date = $${paramCount}`);
            values.push(dueDate);
            paramCount++;
        }

        if (notes !== undefined) {
            updates.push(`notes = $${paramCount}`);
            values.push(notes);
            paramCount++;
        }

        if (updates.length === 0) {
            throw new Error('No valid fields to update');
        }

        values.push(id);
        const text = `
            UPDATE invoices 
            SET ${updates.join(', ')} 
            WHERE id = $${paramCount}
            RETURNING *
        `;

        const result = await query(text, values);
        return result.rows[0];
    }

    /**
     * @description Update payment status
     * @data {number} id - Invoice ID
     * @data {string} paymentStatus - New payment status
     * @data {string} paymentMethod - Payment method (optional)
     * @data {Date} paymentDate - Payment date (optional, defaults to now)
     */
    static async updatePaymentStatus(id, paymentStatus, paymentMethod = null, paymentDate = new Date()) {
        const text = `
            UPDATE invoices 
            SET payment_status = $1, payment_method = $2, payment_date = $3
            WHERE id = $4
            RETURNING *
        `;

        const result = await query(text, [paymentStatus, paymentMethod, paymentDate, id]);
        return result.rows[0];
    }

    /**
     * @description Delete invoice by ID
     * @data {number} id - Invoice ID
     */
    static async delete(id) {
        const text = 'DELETE FROM invoices WHERE id = $1 RETURNING *';
        const result = await query(text, [id]);
        return result.rows[0];
    }

    /**
     * @description Check if invoice number exists
     * @data {string} invoiceNumber - Invoice number to check
     * @data {number} excludeId - ID to exclude from check (for updates)
     */
    static async invoiceNumberExists(invoiceNumber, excludeId = null) {
        let text = 'SELECT id FROM invoices WHERE invoice_number = $1';
        const values = [invoiceNumber];

        if (excludeId) {
            text += ' AND id != $2';
            values.push(excludeId);
        }

        const result = await query(text, values);
        return result.rows.length > 0;
    }

    /**
     * @description Get invoice statistics
     * @data {Object} options - Filter options (startDate, endDate, propertyId)
     */
    static async getStats(options = {}) {
        const { startDate, endDate, propertyId } = options;
        
        const conditions = [];
        const values = [];
        let paramCount = 1;

        if (startDate) {
            conditions.push(`i.invoice_date >= $${paramCount}`);
            values.push(startDate);
            paramCount++;
        }

        if (endDate) {
            conditions.push(`i.invoice_date <= $${paramCount}`);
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
                COUNT(*) as total_invoices,
                COUNT(CASE WHEN payment_status = 'Pending' THEN 1 END) as pending_invoices,
                COUNT(CASE WHEN payment_status = 'Paid' THEN 1 END) as paid_invoices,
                COUNT(CASE WHEN payment_status = 'Partially_Paid' THEN 1 END) as partially_paid_invoices,
                COUNT(CASE WHEN payment_status = 'Overdue' THEN 1 END) as overdue_invoices,
                COUNT(CASE WHEN payment_status = 'Canceled' THEN 1 END) as canceled_invoices,
                COUNT(CASE WHEN payment_status = 'Refunded' THEN 1 END) as refunded_invoices,
                SUM(total_amount) as total_revenue,
                SUM(CASE WHEN payment_status = 'Paid' THEN total_amount ELSE 0 END) as paid_revenue,
                SUM(CASE WHEN payment_status = 'Pending' THEN total_amount ELSE 0 END) as pending_revenue,
                AVG(total_amount) as average_invoice_amount,
                SUM(tax_amount) as total_tax_collected,
                SUM(discount_amount) as total_discounts_given
            FROM invoices i
            LEFT JOIN bookings b ON i.booking_id = b.id
            ${whereClause}
        `;

        const result = await query(text, values);
        return result.rows[0];
    }

    /**
     * @description Get overdue invoices
     * @data {number} limit - Maximum number of invoices to return
     */
    static async getOverdueInvoices(limit = 10) {
        const text = `
            SELECT 
                i.*,
                b.booking_id as booking_reference,
                b.first_name,
                b.last_name,
                b.email,
                p.name as property_name,
                a.name as area_name,
                (CURRENT_DATE - i.due_date) as days_overdue
            FROM invoices i
            LEFT JOIN bookings b ON i.booking_id = b.id
            LEFT JOIN properties p ON b.property_id = p.id
            LEFT JOIN areas a ON p.area_id = a.id
            WHERE i.payment_status IN ('Pending', 'Partially_Paid')
            AND i.due_date < CURRENT_DATE
            ORDER BY i.due_date ASC
            LIMIT $1
        `;

        const result = await query(text, [limit]);
        return result.rows;
    }

    /**
     * @description Get recent invoices
     * @data {number} limit - Number of recent invoices to fetch
     */
    static async getRecentInvoices(limit = 10) {
        const text = `
            SELECT 
                i.*,
                b.booking_id as booking_reference,
                b.first_name,
                b.last_name,
                p.name as property_name,
                a.name as area_name
            FROM invoices i
            LEFT JOIN bookings b ON i.booking_id = b.id
            LEFT JOIN properties p ON b.property_id = p.id
            LEFT JOIN areas a ON p.area_id = a.id
            ORDER BY i.created_at DESC
            LIMIT $1
        `;

        const result = await query(text, [limit]);
        return result.rows;
    }

    /**
     * @description Calculate invoice totals with tax and discount
     * @data {number} subtotal - Base amount before tax and discount
     * @data {number} taxRate - Tax rate as percentage (e.g., 10 for 10%)
     * @data {number} discountAmount - Discount amount
     */
    static calculateTotals(subtotal, taxRate = 0, discountAmount = 0) {
        const taxAmount = (subtotal * taxRate) / 100;
        const totalAmount = subtotal + taxAmount - discountAmount;

        return {
            subtotal: parseFloat(subtotal.toFixed(2)),
            taxRate: parseFloat(taxRate.toFixed(2)),
            taxAmount: parseFloat(taxAmount.toFixed(2)),
            discountAmount: parseFloat(discountAmount.toFixed(2)),
            totalAmount: parseFloat(Math.max(0, totalAmount).toFixed(2))
        };
    }

    /**
     * @description Get invoices by payment method
     * @data {string} paymentMethod - Payment method to filter by
     * @data {Object} options - Additional options (page, limit)
     */
    static async findByPaymentMethod(paymentMethod, options = {}) {
        const { page = 1, limit = 20 } = options;
        const offset = (page - 1) * limit;

        const text = `
            SELECT 
                i.*,
                b.booking_id as booking_reference,
                b.first_name,
                b.last_name,
                p.name as property_name,
                a.name as area_name
            FROM invoices i
            LEFT JOIN bookings b ON i.booking_id = b.id
            LEFT JOIN properties p ON b.property_id = p.id
            LEFT JOIN areas a ON p.area_id = a.id
            WHERE i.payment_method = $1
            ORDER BY i.created_at DESC
            LIMIT $2 OFFSET $3
        `;

        const result = await query(text, [paymentMethod, limit, offset]);
        
        // Get total count for pagination
        const countText = `
            SELECT COUNT(*) 
            FROM invoices i
            WHERE i.payment_method = $1
        `;
        const countResult = await query(countText, [paymentMethod]);
        const total = parseInt(countResult.rows[0].count);

        return {
            invoices: result.rows,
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
     * @description Get monthly revenue summary
     * @data {number} year - Year to get summary for
     */
    static async getMonthlyRevenue(year) {
        const text = `
            SELECT 
                EXTRACT(MONTH FROM i.invoice_date) as month,
                TO_CHAR(i.invoice_date, 'Month') as month_name,
                COUNT(*) as invoice_count,
                SUM(i.total_amount) as total_revenue,
                SUM(CASE WHEN i.payment_status = 'Paid' THEN i.total_amount ELSE 0 END) as paid_revenue,
                SUM(CASE WHEN i.payment_status = 'Pending' THEN i.total_amount ELSE 0 END) as pending_revenue
            FROM invoices i
            WHERE EXTRACT(YEAR FROM i.invoice_date) = $1
            GROUP BY EXTRACT(MONTH FROM i.invoice_date), TO_CHAR(i.invoice_date, 'Month')
            ORDER BY EXTRACT(MONTH FROM i.invoice_date)
        `;

        const result = await query(text, [year]);
        return result.rows;
    }

    /**
     * @description Bulk update payment status for multiple invoices
     * @data {Array} invoiceIds - Array of invoice IDs
     * @data {string} paymentStatus - New payment status
     * @data {string} paymentMethod - Payment method (optional)
     */
    static async bulkUpdatePaymentStatus(invoiceIds, paymentStatus, paymentMethod = null) {
        const updateResults = {
            updated: [],
            failed: []
        };

        for (const id of invoiceIds) {
            try {
                const invoiceId = parseInt(id);

                const text = `
                    UPDATE invoices 
                    SET payment_status = $1, payment_method = $2, payment_date = $3
                    WHERE id = $4
                    RETURNING *
                `;
                
                const result = await query(text, [paymentStatus, paymentMethod, new Date(), invoiceId]);
                
                if (result.rows.length > 0) {
                    updateResults.updated.push(result.rows[0]);
                } else {
                    updateResults.failed.push({
                        id: invoiceId,
                        error: 'Invoice not found'
                    });
                }

            } catch (error) {
                updateResults.failed.push({
                    id: id,
                    error: error.message
                });
            }
        }

        return {
            updated: updateResults.updated,
            failed: updateResults.failed,
            summary: {
                total: invoiceIds.length,
                successful: updateResults.updated.length,
                failed: updateResults.failed.length
            }
        };
    }

    /**
     * @description Get payment status distribution
     * @data {Object} Payment status statistics
     */
    static async getPaymentStatusDistribution() {
        const text = `
            SELECT 
                payment_status,
                COUNT(*) as count,
                SUM(total_amount) as total_amount,
                ROUND((COUNT(*) * 100.0 / SUM(COUNT(*)) OVER()), 2) as percentage
            FROM invoices
            GROUP BY payment_status
            ORDER BY count DESC
        `;

        const result = await query(text);
        return result.rows;
    }
}

export default Invoice;