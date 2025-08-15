import Invoice from '../models/Invoice.mjs';
import Booking from '../models/Booking.mjs';
import { formatDate } from '../utils/helpers.mjs';

/**
 * @description Invoice controller for handling HTTP requests related to invoices
 * @data {Object} Controller object with CRUD operations for invoices
 */
class InvoiceController {
    /**
     * @description Create a new invoice
     * @data {Object} req - Express request object
     * @data {Object} res - Express response object
     */
    static async createInvoice(req, res) {
        try {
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
            } = req.body;

            // Validate required fields
            if (!bookingId || isNaN(parseInt(bookingId))) {
                return res.status(400).json({
                    success: false,
                    status: 'error',
                    message: 'Valid booking ID is required'
                });
            }

            if (!subtotal || isNaN(parseFloat(subtotal)) || parseFloat(subtotal) < 0) {
                return res.status(400).json({
                    success: false,
                    status: 'error',
                    message: 'Valid subtotal amount is required'
                });
            }

            if (!totalAmount || isNaN(parseFloat(totalAmount)) || parseFloat(totalAmount) < 0) {
                return res.status(400).json({
                    success: false,
                    status: 'error',
                    message: 'Valid total amount is required'
                });
            }

            // Check if booking exists
            const booking = await Booking.findById(parseInt(bookingId));
            if (!booking) {
                return res.status(404).json({
                    success: false,
                    status: 'error',
                    message: 'Booking not found'
                });
            }

            // Check if invoice already exists for this booking
            const existingInvoice = await Invoice.findByBookingId(parseInt(bookingId));
            if (existingInvoice) {
                return res.status(409).json({
                    success: false,
                    status: 'error',
                    message: 'Invoice already exists for this booking'
                });
            }

            // Validate due date if provided
            let parsedDueDate = null;
            if (dueDate) {
                parsedDueDate = new Date(dueDate);
                if (isNaN(parsedDueDate.getTime())) {
                    return res.status(400).json({
                        success: false,
                        status: 'error',
                        message: 'Invalid due date format'
                    });
                }
            }

            // Validate invoice date
            let parsedInvoiceDate = new Date(invoiceDate);
            if (isNaN(parsedInvoiceDate.getTime())) {
                parsedInvoiceDate = new Date();
            }

            // Create the invoice
            const invoiceData = {
                bookingId: parseInt(bookingId),
                subtotal: parseFloat(subtotal),
                taxAmount: parseFloat(taxAmount),
                taxRate: parseFloat(taxRate),
                discountAmount: parseFloat(discountAmount),
                totalAmount: parseFloat(totalAmount),
                currency: currency.toUpperCase(),
                paymentMethod: paymentMethod ? paymentMethod.trim() : null,
                dueDate: parsedDueDate ? formatDate(parsedDueDate) : null,
                notes: notes.trim(),
                invoiceDate: parsedInvoiceDate
            };

            const newInvoice = await Invoice.create(invoiceData);

            // Get the full invoice details
            const fullInvoice = await Invoice.findById(newInvoice.id);

            res.status(201).json({
                success: true,
                status: 'success',
                message: 'Invoice created successfully',
                data: {
                    invoice: fullInvoice
                }
            });

        } catch (error) {
            console.error('Error creating invoice:', error);
            res.status(500).json({
                success: false,
                status: 'error',
                message: 'Internal server error while creating invoice',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    /**
     * @description Get all invoices with optional filters and pagination
     * @data {Object} req - Express request object
     * @data {Object} res - Express response object
     */
    static async getAllInvoices(req, res) {
        try {
            const {
                page = 1,
                limit = 10,
                search = '',
                paymentStatus = null,
                bookingId = null,
                propertyId = null,
                startDate = null,
                endDate = null
            } = req.query;

            // Validate pagination parameters
            const pageNum = parseInt(page, 10);
            const limitNum = parseInt(limit, 10);

            if (isNaN(pageNum) || pageNum < 1) {
                return res.status(400).json({
                    success: false,
                    status: 'error',
                    message: 'Page must be a positive integer'
                });
            }

            if (isNaN(limitNum) || limitNum < 1 || limitNum > 100) {
                return res.status(400).json({
                    success: false,
                    status: 'error',
                    message: 'Limit must be between 1 and 100'
                });
            }

            // Validate payment status if provided
            if (paymentStatus && !['Pending', 'Paid', 'Partially_Paid', 'Overdue', 'Canceled', 'Refunded'].includes(paymentStatus)) {
                return res.status(400).json({
                    success: false,
                    status: 'error',
                    message: 'Invalid payment status value'
                });
            }

            // Validate dates if provided
            let parsedStartDate = null;
            let parsedEndDate = null;

            if (startDate) {
                parsedStartDate = new Date(startDate);
                if (isNaN(parsedStartDate.getTime())) {
                    return res.status(400).json({
                        success: false,
                        status: 'error',
                        message: 'Invalid start date format'
                    });
                }
            }

            if (endDate) {
                parsedEndDate = new Date(endDate);
                if (isNaN(parsedEndDate.getTime())) {
                    return res.status(400).json({
                        success: false,
                        status: 'error',
                        message: 'Invalid end date format'
                    });
                }
            }

            if (parsedStartDate && parsedEndDate && parsedStartDate >= parsedEndDate) {
                return res.status(400).json({
                    success: false,
                    status: 'error',
                    message: 'End date must be after start date'
                });
            }

            // Build filter options
            const filterOptions = {
                page: pageNum,
                limit: limitNum,
                search: search.trim(),
                paymentStatus: paymentStatus,
                bookingId: bookingId ? parseInt(bookingId) : null,
                propertyId: propertyId ? parseInt(propertyId) : null,
                startDate: parsedStartDate ? formatDate(parsedStartDate) : null,
                endDate: parsedEndDate ? formatDate(parsedEndDate) : null
            };

            const result = await Invoice.findAll(filterOptions);

            res.status(200).json({
                success: true,
                status: 'success',
                message: 'Invoices retrieved successfully',
                filters: {
                    search: search.trim(),
                    paymentStatus: paymentStatus,
                    bookingId: bookingId,
                    propertyId: propertyId,
                    startDate: parsedStartDate ? formatDate(parsedStartDate) : null,
                    endDate: parsedEndDate ? formatDate(parsedEndDate) : null
                },
                pagination: result.pagination,
                data: result.invoices
            });

        } catch (error) {
            console.error('Error getting invoices:', error);
            res.status(500).json({
                success: false,
                status: 'error',
                message: 'Internal server error while retrieving invoices',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    /**
     * @description Get a single invoice by ID
     * @data {Object} req - Express request object
     * @data {Object} res - Express response object
     */
    static async getInvoiceById(req, res) {
        try {
            const { id } = req.params;

            // Validate ID parameter
            const invoiceId = parseInt(id, 10);
            if (isNaN(invoiceId) || invoiceId < 1) {
                return res.status(400).json({
                    success: false,
                    status: 'error',
                    message: 'Invalid invoice ID'
                });
            }

            const invoice = await Invoice.findById(invoiceId);

            if (!invoice) {
                return res.status(404).json({
                    success: false,
                    status: 'error',
                    message: 'Invoice not found'
                });
            }

            // Calculate additional details
            const isOverdue = invoice.due_date && new Date(invoice.due_date) < new Date() && 
                             ['Pending', 'Partially_Paid'].includes(invoice.payment_status);
            const daysOverdue = isOverdue ? 
                Math.ceil((new Date() - new Date(invoice.due_date)) / (1000 * 60 * 60 * 24)) : 0;

            res.status(200).json({
                success: true,
                status: 'success',
                message: 'Invoice retrieved successfully',
                data: {
                    ...invoice,
                    isOverdue: isOverdue,
                    daysOverdue: daysOverdue
                }
            });

        } catch (error) {
            console.error('Error getting invoice by ID:', error);
            res.status(500).json({
                success: false,
                status: 'error',
                message: 'Internal server error while retrieving invoice',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    /**
     * @description Get invoice by invoice number
     * @data {Object} req - Express request object
     * @data {Object} res - Express response object
     */
    static async getInvoiceByNumber(req, res) {
        try {
            const { invoiceNumber } = req.params;

            // Validate invoice number parameter
            if (!invoiceNumber || invoiceNumber.trim() === '') {
                return res.status(400).json({
                    success: false,
                    status: 'error',
                    message: 'Invoice number is required'
                });
            }

            const invoice = await Invoice.findByInvoiceNumber(invoiceNumber.trim());

            if (!invoice) {
                return res.status(404).json({
                    success: false,
                    status: 'error',
                    message: 'Invoice not found'
                });
            }

            res.status(200).json({
                success: true,
                status: 'success',
                message: 'Invoice retrieved successfully',
                data: invoice
            });

        } catch (error) {
            console.error('Error getting invoice by number:', error);
            res.status(500).json({
                success: false,
                status: 'error',
                message: 'Internal server error while retrieving invoice',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    /**
     * @description Update an existing invoice
     * @data {Object} req - Express request object
     * @data {Object} res - Express response object
     */
    static async updateInvoice(req, res) {
        try {
            const { id } = req.params;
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
            } = req.body;

            // Validate ID parameter
            const invoiceId = parseInt(id, 10);
            if (isNaN(invoiceId) || invoiceId < 1) {
                return res.status(400).json({
                    success: false,
                    status: 'error',
                    message: 'Invalid invoice ID'
                });
            }

            // Check if invoice exists
            const existingInvoice = await Invoice.findById(invoiceId);
            if (!existingInvoice) {
                return res.status(404).json({
                    success: false,
                    status: 'error',
                    message: 'Invoice not found'
                });
            }

            // Validate dates if provided
            let parsedPaymentDate = null;
            let parsedDueDate = null;

            if (paymentDate) {
                parsedPaymentDate = new Date(paymentDate);
                if (isNaN(parsedPaymentDate.getTime())) {
                    return res.status(400).json({
                        success: false,
                        status: 'error',
                        message: 'Invalid payment date format'
                    });
                }
            }

            if (dueDate) {
                parsedDueDate = new Date(dueDate);
                if (isNaN(parsedDueDate.getTime())) {
                    return res.status(400).json({
                        success: false,
                        status: 'error',
                        message: 'Invalid due date format'
                    });
                }
            }

            // Prepare update data
            const updateData = {};

            if (subtotal !== undefined) updateData.subtotal = parseFloat(subtotal);
            if (taxAmount !== undefined) updateData.taxAmount = parseFloat(taxAmount);
            if (taxRate !== undefined) updateData.taxRate = parseFloat(taxRate);
            if (discountAmount !== undefined) updateData.discountAmount = parseFloat(discountAmount);
            if (totalAmount !== undefined) updateData.totalAmount = parseFloat(totalAmount);
            if (currency !== undefined) updateData.currency = currency.toUpperCase();
            if (paymentStatus !== undefined) updateData.paymentStatus = paymentStatus;
            if (paymentMethod !== undefined) updateData.paymentMethod = paymentMethod ? paymentMethod.trim() : null;
            if (parsedPaymentDate) updateData.paymentDate = parsedPaymentDate;
            if (parsedDueDate !== undefined) updateData.dueDate = parsedDueDate ? formatDate(parsedDueDate) : null;
            if (notes !== undefined) updateData.notes = notes.trim();

            if (Object.keys(updateData).length === 0) {
                return res.status(400).json({
                    success: false,
                    status: 'error',
                    message: 'No valid fields to update'
                });
            }

            // Update the invoice
            const updatedInvoice = await Invoice.update(invoiceId, updateData);

            // Get the full invoice details
            const fullInvoice = await Invoice.findById(updatedInvoice.id);

            res.status(200).json({
                success: true,
                status: 'success',
                message: 'Invoice updated successfully',
                data: {
                    invoice: fullInvoice,
                    changes: Object.keys(updateData)
                }
            });

        } catch (error) {
            console.error('Error updating invoice:', error);
            res.status(500).json({
                success: false,
                status: 'error',
                message: 'Internal server error while updating invoice',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    /**
     * @description Update payment status for an invoice
     * @data {Object} req - Express request object
     * @data {Object} res - Express response object
     */
    static async updatePaymentStatus(req, res) {
        try {
            const { id } = req.params;
            const { paymentStatus, paymentMethod = null, paymentDate = new Date() } = req.body;

            // Validate ID parameter
            const invoiceId = parseInt(id, 10);
            if (isNaN(invoiceId) || invoiceId < 1) {
                return res.status(400).json({
                    success: false,
                    status: 'error',
                    message: 'Invalid invoice ID'
                });
            }

            // Validate payment status
            if (!paymentStatus || !['Pending', 'Paid', 'Partially_Paid', 'Overdue', 'Canceled', 'Refunded'].includes(paymentStatus)) {
                return res.status(400).json({
                    success: false,
                    status: 'error',
                    message: 'Valid payment status is required'
                });
            }

            // Check if invoice exists
            const existingInvoice = await Invoice.findById(invoiceId);
            if (!existingInvoice) {
                return res.status(404).json({
                    success: false,
                    status: 'error',
                    message: 'Invoice not found'
                });
            }

            // Validate payment date
            let parsedPaymentDate = paymentDate;
            if (typeof paymentDate === 'string') {
                parsedPaymentDate = new Date(paymentDate);
                if (isNaN(parsedPaymentDate.getTime())) {
                    return res.status(400).json({
                        success: false,
                        status: 'error',
                        message: 'Invalid payment date format'
                    });
                }
            }

            // Update payment status
            const updatedInvoice = await Invoice.updatePaymentStatus(
                invoiceId, 
                paymentStatus, 
                paymentMethod ? paymentMethod.trim() : null, 
                parsedPaymentDate
            );

            // Get the full invoice details
            const fullInvoice = await Invoice.findById(updatedInvoice.id);

            res.status(200).json({
                success: true,
                status: 'success',
                message: 'Payment status updated successfully',
                data: {
                    invoice: fullInvoice,
                    previousStatus: existingInvoice.payment_status
                }
            });

        } catch (error) {
            console.error('Error updating payment status:', error);
            res.status(500).json({
                success: false,
                status: 'error',
                message: 'Internal server error while updating payment status',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    /**
     * @description Delete an invoice
     * @data {Object} req - Express request object
     * @data {Object} res - Express response object
     */
    static async deleteInvoice(req, res) {
        try {
            const { id } = req.params;

            // Validate ID parameter
            const invoiceId = parseInt(id, 10);
            if (isNaN(invoiceId) || invoiceId < 1) {
                return res.status(400).json({
                    success: false,
                    status: 'error',
                    message: 'Invalid invoice ID'
                });
            }

            // Check if invoice exists
            const existingInvoice = await Invoice.findById(invoiceId);
            if (!existingInvoice) {
                return res.status(404).json({
                    success: false,
                    status: 'error',
                    message: 'Invoice not found'
                });
            }

            // Check if invoice can be deleted (business logic)
            if (existingInvoice.payment_status === 'Paid') {
                return res.status(400).json({
                    success: false,
                    status: 'error',
                    message: 'Cannot delete paid invoices'
                });
            }

            // Delete the invoice
            const deletedInvoice = await Invoice.delete(invoiceId);

            res.status(200).json({
                success: true,
                status: 'success',
                message: 'Invoice deleted successfully',
                data: {
                    invoice: deletedInvoice
                }
            });

        } catch (error) {
            console.error('Error deleting invoice:', error);
            res.status(500).json({
                success: false,
                status: 'error',
                message: 'Internal server error while deleting invoice',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    /**
     * @description Get invoice statistics
     * @data {Object} req - Express request object
     * @data {Object} res - Express response object
     */
    static async getInvoiceStats(req, res) {
        try {
            const { startDate, endDate, propertyId } = req.query;

            // Validate dates if provided
            let parsedStartDate = null;
            let parsedEndDate = null;

            if (startDate) {
                parsedStartDate = new Date(startDate);
                if (isNaN(parsedStartDate.getTime())) {
                    return res.status(400).json({
                        success: false,
                        status: 'error',
                        message: 'Invalid start date format'
                    });
                }
            }

            if (endDate) {
                parsedEndDate = new Date(endDate);
                if (isNaN(parsedEndDate.getTime())) {
                    return res.status(400).json({
                        success: false,
                        status: 'error',
                        message: 'Invalid end date format'
                    });
                }
            }

            // Build filter options
            const filterOptions = {
                startDate: parsedStartDate ? formatDate(parsedStartDate) : null,
                endDate: parsedEndDate ? formatDate(parsedEndDate) : null,
                propertyId: propertyId ? parseInt(propertyId) : null
            };

            const stats = await Invoice.getStats(filterOptions);

            res.status(200).json({
                success: true,
                status: 'success',
                message: 'Invoice statistics retrieved successfully',
                filters: filterOptions,
                data: {
                    stats: {
                        total_invoices: parseInt(stats.total_invoices || 0),
                        pending_invoices: parseInt(stats.pending_invoices || 0),
                        paid_invoices: parseInt(stats.paid_invoices || 0),
                        partially_paid_invoices: parseInt(stats.partially_paid_invoices || 0),
                        overdue_invoices: parseInt(stats.overdue_invoices || 0),
                        canceled_invoices: parseInt(stats.canceled_invoices || 0),
                        refunded_invoices: parseInt(stats.refunded_invoices || 0),
                        total_revenue: parseFloat(stats.total_revenue || 0),
                        paid_revenue: parseFloat(stats.paid_revenue || 0),
                        pending_revenue: parseFloat(stats.pending_revenue || 0),
                        average_invoice_amount: parseFloat(stats.average_invoice_amount || 0),
                        total_tax_collected: parseFloat(stats.total_tax_collected || 0),
                        total_discounts_given: parseFloat(stats.total_discounts_given || 0)
                    }
                }
            });

        } catch (error) {
            console.error('Error getting invoice statistics:', error);
            res.status(500).json({
                success: false,
                status: 'error',
                message: 'Internal server error while retrieving invoice statistics',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    /**
     * @description Calculate invoice totals
     * @data {Object} req - Express request object
     * @data {Object} res - Express response object
     */
    static async calculateInvoiceTotals(req, res) {
        try {
            const { subtotal, taxRate = 0, discountAmount = 0 } = req.body;

            // Validate required fields
            if (!subtotal || isNaN(parseFloat(subtotal)) || parseFloat(subtotal) < 0) {
                return res.status(400).json({
                    success: false,
                    status: 'error',
                    message: 'Valid subtotal amount is required'
                });
            }

            // Validate tax rate
            if (isNaN(parseFloat(taxRate)) || parseFloat(taxRate) < 0 || parseFloat(taxRate) > 100) {
                return res.status(400).json({
                    success: false,
                    status: 'error',
                    message: 'Tax rate must be between 0 and 100'
                });
            }

            // Validate discount amount
            if (isNaN(parseFloat(discountAmount)) || parseFloat(discountAmount) < 0) {
                return res.status(400).json({
                    success: false,
                    status: 'error',
                    message: 'Discount amount cannot be negative'
                });
            }

            // Calculate totals
            const calculations = Invoice.calculateTotals(
                parseFloat(subtotal),
                parseFloat(taxRate),
                parseFloat(discountAmount)
            );

            res.status(200).json({
                success: true,
                status: 'success',
                message: 'Invoice totals calculated successfully',
                data: calculations
            });

        } catch (error) {
            console.error('Error calculating invoice totals:', error);
            res.status(500).json({
                success: false,
                status: 'error',
                message: 'Internal server error while calculating invoice totals',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    /**
     * @description Bulk update payment status for multiple invoices
     * @data {Object} req - Express request object
     * @data {Object} res - Express response object
     */
    static async bulkUpdatePayment(req, res){

    }
}