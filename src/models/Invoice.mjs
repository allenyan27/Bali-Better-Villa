import { query } from '../config/database.mjs';
import { generateInvoiceNumber, formatDate } from '../utils/helpers.mjs';

/**
 * @description Invoice model for managing booking invoices and billing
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
            taxRate = 0,
            discountAmount = 0,
            currency = 'USD',
            dueDate = null,
            notes = '',
            paymentMethod = null
        } = invoiceData;

        const invoiceNumber = generateInvoiceNumber();
        const taxAmount = (subtotal * taxRate) / 100;
        const totalAmount = subtotal + taxAmount - discountAmount;
        const invoiceDate = formatDate(new Date());
        
        // If no due date provided, set it to 30 days from invoice date
        const finalDueDate = dueDate || formatDate(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000));

        const text = `
            INSERT INTO invoices (
                invoice_number, booking_id, subtotal, tax_amount, tax_rate,
                discount_amount, total_amount, currency, due_date, notes,
                invoice_date, payment_method
            ) 
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) 
            RETURNING *
        `;

        const values = [
            invoiceNumber, bookingId, subtotal, taxAmount, taxRate,
            discountAmount, totalAmount, currency, finalDueDate, notes,
            invoiceDate, paymentMethod
        ];

        const result = await query(text, values);
        return result.rows[0];
    }

    /**
     * @description Get all invoices with optional filters and pagination
     * @data {Object} options - Query options (page, limit, paymentStatus, etc.)
     */
    static async findAll(options = {}) {
        const {
            page = 1,
            limit = 10,
            paymentStatus = null,
            bookingId = null,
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
                b.booking_id,
                b.first_name,
                b.last_name,
                b.email,
                b.start_date,
                b.end_date,
                b.nights,
                b.adults,
                b.children,
                p.name as property_name,
                p.slug as property_slug,
                a.name as area_name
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
                b.booking_id,
                b.first_name,
                b.last_name,
                b.email,
                b.phone,
                b.start_date,
                b.end_date,
                b.nights,
                b.adults,
                b.children,
                b.message,
                b.special_requests,
                p.name as property_name,
                p.slug as property_slug,
                p.image as property_image,
                p.max_guest,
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
                b.booking_id,
                b.first_name,
                b.last_name,
                b.email,
                b.start_date,
                b.end_date,
                b.nights,
                p.name as property_name,
                p.slug as property_slug,
                a.name as area_name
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
                b.booking_id,
                b.first_name,
                b.last_name,
                b.email,
                p.name as property_name,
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
            taxRate,
            discountAmount,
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
            updates.push(`subtotal = ${paramCount}`);
            values.push(subtotal);
            paramCount++;

            // Recalculate tax and total if subtotal changes
            const currentInvoice = await this.findById(id);
            const newTaxAmount = (subtotal * (currentInvoice.tax_rate || 0)) / 100;
            const newTotalAmount = subtotal + newTaxAmount - (currentInvoice.discount_amount || 0);

            updates.push(`tax_amount = ${paramCount}`);
            values.push(newTaxAmount);
            paramCount++;

            updates.push(`total_amount = ${paramCount}`);
            values.push(newTotalAmount);
            paramCount++;
        }

        if (taxRate !== undefined) {
            updates.push(`tax_rate = ${paramCount}`);
            values.push(taxRate);
            paramCount++;

            // Recalculate tax and total if tax rate changes
            const currentInvoice = await this.findById(id);
            const newTaxAmount = ((currentInvoice.subtotal || 0) * taxRate) / 100;
            const newTotalAmount = (currentInvoice.subtotal || 0) + newTaxAmount - (currentInvoice.discount_amount || 0);

            updates.push(`tax_amount = ${paramCount}`);
            values.push(newTaxAmount);
            paramCount++;

            updates.push(`total_amount = ${paramCount}`);
            values.push(newTotalAmount);
            paramCount++;
        }

        if (discountAmount !== undefined) {
            updates.push(`discount_amount = ${paramCount}`);
            values.push(discountAmount);
            paramCount++;

            // Recalculate total if discount changes
            const currentInvoice = await this.findById(id);
            const newTotalAmount = (currentInvoice.subtotal || 0) + (currentInvoice.tax_amount || 0) - discountAmount;

            updates.push(`total_amount = ${paramCount}`);
            values.push(newTotalAmount);
            paramCount++;
        }

        if (paymentStatus !== undefined) {
            updates.push(`payment_status = ${paramCount}`);
            values.push(paymentStatus);
            paramCount++;

            // Set payment date if status is 'Paid'
            if (paymentStatus === 'Paid' && !paymentDate) {
                updates.push(`payment_date = ${paramCount}`);
                values.push(new Date());
                paramCount++;
            }
        }

        if (paymentMethod !== undefined) {
            updates.push(`payment_method = ${paramCount}`);
            values.push(paymentMethod);
            paramCount++;
        }

        if (paymentDate !== undefined) {
            updates.push(`payment_date = ${paramCount}`);
            values.push(paymentDate);
            paramCount++;
        }

        if (dueDate !== undefined) {
            updates.push(`due_date = ${paramCount}`);
            values.push(dueDate);
            paramCount++;
        }

        if (notes !== undefined) {
            updates.push(`notes = ${paramCount}`);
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
            WHERE id = ${paramCount}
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
     */
    static async updatePaymentStatus(id, paymentStatus, paymentMethod = null) {
        const updates = ['payment_status = $1'];
        const values = [paymentStatus];
        let paramCount = 2;

        if (paymentStatus === 'Paid') {
            updates.push(`payment_date = ${paramCount}`);
            values.push(new Date());
            paramCount++;
        }

        if (paymentMethod) {
            updates.push(`payment_method = ${paramCount}`);
            values.push(paymentMethod);
            paramCount++;
        }

        values.push(id);
        const text = `
            UPDATE invoices 
            SET ${updates.join(', ')} 
            WHERE id = ${paramCount}
            RETURNING *
        `;

        const result = await query(text, values);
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
     * @description Get invoice statistics
     * @data {Object} options - Filter options (startDate, endDate, paymentStatus)
     */
    static async getStats(options = {}) {
        const { startDate, endDate, paymentStatus } = options;
        
        const conditions = [];
        const values = [];
        let paramCount = 1;

        if (startDate) {
            conditions.push(`i.invoice_date >= ${paramCount}`);
            values.push(startDate);
            paramCount++;
        }

        if (endDate) {
            conditions.push(`i.invoice_date <= ${paramCount}`);
            values.push(endDate);
            paramCount++;
        }

        if (paymentStatus) {
            conditions.push(`i.payment_status = ${paramCount}`);
            values.push(paymentStatus);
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
                SUM(total_amount) as total_amount,
                SUM(CASE WHEN payment_status = 'Paid' THEN total_amount ELSE 0 END) as paid_amount,
                SUM(CASE WHEN payment_status = 'Pending' THEN total_amount ELSE 0 END) as pending_amount,
                SUM(CASE WHEN payment_status = 'Overdue' THEN total_amount ELSE 0 END) as overdue_amount,
                AVG(total_amount) as average_invoice_amount,
                SUM(tax_amount) as total_tax_collected,
                SUM(discount_amount) as total_discounts_given
            FROM invoices i
            ${whereClause}
        `;

        const result = await query(text, values);
        return result.rows[0];
    }

    /**
     * @description Get overdue invoices
     * @data {number} limit - Maximum number of invoices to return
     */
    static async getOverdueInvoices(limit = 50) {
        const text = `
            UPDATE invoices 
            SET payment_status = 'Overdue' 
            WHERE due_date < CURRENT_DATE 
            AND payment_status = 'Pending'
            RETURNING *;
            
            SELECT 
                i.*,
                b.booking_id,
                b.first_name,
                b.last_name,
                b.email,
                p.name as property_name
            FROM invoices i
            LEFT JOIN bookings b ON i.booking_id = b.id
            LEFT JOIN properties p ON b.property_id = p.id
            WHERE i.payment_status = 'Overdue'
            ORDER BY i.due_date ASC
            LIMIT $1
        `;

        const result = await query(text, [limit]);
        return result.rows;
    }

    /**
     * @description Get revenue report by period
     * @data {string} period - Period type ('daily', 'weekly', 'monthly', 'yearly')
     * @data {Date} startDate - Start date for report
     * @data {Date} endDate - End date for report
     */
    static async getRevenueReport(period = 'monthly', startDate, endDate) {
        let dateFormat;
        switch (period) {
            case 'daily':
                dateFormat = 'YYYY-MM-DD';
                break;
            case 'weekly':
                dateFormat = 'YYYY-"W"WW';
                break;
            case 'monthly':
                dateFormat = 'YYYY-MM';
                break;
            case 'yearly':
                dateFormat = 'YYYY';
                break;
            default:
                dateFormat = 'YYYY-MM';
        }

        const text = `
            SELECT 
                TO_CHAR(i.invoice_date, '${dateFormat}') as period,
                COUNT(*) as invoice_count,
                SUM(i.total_amount) as total_revenue,
                SUM(CASE WHEN i.payment_status = 'Paid' THEN i.total_amount ELSE 0 END) as paid_revenue,
                SUM(i.tax_amount) as total_tax,
                SUM(i.discount_amount) as total_discounts,
                AVG(i.total_amount) as average_invoice_amount
            FROM invoices i
            WHERE i.invoice_date BETWEEN $1 AND $2
            GROUP BY TO_CHAR(i.invoice_date, '${dateFormat}')
            ORDER BY period
        `;

        const result = await query(text, [startDate, endDate]);
        return result.rows;
    }

    /**
     * @description Generate invoice PDF data (returns data for PDF generation)
     * @data {number} id - Invoice ID
     */
    static async getInvoicePdfData(id) {
        const invoice = await this.findById(id);
        if (!invoice) {
            throw new Error('Invoice not found');
        }

        return {
            invoice: {
                number: invoice.invoice_number,
                date: invoice.invoice_date,
                dueDate: invoice.due_date,
                status: invoice.payment_status
            },
            booking: {
                id: invoice.booking_id,
                dates: {
                    checkIn: invoice.start_date,
                    checkOut: invoice.end_date,
                    nights: invoice.nights
                },
                guests: {
                    adults: invoice.adults,
                    children: invoice.children
                }
            },
            customer: {
                name: `${invoice.first_name} ${invoice.last_name}`,
                email: invoice.email,
                phone: invoice.phone
            },
            property: {
                name: invoice.property_name,
                area: invoice.area_name,
                image: invoice.property_image
            },
            financial: {
                subtotal: parseFloat(invoice.subtotal),
                taxRate: parseFloat(invoice.tax_rate),
                taxAmount: parseFloat(invoice.tax_amount),
                discountAmount: parseFloat(invoice.discount_amount),
                totalAmount: parseFloat(invoice.total_amount),
                currency: invoice.currency
            },
            payment: {
                status: invoice.payment_status,
                method: invoice.payment_method,
                date: invoice.payment_date
            },
            notes: invoice.notes,
            specialRequests: invoice.special_requests
        };
    }
}

export default Invoice;