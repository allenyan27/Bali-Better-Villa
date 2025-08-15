import Joi from "joi";

/**
 * @description Joi schema for invoice creation
 * @data {Object} Joi validation schema for creating invoices
 */
export const invoiceSchema = Joi.object({
    bookingId: Joi.number()
        .integer()
        .min(1)
        .required()
        .messages({
            'number.base': 'Booking ID must be a number',
            'number.integer': 'Booking ID must be an integer',
            'number.min': 'Booking ID must be a positive number',
            'any.required': 'Booking ID is required'
        }),
    subtotal: Joi.number()
        .precision(2)
        .min(0)
        .required()
        .messages({
            'number.base': 'Subtotal must be a number',
            'number.precision': 'Subtotal can have at most 2 decimal places',
            'number.min': 'Subtotal cannot be negative',
            'any.required': 'Subtotal is required'
        }),
    taxAmount: Joi.number()
        .precision(2)
        .min(0)
        .default(0)
        .messages({
            'number.base': 'Tax amount must be a number',
            'number.precision': 'Tax amount can have at most 2 decimal places',
            'number.min': 'Tax amount cannot be negative'
        }),
    taxRate: Joi.number()
        .precision(2)
        .min(0)
        .max(100)
        .default(0)
        .messages({
            'number.base': 'Tax rate must be a number',
            'number.precision': 'Tax rate can have at most 2 decimal places',
            'number.min': 'Tax rate cannot be negative',
            'number.max': 'Tax rate cannot exceed 100%'
        }),
    discountAmount: Joi.number()
        .precision(2)
        .min(0)
        .default(0)
        .messages({
            'number.base': 'Discount amount must be a number',
            'number.precision': 'Discount amount can have at most 2 decimal places',
            'number.min': 'Discount amount cannot be negative'
        }),
    totalAmount: Joi.number()
        .precision(2)
        .min(0)
        .required()
        .messages({
            'number.base': 'Total amount must be a number',
            'number.precision': 'Total amount can have at most 2 decimal places',
            'number.min': 'Total amount cannot be negative',
            'any.required': 'Total amount is required'
        }),
    currency: Joi.string()
        .length(3)
        .uppercase()
        .default('USD')
        .messages({
            'string.base': 'Currency must be a string',
            'string.length': 'Currency must be exactly 3 characters',
            'string.uppercase': 'Currency must be uppercase'
        }),
    paymentMethod: Joi.string()
        .trim()
        .max(50)
        .allow('', null)
        .optional()
        .messages({
            'string.base': 'Payment method must be a string',
            'string.max': 'Payment method must not exceed 50 characters'
        }),
    dueDate: Joi.date()
        .min('now')
        .optional()
        .messages({
            'date.base': 'Due date must be a valid date',
            'date.min': 'Due date cannot be in the past'
        }),
    notes: Joi.string()
        .trim()
        .max(2000)
        .allow('', null)
        .optional()
        .messages({
            'string.base': 'Notes must be a string',
            'string.max': 'Notes must not exceed 2000 characters'
        })
});

/**
 * @description Joi schema for payment status update
 * @data {Object} Joi validation schema for updating payment status
 */
export const paymentStatusUpdateSchema = Joi.object({
    paymentStatus: Joi.string()
        .valid('Pending', 'Paid', 'Partially_Paid', 'Overdue', 'Canceled', 'Refunded')
        .required()
        .messages({
            'string.base': 'Payment status must be a string',
            'any.only': 'Payment status must be one of: Pending, Paid, Partially_Paid, Overdue, Canceled, Refunded',
            'any.required': 'Payment status is required'
        }),
    paymentMethod: Joi.string()
        .trim()
        .max(50)
        .allow('', null)
        .optional()
        .messages({
            'string.base': 'Payment method must be a string',
            'string.max': 'Payment method must not exceed 50 characters'
        }),
    paymentDate: Joi.date()
        .default(new Date())
        .messages({
            'date.base': 'Payment date must be a valid date'
        })
});

/**
 * @description Joi schema for bulk payment status update
 * @data {Object} Joi validation schema for bulk updating payment status
 */
export const bulkPaymentStatusUpdateSchema = Joi.object({
    invoiceIds: Joi.array()
        .items(
            Joi.number()
                .integer()
                .min(1)
                .required()
                .messages({
                    'number.base': 'Invoice ID must be a number',
                    'number.integer': 'Invoice ID must be an integer',
                    'number.min': 'Invoice ID must be a positive number',
                    'any.required': 'Invoice ID is required'
                })
        )
        .min(1)
        .max(50)
        .required()
        .messages({
            'array.base': 'Invoice IDs must be an array',
            'array.min': 'At least one invoice ID is required',
            'array.max': 'Cannot update more than 50 invoices at once',
            'any.required': 'Invoice IDs array is required'
        }),
    paymentStatus: Joi.string()
        .valid('Pending', 'Paid', 'Partially_Paid', 'Overdue', 'Canceled', 'Refunded')
        .required()
        .messages({
            'string.base': 'Payment status must be a string',
            'any.only': 'Payment status must be one of: Pending, Paid, Partially_Paid, Overdue, Canceled, Refunded',
            'any.required': 'Payment status is required'
        }),
    paymentMethod: Joi.string()
        .trim()
        .max(50)
        .allow('', null)
        .optional()
        .messages({
            'string.base': 'Payment method must be a string',
            'string.max': 'Payment method must not exceed 50 characters'
        })
});

/**
 * @description Joi schema for invoice calculation
 * @data {Object} Joi validation schema for calculating invoice totals
 */
export const invoiceCalculationSchema = Joi.object({
    subtotal: Joi.number()
        .precision(2)
        .min(0)
        .required()
        .messages({
            'number.base': 'Subtotal must be a number',
            'number.precision': 'Subtotal can have at most 2 decimal places',
            'number.min': 'Subtotal cannot be negative',
            'any.required': 'Subtotal is required'
        }),
    taxRate: Joi.number()
        .precision(2)
        .min(0)
        .max(100)
        .default(0)
        .messages({
            'number.base': 'Tax rate must be a number',
            'number.precision': 'Tax rate can have at most 2 decimal places',
            'number.min': 'Tax rate cannot be negative',
            'number.max': 'Tax rate cannot exceed 100%'
        }),
    discountAmount: Joi.number()
        .precision(2)
        .min(0)
        .default(0)
        .messages({
            'number.base': 'Discount amount must be a number',
            'number.precision': 'Discount amount can have at most 2 decimal places',
            'number.min': 'Discount amount cannot be negative'
        })
});

/**
 * @description Joi schema for invoice update
 * @data {Object} Joi validation schema for updating invoices
 */
export const invoiceUpdateSchema = Joi.object({
    subtotal: Joi.number()
        .precision(2)
        .min(0)
        .optional()
        .messages({
            'number.base': 'Subtotal must be a number',
            'number.precision': 'Subtotal can have at most 2 decimal places',
            'number.min': 'Subtotal cannot be negative'
        }),
    taxAmount: Joi.number()
        .precision(2)
        .min(0)
        .optional()
        .messages({
            'number.base': 'Tax amount must be a number',
            'number.precision': 'Tax amount can have at most 2 decimal places',
            'number.min': 'Tax amount cannot be negative'
        }),
    taxRate: Joi.number()
        .precision(2)
        .min(0)
        .max(100)
        .optional()
        .messages({
            'number.base': 'Tax rate must be a number',
            'number.precision': 'Tax rate can have at most 2 decimal places',
            'number.min': 'Tax rate cannot be negative',
            'number.max': 'Tax rate cannot exceed 100%'
        }),
    discountAmount: Joi.number()
        .precision(2)
        .min(0)
        .optional()
        .messages({
            'number.base': 'Discount amount must be a number',
            'number.precision': 'Discount amount can have at most 2 decimal places',
            'number.min': 'Discount amount cannot be negative'
        }),
    totalAmount: Joi.number()
        .precision(2)
        .min(0)
        .optional()
        .messages({
            'number.base': 'Total amount must be a number',
            'number.precision': 'Total amount can have at most 2 decimal places',
            'number.min': 'Total amount cannot be negative'
        }),
    currency: Joi.string()
        .length(3)
        .uppercase()
        .optional()
        .messages({
            'string.base': 'Currency must be a string',
            'string.length': 'Currency must be exactly 3 characters',
            'string.uppercase': 'Currency must be uppercase'
        }),
    paymentStatus: Joi.string()
        .valid('Pending', 'Paid', 'Partially_Paid', 'Overdue', 'Canceled', 'Refunded')
        .optional()
        .messages({
            'string.base': 'Payment status must be a string',
            'any.only': 'Payment status must be one of: Pending, Paid, Partially_Paid, Overdue, Canceled, Refunded'
        }),
    paymentMethod: Joi.string()
        .trim()
        .max(50)
        .allow('', null)
        .optional()
        .messages({
            'string.base': 'Payment method must be a string',
            'string.max': 'Payment method must not exceed 50 characters'
        }),
    paymentDate: Joi.date()
        .optional()
        .messages({
            'date.base': 'Payment date must be a valid date'
        }),
    dueDate: Joi.date()
        .optional()
        .messages({
            'date.base': 'Due date must be a valid date'
        }),
    notes: Joi.string()
        .trim()
        .max(2000)
        .allow('', null)
        .default('')
        .messages({
            'string.base': 'Notes must be a string',
            'string.max': 'Notes must not exceed 2000 characters'
        }),
    invoiceDate: Joi.date()
        .default(new Date())
        .messages({
            'date.base': 'Invoice date must be a valid date'
        })
});