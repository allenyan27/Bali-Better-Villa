import express from 'express';
import GalleryController from '../controllers/galleryController.mjs';
import { 
    validateGalleryOrder,
    validateBulkDelete,
    validatePropertyId,
    validateBatchLimits
} from '../middleware/validation.mjs';
import {
    uploadGalleryImages,
    validateImageKitConfig
} from '../middleware/imageMiddleware.mjs';
import {
    deleteImageKitBulk,
    deleteImageKitByProperty,
    validateImageKitForDeletion
} from '../middleware/imageKitDeleteMiddleware.mjs';

const router = express.Router();

/**
 * @description Gallery routes with only essential features as requested
 * @data {Object} Express router with required gallery endpoints only
 */

/**
 * @description Get gallery images by property ID
 * @route GET /api/galleries/property/:propertyId
 * @access Public
 * @data {Object} URL parameter: propertyId (integer)
 */
router.get('/property/:propertyId(\\d+)', 
    validatePropertyId,
    GalleryController.getGalleryByPropertyId
);

/**
 * @description Update gallery order for property
 * @route PUT /api/galleries/property/:propertyId/order
 * @access Public
 * @data {Object} URL parameter: propertyId (integer)
 * @data {Object} Request body: { imageOrders: [{ id, displayOrder }, ...] }
 */
router.put('/property/:propertyId(\\d+)/order', 
    validatePropertyId,
    validateGalleryOrder,
    GalleryController.updateGalleryOrder
);

/**
 * @description Bulk delete gallery images by IDs
 * @route DELETE /api/galleries/bulk
 * @access Public
 * @data {Object} Request body: { imageIds: [1, 2, 3, ...] }
 */
router.delete('/', 
    validateBulkDelete,
    validateBatchLimits,
    validateImageKitForDeletion,
    deleteImageKitBulk,
    GalleryController.bulkDeleteGalleryImages
);

/**
 * @description Bulk delete all gallery images for a property
 * @route DELETE /api/galleries/property/:propertyId/bulk
 * @access Public
 * @data {Object} URL parameter: propertyId (integer)
 */
router.delete('/property/:propertyId(\\d+)', 
    validatePropertyId,
    validateImageKitForDeletion,
    deleteImageKitByProperty,
    GalleryController.bulkDeleteByPropertyId
);

/**
 * @description Bulk upload gallery images for a property with file upload
 * @route POST /api/galleries/property/:propertyId/bulk-upload
 * @access Public
 * @data {Object} URL parameter: propertyId (integer)
 * @data {File} Form data: images (required - multiple files allowed)
 */
router.post('/property/:propertyId(\\d+)', 
    validatePropertyId,
    validateImageKitConfig,
    uploadGalleryImages,
    GalleryController.bulkUploadGalleryImages
);

/**
 * @description Handle invalid routes for galleries
 * @route ALL /api/galleries/*
 * @access Public
 * @data {Object} Error response for undefined gallery routes
 */
router.all('*', (req, res) => {
    res.status(404).json({
        status: 'error',
        message: `Route ${req.originalUrl} not found`,
        availableRoutes: {
            'GET /api/galleries/property/:propertyId': 'Get gallery images by property ID',
            'PUT /api/galleries/property/:propertyId/order': 'Update gallery order for property',
            'DELETE /api/galleries/bulk': 'Bulk delete gallery images by IDs',
            'DELETE /api/galleries/property/:propertyId/bulk': 'Bulk delete all gallery images for property',
            'POST /api/galleries/property/:propertyId/bulk-upload': 'Bulk upload gallery images for property'
        }
    });
});

export default router;