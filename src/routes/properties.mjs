import express from 'express';
import PropertyController from '../controllers/propertyController.mjs';
import { 
    validateProperty, 
    validatePropertyUpdate, 
    validatePagination 
} from '../middleware/validation.mjs';
import {
    uploadPropertyImage,
    updatePropertyImage,
    deletePropertyImage,
    validateImageKitConfig
} from '../middleware/imageMiddleware.mjs';
import Property from '../models/Property.mjs';

const router = express.Router();

/**
 * @description Property routes configuration for property management system
 * @data {Object} Express router with all property-related endpoints
 */

/**
 * @description Get all properties with optional filters, pagination, and search
 * @route GET /api/properties
 * @access Public
 * @data {Object} Query parameters: page, limit, search, areaId, minGuest, maxGuest, bedroom, bathroom, amenities, isActive
 */
router.get('/', validatePagination, PropertyController.getAllProperties);

/**
 * @description Get property statistics
 * @route GET /api/properties/stats
 * @access Public
 * @data {Object} Property statistics including distribution by area, amenities, etc.
 */
router.get('/stats', PropertyController.getPropertyStats);

/**
 * @description Get available properties for booking in a date range
 * @route GET /api/properties/available
 * @access Public
 * @data {Object} Query parameters: startDate, endDate, areaId, minGuest, amenities
 */
router.get('/available', PropertyController.getAvailableProperties);

/**
 * @description Create a new property with image upload
 * @route POST /api/properties
 * @access Public
 * @data {Object} Request body: { name, description, metaTitle, metaDescription, maxGuest, areaId, bedroom, bathroom, amenities }
 * @data {File} Form data: image (required)
 */
router.post('/', 
    validateImageKitConfig,
    uploadPropertyImage, 
    validateProperty, 
    PropertyController.createProperty
);

/**
 * @description Create a new property without image upload (using image URL)
 * @route POST /api/properties/url
 * @access Public
 * @data {Object} Request body: { name, description, metaTitle, metaDescription, image, maxGuest, areaId, bedroom, bathroom, amenities }
 */
router.post('/url', 
    validateProperty, 
    PropertyController.createProperty
);

/**
 * @description Get property by ID
 * @route GET /api/properties/:id
 * @access Public
 * @data {Object} URL parameter: id (integer)
 */
router.get('/:id(\\d+)', PropertyController.getPropertyById);

/**
 * @description Get property by slug
 * @route GET /api/properties/slug/:slug
 * @access Public
 * @data {Object} URL parameter: slug (string)
 */
router.get('/slug/:slug', PropertyController.getPropertyBySlug);

/**
 * @description Update a property by ID with optional image upload
 * @route PUT /api/properties/:id
 * @access Public
 * @data {Object} URL parameter: id (integer)
 * @data {Object} Request body: { name, description, metaTitle, metaDescription, maxGuest, areaId, bedroom, bathroom, amenities, isActive }
 * @data {File} Form data: image (optional)
 */
router.put('/:id(\\d+)', 
    validateImageKitConfig,
    updatePropertyImage,
    validatePropertyUpdate, 
    PropertyController.updateProperty
);

/**
 * @description Update property image only
 * @route PUT /api/properties/:id/image
 * @access Public
 * @data {Object} URL parameter: id (integer)
 * @data {File} Form data: image (required)
 */
router.put('/:id(\\d+)/image', 
    validateImageKitConfig,
    updatePropertyImage,
    PropertyController.updateProperty
);

/**
 * @description Update property with image URL (no file upload)
 * @route PUT /api/properties/:id/url
 * @access Public
 * @data {Object} URL parameter: id (integer)
 * @data {Object} Request body: { name, description, metaTitle, metaDescription, image, maxGuest, areaId, bedroom, bathroom, amenities, isActive }
 */
router.put('/:id(\\d+)/url', 
    validatePropertyUpdate, 
    PropertyController.updateProperty
);

/**
 * @description Delete (deactivate) a property by ID
 * @route DELETE /api/properties/:id
 * @access Public
 * @data {Object} URL parameter: id (integer)
 */
router.delete('/:id(\\d+)', PropertyController.deleteProperty);

/**
 * @description Hard delete a property by ID (permanent deletion)
 * @route DELETE /api/properties/:id/hard
 * @access Public
 * @data {Object} URL parameter: id (integer)
 */
router.delete('/:id(\\d+)/hard', PropertyController.hardDeleteProperty);

/**
 * @description Restore a soft-deleted property by ID
 * @route PUT /api/properties/:id/restore
 * @access Public
 * @data {Object} URL parameter: id (integer)
 */
router.put('/:id(\\d+)/restore', PropertyController.restoreProperty);

/**
 * @description Delete property image from ImageKit
 * @route DELETE /api/properties/:id/image
 * @access Public
 * @data {Object} URL parameter: id (integer)
 * @data {Object} Request body: { imageUrl, fileId }
 */
router.delete('/:id(\\d+)/image', 
    validateImageKitConfig,
    deletePropertyImage,
    (req, res) => {
        res.status(200).json({
            status: 'success',
            message: 'Property image deleted successfully',
            data: req.deletedImage
        });
    }
);

/**
 * @description Get properties by area ID
 * @route GET /api/properties/area/:areaId
 * @access Public
 * @data {Object} URL parameter: areaId (integer)
 * @data {Object} Query parameters: page, limit, search, minGuest, maxGuest, bedroom, bathroom, amenities, isActive
 */
router.get('/area/:areaId(\\d+)', 
    validatePagination,
    (req, res, next) => {
        // Add areaId to query for filtering
        req.query.areaId = req.params.areaId;
        next();
    },
    PropertyController.getAllProperties
);

/**
 * @description Get properties by guest capacity
 * @route GET /api/properties/guests/:capacity
 * @access Public
 * @data {Object} URL parameter: capacity (integer)
 * @data {Object} Query parameters: page, limit, search, areaId, bedroom, bathroom, amenities, isActive
 */
router.get('/guests/:capacity(\\d+)', 
    validatePagination,
    (req, res, next) => {
        // Add guest capacity filter
        req.query.minGuest = req.params.capacity;
        next();
    },
    PropertyController.getAllProperties
);

/**
 * @description Get properties by bedroom count
 * @route GET /api/properties/bedrooms/:count
 * @access Public
 * @data {Object} URL parameter: count (integer)
 * @data {Object} Query parameters: page, limit, search, areaId, minGuest, maxGuest, bathroom, amenities, isActive
 */
router.get('/bedrooms/:count(\\d+)', 
    validatePagination,
    (req, res, next) => {
        // Add bedroom filter
        req.query.bedroom = req.params.count;
        next();
    },
    PropertyController.getAllProperties
);

/**
 * @description Search properties by amenities
 * @route GET /api/properties/amenities/:amenityList
 * @access Public
 * @data {Object} URL parameter: amenityList (comma-separated string)
 * @data {Object} Query parameters: page, limit, search, areaId, minGuest, maxGuest, bedroom, bathroom, isActive
 */
router.get('/amenities/:amenityList', 
    validatePagination,
    (req, res, next) => {
        // Parse amenities from URL parameter
        req.query.amenities = req.params.amenityList;
        next();
    },
    PropertyController.getAllProperties
);

/**
 * @description Get similar properties based on property ID
 * @route GET /api/properties/:id/similar
 * @access Public
 * @data {Object} URL parameter: id (integer)
 * @data {Object} Query parameters: limit (default: 5)
 */
router.get('/:id(\\d+)/similar', PropertyController.getSimilarProperties);

/**
 * @description Advanced property search with multiple filters
 * @route POST /api/properties/search
 * @access Public
 * @data {Object} Request body: { filters: { area, priceRange, guests, bedrooms, bathrooms, amenities }, pagination: { page, limit }, sort: { field, order } }
 */
router.post('/search', PropertyController.advancedMultiSearch);

/**
 * @description Get property availability for specific dates
 * @route POST /api/properties/:id/availability
 * @access Public
 * @data {Object} URL parameter: id (integer)
 * @data {Object} Request body: { startDate, endDate }
 */
router.post('/:id(\\d+)/availability', async (req, res) => {
    try {
        const { id } = req.params;
        const { startDate, endDate } = req.body;

        // Validate ID parameter
        const propertyId = parseInt(id, 10);
        if (isNaN(propertyId) || propertyId < 1) {
            return res.status(400).json({
                status: 'error',
                message: 'Invalid property ID'
            });
        }

        // Validate dates
        if (!startDate || !endDate) {
            return res.status(400).json({
                status: 'error',
                message: 'Start date and end date are required'
            });
        }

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

        // Check if property exists
        const property = await Property.findById(propertyId);
        if (!property) {
            return res.status(404).json({
                status: 'error',
                message: 'Property not found'
            });
        }

        if (!property.is_active) {
            return res.status(400).json({
                status: 'error',
                message: 'Property is not active'
            });
        }

        // Check availability
        const availableProperties = await Property.getAvailableProperties(start, end, {});
        const isAvailable = availableProperties.some(prop => prop.id === propertyId);

        const nights = Math.ceil((end - start) / (1000 * 60 * 60 * 24));

        res.status(200).json({
            status: 'success',
            message: 'Property availability checked successfully',
            data: {
                propertyId: propertyId,
                propertyName: property.name,
                available: isAvailable,
                period: {
                    startDate: startDate,
                    endDate: endDate,
                    nights: nights
                },
                property: {
                    id: property.id,
                    name: property.name,
                    maxGuest: property.max_guest,
                    bedroom: property.bedroom,
                    bathroom: property.bathroom,
                    area: property.area_name
                }
            }
        });

    } catch (error) {
        console.error('Error checking property availability:', error);
        res.status(500).json({
            status: 'error',
            message: 'Internal server error while checking availability',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

/**
 * @description Handle invalid routes for properties
 * @route ALL /api/properties/*
 * @access Public
 * @data {Object} Error response for undefined property routes
 */
router.all('*', (req, res) => {
    res.status(404).json({
        status: 'error',
        message: `Route ${req.originalUrl} not found`,
        availableRoutes: {
            'GET /api/properties': 'Get all properties with filters and pagination',
            'GET /api/properties/stats': 'Get property statistics',
            'GET /api/properties/available': 'Get available properties for date range',
            'POST /api/properties': 'Create property with image upload',
            'POST /api/properties/url': 'Create property with image URL',
            'GET /api/properties/:id': 'Get property by ID',
            'GET /api/properties/slug/:slug': 'Get property by slug',
            'PUT /api/properties/:id': 'Update property with optional image upload',
            'PUT /api/properties/:id/image': 'Update property image only',
            'PUT /api/properties/:id/url': 'Update property with image URL',
            'DELETE /api/properties/:id': 'Soft delete property',
            'DELETE /api/properties/:id/hard': 'Hard delete property',
            'PUT /api/properties/:id/restore': 'Restore soft-deleted property',
            'DELETE /api/properties/:id/image': 'Delete property image',
            'GET /api/properties/area/:areaId': 'Get properties by area',
            'GET /api/properties/guests/:capacity': 'Get properties by guest capacity',
            'GET /api/properties/bedrooms/:count': 'Get properties by bedroom count',
            'GET /api/properties/amenities/:amenityList': 'Search properties by amenities',
            'GET /api/properties/:id/similar': 'Get similar properties',
            'POST /api/properties/search': 'Advanced property search',
            'POST /api/properties/:id/availability': 'Check property availability'
        }
    });
});

export default router;