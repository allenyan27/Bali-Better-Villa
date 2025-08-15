import Joi from "joi";

/**
 * @description Joi schema for booking creation
 * @data {Object} Joi validation schema for creating bookings
 */
export const bookingSchema = Joi.object({
    propertyId: Joi.number()
        .integer()
        .min(1)
        .required()
        .messages({
            'number.base': 'Property ID must be a number',
            'number.integer': 'Property ID must be an integer',
            'number.min': 'Property ID must be a positive number',
            'any.required': 'Property ID is required'
        }),
    startDate: Joi.date()
        .min('now')
        .required()
        .messages({
            'date.base': 'Start date must be a valid date',
            'date.min': 'Start date cannot be in the past',
            'any.required': 'Start date is required'
        }),
    endDate: Joi.date()
        .greater(Joi.ref('startDate'))
        .required()
        .messages({
            'date.base': 'End date must be a valid date',
            'date.greater': 'End date must be after start date',
            'any.required': 'End date is required'
        }),
    firstName: Joi.string()
        .trim()
        .min(2)
        .max(100)
        .required()
        .messages({
            'string.base': 'First name must be a string',
            'string.empty': 'First name is required',
            'string.min': 'First name must be at least 2 characters long',
            'string.max': 'First name must not exceed 100 characters',
            'any.required': 'First name is required'
        }),
    lastName: Joi.string()
        .trim()
        .min(2)
        .max(100)
        .required()
        .messages({
            'string.base': 'Last name must be a string',
            'string.empty': 'Last name is required',
            'string.min': 'Last name must be at least 2 characters long',
            'string.max': 'Last name must not exceed 100 characters',
            'any.required': 'Last name is required'
        }),
    email: Joi.string()
        .email()
        .max(255)
        .optional()
        .messages({
            'string.base': 'Email must be a string',
            'string.email': 'Email must be a valid email address',
            'string.max': 'Email must not exceed 255 characters'
        }),
    phone: Joi.string()
        .trim()
        .min(8)
        .max(20)
        .optional()
        .messages({
            'string.base': 'Phone must be a string',
            'string.min': 'Phone must be at least 8 characters long',
            'string.max': 'Phone must not exceed 20 characters'
        }),
    adults: Joi.number()
        .integer()
        .min(1)
        .max(50)
        .required()
        .messages({
            'number.base': 'Adults count must be a number',
            'number.integer': 'Adults count must be an integer',
            'number.min': 'At least 1 adult is required',
            'number.max': 'Adults count must not exceed 50',
            'any.required': 'Adults count is required'
        }),
    children: Joi.number()
        .integer()
        .min(0)
        .max(50)
        .default(0)
        .messages({
            'number.base': 'Children count must be a number',
            'number.integer': 'Children count must be an integer',
            'number.min': 'Children count cannot be negative',
            'number.max': 'Children count must not exceed 50'
        }),
    message: Joi.string()
        .trim()
        .max(1000)
        .allow('', null)
        .default('')
        .messages({
            'string.base': 'Message must be a string',
            'string.max': 'Message must not exceed 1000 characters'
        }),
    totalAmount: Joi.number()
        .precision(2)
        .min(0)
        .default(0)
        .messages({
            'number.base': 'Total amount must be a number',
            'number.precision': 'Total amount can have at most 2 decimal places',
            'number.min': 'Total amount cannot be negative'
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
    specialRequests: Joi.string()
        .trim()
        .max(2000)
        .allow('', null)
        .default('')
        .messages({
            'string.base': 'Special requests must be a string',
            'string.max': 'Special requests must not exceed 2000 characters'
        })
});

/**
 * @description Joi schema for booking update
 * @data {Object} Joi validation schema for updating bookings
 */
export const bookingUpdateSchema = Joi.object({
    startDate: Joi.date()
        .min('now')
        .optional()
        .messages({
            'date.base': 'Start date must be a valid date',
            'date.min': 'Start date cannot be in the past'
        }),
    endDate: Joi.date()
        .when('startDate', {
            is: Joi.exist(),
            then: Joi.date().greater(Joi.ref('startDate')).required(),
            otherwise: Joi.date().optional()
        })
        .messages({
            'date.base': 'End date must be a valid date',
            'date.greater': 'End date must be after start date'
        }),
    firstName: Joi.string()
        .trim()
        .min(2)
        .max(100)
        .optional()
        .messages({
            'string.base': 'First name must be a string',
            'string.min': 'First name must be at least 2 characters long',
            'string.max': 'First name must not exceed 100 characters'
        }),
    lastName: Joi.string()
        .trim()
        .min(2)
        .max(100)
        .optional()
        .messages({
            'string.base': 'Last name must be a string',
            'string.min': 'Last name must be at least 2 characters long',
            'string.max': 'Last name must not exceed 100 characters'
        }),
    email: Joi.string()
        .email()
        .max(255)
        .optional()
        .messages({
            'string.base': 'Email must be a string',
            'string.email': 'Email must be a valid email address',
            'string.max': 'Email must not exceed 255 characters'
        }),
    phone: Joi.string()
        .trim()
        .min(8)
        .max(20)
        .optional()
        .messages({
            'string.base': 'Phone must be a string',
            'string.min': 'Phone must be at least 8 characters long',
            'string.max': 'Phone must not exceed 20 characters'
        }),
    adults: Joi.number()
        .integer()
        .min(1)
        .max(50)
        .optional()
        .messages({
            'number.base': 'Adults count must be a number',
            'number.integer': 'Adults count must be an integer',
            'number.min': 'At least 1 adult is required',
            'number.max': 'Adults count must not exceed 50'
        }),
    children: Joi.number()
        .integer()
        .min(0)
        .max(50)
        .optional()
        .messages({
            'number.base': 'Children count must be a number',
            'number.integer': 'Children count must be an integer',
            'number.min': 'Children count cannot be negative',
            'number.max': 'Children count must not exceed 50'
        }),
    message: Joi.string()
        .trim()
        .max(1000)
        .allow('', null)
        .optional()
        .messages({
            'string.base': 'Message must be a string',
            'string.max': 'Message must not exceed 1000 characters'
        }),
    status: Joi.string()
        .valid('Pending', 'Confirmed', 'Approved', 'Canceled', 'Completed')
        .optional()
        .messages({
            'string.base': 'Status must be a string',
            'any.only': 'Status must be one of: Pending, Confirmed, Approved, Canceled, Completed'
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
    specialRequests: Joi.string()
        .trim()
        .max(2000)
        .allow('', null)
        .optional()
        .messages({
            'string.base': 'Special requests must be a string',
            'string.max': 'Special requests must not exceed 2000 characters'
        })
});