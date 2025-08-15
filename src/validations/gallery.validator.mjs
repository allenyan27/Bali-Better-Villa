import Joi from 'joi';

/**
 * @description Gallery validation schemas using Joi
 * @data {Object} Joi validation schemas for all gallery operations
 */

/**
 * @description Joi schema for gallery image creation (URL method)
 * @data {Object} Joi validation schema for adding gallery images with URL
 */
export const galleryImageSchema = Joi.object({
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
    image: Joi.string()
        .uri()
        .when('$uploadedImages', {
            is: Joi.exist(),
            then: Joi.optional(),
            otherwise: Joi.required()
        })
        .messages({
            'string.base': 'Image must be a string',
            'string.uri': 'Image must be a valid URL',
            'any.required': 'Image URL is required when no file is uploaded'
        }),
    altText: Joi.string()
        .trim()
        .max(255)
        .allow('', null)
        .default('')
        .messages({
            'string.base': 'Alt text must be a string',
            'string.max': 'Alt text must not exceed 255 characters'
        })
});

/**
 * @description Joi schema for gallery image creation with file upload
 * @data {Object} Joi validation schema for adding gallery images with file upload
 */
export const galleryImageUploadSchema = Joi.object({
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
    altText: Joi.string()
        .trim()
        .max(255)
        .allow('', null)
        .default('')
        .messages({
            'string.base': 'Alt text must be a string',
            'string.max': 'Alt text must not exceed 255 characters'
        })
});

/**
 * @description Joi schema for gallery order update
 * @data {Object} Joi validation schema for updating gallery order
 */
export const galleryOrderSchema = Joi.object({
    imageOrders: Joi.array()
        .items(
            Joi.object({
                id: Joi.number()
                    .integer()
                    .min(1)
                    .required()
                    .messages({
                        'number.base': 'Gallery ID must be a number',
                        'number.integer': 'Gallery ID must be an integer',
                        'number.min': 'Gallery ID must be a positive number',
                        'any.required': 'Gallery ID is required'
                    }),
                displayOrder: Joi.number()
                    .integer()
                    .min(1)
                    .required()
                    .messages({
                        'number.base': 'Display order must be a number',
                        'number.integer': 'Display order must be an integer',
                        'number.min': 'Display order must be a positive number',
                        'any.required': 'Display order is required'
                    })
            })
        )
        .min(1)
        .max(100)
        .required()
        .messages({
            'array.base': 'Image orders must be an array',
            'array.min': 'At least one image order is required',
            'array.max': 'Cannot reorder more than 100 images at once',
            'any.required': 'Image orders array is required'
        })
});

/**
 * @description Joi schema for bulk delete validation
 * @data {Object} Joi validation schema for bulk deleting gallery images
 */
export const bulkDeleteSchema = Joi.object({
    imageIds: Joi.array()
        .items(
            Joi.number()
                .integer()
                .min(1)
                .required()
                .messages({
                    'number.base': 'Gallery ID must be a number',
                    'number.integer': 'Gallery ID must be an integer',
                    'number.min': 'Gallery ID must be a positive number',
                    'any.required': 'Gallery ID is required'
                })
        )
        .min(1)
        .max(50)
        .required()
        .messages({
            'array.base': 'Image IDs must be an array',
            'array.min': 'At least one image ID is required',
            'array.max': 'Cannot delete more than 50 images at once',
            'any.required': 'Image IDs array is required'
        })
});

/**
 * @description Joi schema for gallery image update
 * @data {Object} Joi validation schema for updating gallery images
 */
export const galleryUpdateSchema = Joi.object({
    image: Joi.string()
        .uri()
        .optional()
        .messages({
            'string.base': 'Image must be a string',
            'string.uri': 'Image must be a valid URL'
        }),
    displayOrder: Joi.number()
        .integer()
        .min(0)
        .max(999)
        .optional()
        .messages({
            'number.base': 'Display order must be a number',
            'number.integer': 'Display order must be an integer',
            'number.min': 'Display order cannot be negative',
            'number.max': 'Display order must not exceed 999'
        }),
    altText: Joi.string()
        .trim()
        .max(255)
        .allow('', null)
        .optional()
        .messages({
            'string.base': 'Alt text must be a string',
            'string.max': 'Alt text must not exceed 255 characters'
        })
});