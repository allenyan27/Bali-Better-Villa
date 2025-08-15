import Joi from 'joi';
import { areaSchema, areaUpdateSchema, bulkAreasSchema } from '../validations/area.validator.mjs';
import { propertySchema } from '../validations/property.validator.mjs';
import { bookingSchema } from '../validations/booking.validator.mjs';
import { 
    galleryImageSchema, 
    galleryOrderSchema, 
    bulkDeleteSchema,
    galleryUpdateSchema 
} from '../validations/gallery.validator.mjs';

/**
 * @description Validation middleware for property management system
 * @data {Object} Validation functions using Joi schema validation
 */

/**
 * @description Generic validation middleware factory
 * @data {Function} Returns middleware function for validating request body
 */
const validateRequest = (schema, property = 'body') => {
    return (req, res, next) => {
        const { error, value } = schema.validate(req[property], {
            abortEarly: false,
            stripUnknown: true
        });

        if (error) {
            const errors = error.details.map(detail => ({
                field: detail.path.join('.'),
                message: detail.message
            }));

            return res.status(400).json({
                status: 'error',
                message: 'Validation failed',
                errors
            });
        }

        req[property] = value;
        next();
    };
};

/**
 * @description Validate area creation request
 * @data {Function} Express middleware for area validation
 */
export const validateArea = validateRequest(areaSchema);

/**
 * @description Validate area update request
 * @data {Function} Express middleware for area update validation
 */
export const validateAreaUpdate = validateRequest(areaUpdateSchema);

/**
 * @description Validate bulk area creation request
 * @data {Function} Express middleware for bulk area validation
 */
export const validateBulkAreas = validateRequest(bulkAreasSchema);

/**
 * @description Validate property creation request
 * @data {Function} Express middleware for property validation
 */
export const validateProperty = validateRequest(propertySchema);

/**
 * @description Validate property update request
 * @data {Function} Express middleware for property update validation
 */
export const validatePropertyUpdate = validateRequest(propertySchema);

/**
 * @description Validate booking creation request
 * @data {Function} Express middleware for booking validation
 */
export const validateBooking = validateRequest(bookingSchema);

/**
 * @description Validate booking update request
 * @data {Function} Express middleware for booking update validation
 */
export const validateBookingUpdate = validateRequest(bookingSchema);

/**
 * @description Validate query parameters for pagination
 * @data {Function} Express middleware for pagination validation
 */
export const validatePagination = (req, res, next) => {
    const paginationSchema = Joi.object({
        page: Joi.number().integer().min(1).default(1),
        limit: Joi.number().integer().min(1).max(100).default(10),
        search: Joi.string().trim().max(255).allow('').default(''),
        sort: Joi.string().valid('name', 'created_at', 'updated_at').default('created_at'),
        order: Joi.string().valid('asc', 'desc').default('desc')
    });

    const { error, value } = paginationSchema.validate(req.query, {
        abortEarly: false,
        stripUnknown: true
    });

    if (error) {
        const errors = error.details.map(detail => ({
            field: detail.path.join('.'),
            message: detail.message
        }));

        return res.status(400).json({
            status: 'error',
            message: 'Query parameter validation failed',
            errors
        });
    }

    req.query = value;
    next();
};

/**
 * @description Validate gallery image creation request
 * @data {Function} Express middleware for gallery image validation
 */
export const validateGalleryImage = validateRequest(galleryImageSchema);

/**
 * @description Validate gallery image update request
 * @data {Function} Express middleware for gallery image update validation
 */
export const validateGalleryUpdate = validateRequest(galleryUpdateSchema);

/**
 * @description Validate gallery order update request
 * @data {Function} Express middleware for gallery order validation
 */
export const validateGalleryOrder = validateRequest(galleryOrderSchema);

/**
 * @description Validate bulk delete request
 * @data {Function} Express middleware for bulk delete validation
 */
export const validateBulkDelete = validateRequest(bulkDeleteSchema);

/**
 * @description Validate property ID parameter
 * @data {Function} Express middleware for property ID validation
 */
export const validatePropertyId = (req, res, next) => {
    const { propertyId } = req.params;
    
    const propId = parseInt(propertyId, 10);
    if (isNaN(propId) || propId < 1) {
        return res.status(400).json({
            status: 'error',
            message: 'Invalid property ID'
        });
    }
    
    req.params.propertyId = propId;
    next();
};

/**
 * @description Validate gallery ID parameter
 * @data {Function} Express middleware for gallery ID validation
 */
export const validateGalleryId = (req, res, next) => {
    const { id } = req.params;
    
    const galleryId = parseInt(id, 10);
    if (isNaN(galleryId) || galleryId < 1) {
        return res.status(400).json({
            status: 'error',
            message: 'Invalid gallery ID'
        });
    }
    
    req.params.id = galleryId;
    next();
};

/**
 * @description Validate batch operation limits
 * @data {Function} Express middleware for batch operation validation
 */
export const validateBatchLimits = (req, res, next) => {
    const { imageOrders = [], imageIds = [] } = req.body;
    
    // Check reorder limits
    if (imageOrders.length > 100) {
        return res.status(400).json({
            status: 'error',
            message: 'Cannot reorder more than 100 images at once'
        });
    }
    
    // Check bulk delete limits
    if (imageIds.length > 50) {
        return res.status(400).json({
            status: 'error',
            message: 'Cannot delete more than 50 images at once'
        });
    }
    
    next();
};