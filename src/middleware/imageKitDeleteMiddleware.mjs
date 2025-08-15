import Gallery from '../models/Gallery.mjs';
import imageKitService from '../services/imageKitService.mjs';

/**
 * @description ImageKit deletion middleware for gallery operations
 * @data {Object} Middleware functions for handling ImageKit deletion
 */

/**
 * @description Middleware to delete multiple images from ImageKit before bulk database deletion
 * @data {Object} req - Express request object
 * @data {Object} res - Express response object
 * @data {Function} next - Express next function
 */
export const deleteImageKitBulk = async (req, res, next) => {
    try {
        const { imageIds } = req.body;
        
        if (!Array.isArray(imageIds) || imageIds.length === 0) {
            return next();
        }

        // Get gallery images to extract ImageKit file IDs
        const fileIdsToDelete = [];
        const galleryImages = [];

        for (const id of imageIds) {
            try {
                const galleryImage = await Gallery.findById(parseInt(id));
                if (galleryImage) {
                    galleryImages.push(galleryImage);
                    fileIdsToDelete.push(galleryImage.alt_text);
                }
            } catch (error) {
                console.error(`Error getting gallery image ${id}:`, error);
            }
        }

        // Delete images from ImageKit if any file IDs found
        let imageKitDeleteResults = null;
        if (fileIdsToDelete.length > 0) {
            try {
                imageKitDeleteResults = await imageKitService.deleteMultipleImages(fileIdsToDelete);
            } catch (imageKitError) {
                console.error('ImageKit bulk deletion error:', imageKitError);
                // Continue even if ImageKit deletion fails
            }
        }

        // Store results in request for controller access
        req.imageKitDeletion = {
            attempted: fileIdsToDelete.length,
            fileIds: fileIdsToDelete,
            results: imageKitDeleteResults || { message: 'No ImageKit files to delete or deletion failed' }
        };

        next();
    } catch (error) {
        console.error('Error in ImageKit bulk delete middleware:', error);
        // Continue to controller even if middleware fails
        req.imageKitDeletion = {
            attempted: 0,
            error: error.message
        };
        next();
    }
};

/**
 * @description Middleware to delete all property images from ImageKit before database deletion
 * @data {Object} req - Express request object
 * @data {Object} res - Express response object
 * @data {Function} next - Express next function
 */
export const deleteImageKitByProperty = async (req, res, next) => {
    try {
        const { propertyId } = req.params;
        const propId = parseInt(propertyId, 10);

        // Get all gallery images for the property
        const galleryImages = await Gallery.findByPropertyId(propId);

        if (galleryImages.length === 0) {
            req.imageKitDeletion = {
                attempted: 0,
                message: 'No gallery images found for property'
            };
            return next();
        }

        // Extract ImageKit file IDs from image URLs
        const fileIdsToDelete = [];
        
        for (const image of galleryImages) {
            fileIdsToDelete.push(image.alt_text);
        }

        // Delete images from ImageKit if any file IDs found
        let imageKitDeleteResults = null;
        if (fileIdsToDelete.length > 0) {
            try {
                imageKitDeleteResults = await imageKitService.deleteMultipleImages(fileIdsToDelete);
            } catch (imageKitError) {
                console.error('ImageKit property deletion error:', imageKitError);
                // Continue even if ImageKit deletion fails
            }
        }

        // Store results in request for controller access
        req.imageKitDeletion = {
            attempted: fileIdsToDelete.length,
            fileIds: fileIdsToDelete,
            results: imageKitDeleteResults || { message: 'No ImageKit files to delete or deletion failed' }
        };

        next();
    } catch (error) {
        console.error('Error in ImageKit property delete middleware:', error);
        // Continue to controller even if middleware fails
        req.imageKitDeletion = {
            attempted: 0,
            error: error.message
        };
        next();
    }
};

/**
 * @description Middleware to validate ImageKit configuration before deletion
 * @data {Object} req - Express request object
 * @data {Object} res - Express response object
 * @data {Function} next - Express next function
 */
export const validateImageKitForDeletion = (req, res, next) => {
    try {
        // This will throw an error if configuration is invalid
        imageKitService.validateConfig();
        next();
    } catch (error) {
        console.error('ImageKit configuration error:', error);
        // Continue without ImageKit deletion if config is invalid
        req.imageKitDeletion = {
            attempted: 0,
            error: 'ImageKit configuration is missing or invalid'
        };
        next();
    }
};