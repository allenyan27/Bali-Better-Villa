import multer from 'multer';
import imageKitService from '../services/imageKitService.mjs';

/**
 * @description Image processing middleware using ImageKit service
 * @data {Object} Middleware functions for upload, update, and delete operations
 */

/**
 * @description Configure multer for handling multipart/form-data
 * @data {Object} Multer configuration for memory storage
 */
const storage = multer.memoryStorage();

/**
 * @description File filter for image uploads
 * @data {Function} Multer file filter function
 */
const fileFilter = (req, file, cb) => {
    // Allowed image MIME types
    const allowedMimeTypes = [
        'image/jpeg',
        'image/jpg', 
        'image/png',
        'image/webp',
        'image/gif',
        'image/bmp',
        'image/tiff'
    ];

    // Check if file type is allowed
    if (allowedMimeTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error(`Invalid file type. Only ${allowedMimeTypes.join(', ')} are allowed.`), false);
    }
};

/**
 * @description Multer configuration
 * @data {Object} Multer instance with storage and file filter
 */
const upload = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: {
        fileSize: 10 * 1024 * 1024, // 10MB limit
        files: 10 // Maximum 10 files
    }
});

/**
 * @description Middleware for uploading single property feature image
 * @data {Object} req - Express request object
 * @data {Object} res - Express response object  
 * @data {Function} next - Express next function
 */
const uploadPropertyImage = async (req, res, next) => {
    try {
        // Use multer to handle single file upload
        upload.single('image')(req, res, async (err) => {
            if (err) {
                return handleMulterError(err, res);
            }

            // Check if file was uploaded
            if (!req.file) {
                return res.status(400).json({
                    status: 'error',
                    message: 'No image file provided'
                });
            }

            try {
                // Upload to ImageKit using service
                const uploadOptions = {
                    originalName: req.file.originalname,
                    tags: ['property', 'feature-image'],
                    transformation: {
                        pre: 'l-text,i-Watermark,fs-30,l-end', // Optional watermark
                        post: [
                            {
                                type: 'transformation',
                                value: 'w-1920,h-1080,c-maintain_ratio,q-85'
                            }
                        ]
                    },
                };

                const uploadResult = await imageKitService.uploadImage(req.file.buffer, uploadOptions);

                if (!uploadResult.success) {
                    return res.status(500).json({
                        status: 'error',
                        message: 'Failed to upload image',
                        error: uploadResult.error
                    });
                }

                // Add image URL to request body for further processing
                req.body.image = uploadResult.data.url;
                req.uploadedImage = uploadResult.data;

                next();
            } catch (error) {
                console.error('Property image upload error:', error);
                return res.status(500).json({
                    status: 'error',
                    message: 'Internal server error during image upload',
                    error: process.env.NODE_ENV === 'development' ? error.message : undefined
                });
            }
        });
    } catch (error) {
        console.error('Upload middleware error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Internal server error during image upload',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};

/**
 * @description Middleware for uploading multiple gallery images
 * @data {Object} req - Express request object
 * @data {Object} res - Express response object
 * @data {Function} next - Express next function
 */
const uploadGalleryImages = async (req, res, next) => {
    try {
        // Use multer to handle multiple file uploads
        upload.array('images', 10)(req, res, async (err) => {
            if (err) {
                return handleMulterError(err, res);
            }

            // Check if files were uploaded
            if (!req.files || req.files.length === 0) {
                return res.status(400).json({
                    status: 'error',
                    message: 'No image files provided'
                });
            }

            try {
                // Upload to ImageKit using service
                const uploadOptions = {
                    tags: ['gallery', 'property-gallery'],
                    transformation: {
                        post: [
                            {
                                type: 'transformation',
                                value: 'w-1920,h-1080,c-maintain_ratio,q-80'
                            }
                        ]
                    },
                };

                const uploadResult = await imageKitService.uploadMultipleImages(req.files, uploadOptions);

                if (!uploadResult.success) {
                    return res.status(500).json({
                        status: 'error',
                        message: 'Failed to upload any images',
                        data: uploadResult.data
                    });
                }

                // Add successful uploads to request
                req.uploadedImages = uploadResult.data.uploaded;
                req.uploadErrors = uploadResult.data.failed;

                // If there were some failures, include them in response
                if (uploadResult.data.failed.length > 0) {
                    req.partialUploadFailures = uploadResult.data.failed;
                }

                next();
            } catch (error) {
                console.error('Gallery images upload error:', error);
                return res.status(500).json({
                    status: 'error',
                    message: 'Internal server error during gallery upload',
                    error: process.env.NODE_ENV === 'development' ? error.message : undefined
                });
            }
        });
    } catch (error) {
        console.error('Gallery upload middleware error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Internal server error during gallery upload',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};

/**
 * @description Middleware for updating property image (handles both file upload and URL)
 * @data {Object} req - Express request object
 * @data {Object} res - Express response object
 * @data {Function} next - Express next function
 */
const updatePropertyImage = async (req, res, next) => {
    try {
        // Check if there's a file upload or image URL
        upload.single('image')(req, res, async (err) => {
            if (err) {
                return handleMulterError(err, res);
            }

            // If no file was uploaded, check if image URL was provided in body
            if (!req.file) {
                // If image URL is provided in body, validate it
                if (req.body.image) {
                    if (typeof req.body.image !== 'string' || !imageKitService.isValidImageUrl(req.body.image)) {
                        return res.status(400).json({
                            status: 'error',
                            message: 'Invalid image URL provided'
                        });
                    }
                }
                return next();
            }

            try {
                // If file was uploaded, process it
                const uploadOptions = {
                    originalName: req.file.originalname,
                    tags: ['property', 'feature-image', 'updated'],
                    transformation: {
                        post: [
                            {
                                type: 'transformation',
                                value: 'w-1920,h-1080,c-maintain_ratio,q-85'
                            }
                        ]
                    },
                };

                const uploadResult = await imageKitService.uploadImage(req.file.buffer, uploadOptions);

                if (!uploadResult.success) {
                    return res.status(500).json({
                        status: 'error',
                        message: 'Failed to upload image',
                        error: uploadResult.error
                    });
                }

                // Replace image URL in request body
                req.body.image = uploadResult.data.url;
                req.uploadedImage = uploadResult.data;

                next();
            } catch (error) {
                console.error('Update property image error:', error);
                return res.status(500).json({
                    status: 'error',
                    message: 'Internal server error during image update',
                    error: process.env.NODE_ENV === 'development' ? error.message : undefined
                });
            }
        });
    } catch (error) {
        console.error('Update image middleware error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Internal server error during image update',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};

/**
 * @description Middleware for deleting images from ImageKit
 * @data {Object} req - Express request object
 * @data {Object} res - Express response object
 * @data {Function} next - Express next function
 */
const deletePropertyImage = async (req, res, next) => {
    try {
        const { imageUrl, fileId } = req.body;

        // Check if fileId is provided directly or extract from URL
        let targetFileId = fileId;
        
        if (!targetFileId && imageUrl) {
            targetFileId = imageKitService.extractFileIdFromUrl(imageUrl);
        }

        if (!targetFileId) {
            return res.status(400).json({
                status: 'error',
                message: 'Image file ID or valid ImageKit URL is required'
            });
        }

        try {
            const deleteResult = await imageKitService.deleteImage(targetFileId);

            if (!deleteResult.success) {
                return res.status(500).json({
                    status: 'error',
                    message: 'Failed to delete image',
                    error: deleteResult.error
                });
            }

            req.deletedImage = {
                fileId: targetFileId,
                deleted: true,
                data: deleteResult.data
            };

            next();
        } catch (error) {
            console.error('Delete property image error:', error);
            return res.status(500).json({
                status: 'error',
                message: 'Internal server error during image deletion',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    } catch (error) {
        console.error('Delete image middleware error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Internal server error during image deletion',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};

/**
 * @description Middleware for deleting multiple gallery images
 * @data {Object} req - Express request object
 * @data {Object} res - Express response object
 * @data {Function} next - Express next function
 */
const deleteGalleryImages = async (req, res, next) => {
    try {
        const { imageUrls, fileIds } = req.body;

        // Collect file IDs from both sources
        let targetFileIds = [];

        if (Array.isArray(fileIds)) {
            targetFileIds = [...fileIds];
        }

        if (Array.isArray(imageUrls)) {
            const extractedIds = imageUrls
                .map(url => imageKitService.extractFileIdFromUrl(url))
                .filter(id => id);
            targetFileIds = [...targetFileIds, ...extractedIds];
        }

        // Remove duplicates
        targetFileIds = [...new Set(targetFileIds)];

        if (targetFileIds.length === 0) {
            return res.status(400).json({
                status: 'error',
                message: 'At least one valid file ID or ImageKit URL is required'
            });
        }

        try {
            const deleteResult = await imageKitService.deleteMultipleImages(targetFileIds);

            req.deletedImages = deleteResult.data;

            if (!deleteResult.success) {
                return res.status(500).json({
                    status: 'error',
                    message: 'Failed to delete any images',
                    data: deleteResult.data
                });
            }

            next();
        } catch (error) {
            console.error('Delete gallery images error:', error);
            return res.status(500).json({
                status: 'error',
                message: 'Internal server error during gallery images deletion',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    } catch (error) {
        console.error('Delete gallery middleware error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Internal server error during gallery deletion',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};

/**
 * @description Middleware to validate ImageKit configuration
 * @data {Object} req - Express request object
 * @data {Object} res - Express response object
 * @data {Function} next - Express next function
 */
const validateImageKitConfig = (req, res, next) => {
    try {
        // This will throw an error if configuration is invalid
        imageKitService.validateConfig();
        next();
    } catch (error) {
        return res.status(500).json({
            status: 'error',
            message: 'ImageKit configuration is missing or invalid',
            error: error.message
        });
    }
};

/**
 * @description Get ImageKit authentication parameters for client-side uploads
 * @data {Object} req - Express request object
 * @data {Object} res - Express response object
 */
const getImageKitAuth = (req, res) => {
    try {
        const result = imageKitService.getAuthenticationParameters();
        
        if (!result.success) {
            return res.status(500).json({
                status: 'error',
                message: 'Failed to get ImageKit authentication parameters',
                error: result.error
            });
        }

        res.status(200).json({
            status: 'success',
            message: 'ImageKit authentication parameters retrieved successfully',
            data: result.data
        });
    } catch (error) {
        console.error('ImageKit auth error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to get ImageKit authentication parameters',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};

/**
 * @description Handle multer errors with proper responses
 * @data {Error} err - Multer error object
 * @data {Object} res - Express response object
 */
const handleMulterError = (err, res) => {
    if (err instanceof multer.MulterError) {
        switch (err.code) {
            case 'LIMIT_FILE_SIZE':
                return res.status(400).json({
                    status: 'error',
                    message: 'File too large. Maximum size is 10MB per file.'
                });
            case 'LIMIT_FILE_COUNT':
                return res.status(400).json({
                    status: 'error',
                    message: 'Too many files. Maximum 10 files allowed.'
                });
            case 'LIMIT_UNEXPECTED_FILE':
                return res.status(400).json({
                    status: 'error',
                    message: 'Unexpected field name. Check your form field names.'
                });
            default:
                return res.status(400).json({
                    status: 'error',
                    message: `Upload error: ${err.message}`
                });
        }
    }

    return res.status(400).json({
        status: 'error',
        message: err.message
    });
};

/**
 * @description Middleware for generating optimized image URLs
 * @data {Object} req - Express request object
 * @data {Object} res - Express response object
 * @data {Function} next - Express next function
 */
const generateImageUrls = (req, res, next) => {
    try {
        const { imagePath, transformations } = req.query;

        if (!imagePath) {
            return res.status(400).json({
                status: 'error',
                message: 'Image path is required'
            });
        }

        // Parse transformations if provided
        let parsedTransformations = {};
        if (transformations) {
            try {
                parsedTransformations = JSON.parse(transformations);
            } catch (error) {
                return res.status(400).json({
                    status: 'error',
                    message: 'Invalid transformations format. Must be valid JSON.'
                });
            }
        }

        // Generate URL with transformations
        const optimizedUrl = imageKitService.generateUrl(imagePath, parsedTransformations);

        if (!optimizedUrl) {
            return res.status(500).json({
                status: 'error',
                message: 'Failed to generate optimized image URL'
            });
        }

        // Get predefined presets for reference
        const presets = imageKitService.getTransformationPresets();

        res.status(200).json({
            status: 'success',
            message: 'Image URL generated successfully',
            data: {
                originalPath: imagePath,
                optimizedUrl: optimizedUrl,
                transformations: parsedTransformations,
                availablePresets: Object.keys(presets)
            }
        });

    } catch (error) {
        console.error('Generate image URLs error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Internal server error during URL generation',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};

/**
 * @description Middleware for listing images from ImageKit
 * @data {Object} req - Express request object
 * @data {Object} res - Express response object
 */
const listImages = async (req, res) => {
    try {
        const {
            skip = 0,
            limit = 20,
            searchQuery = '',
            path = '',
            fileType = 'image',
            tags = '',
            sort = 'DESC_CREATED'
        } = req.query;

        const listOptions = {
            skip: parseInt(skip, 10),
            limit: Math.min(parseInt(limit, 10), 1000), // Max 1000 items
            searchQuery: searchQuery.trim(),
            path: path.trim(),
            fileType: fileType,
            tags: tags.trim(),
            sort: sort
        };

        const result = await imageKitService.listFiles(listOptions);

        if (!result.success) {
            return res.status(500).json({
                status: 'error',
                message: 'Failed to list images',
                error: result.error
            });
        }

        res.status(200).json({
            status: 'success',
            message: 'Images listed successfully',
            data: {
                files: result.data,
                pagination: {
                    skip: listOptions.skip,
                    limit: listOptions.limit,
                    total: result.data.length,
                    hasMore: result.data.length === listOptions.limit
                },
                filters: {
                    searchQuery: listOptions.searchQuery,
                    path: listOptions.path,
                    fileType: listOptions.fileType,
                    tags: listOptions.tags,
                    sort: listOptions.sort
                }
            }
        });

    } catch (error) {
        console.error('List images error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Internal server error during image listing',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};

/**
 * @description Middleware for getting image file details
 * @data {Object} req - Express request object
 * @data {Object} res - Express response object
 */
const getImageDetails = async (req, res) => {
    try {
        const { fileId } = req.params;

        if (!fileId) {
            return res.status(400).json({
                status: 'error',
                message: 'File ID is required'
            });
        }

        const result = await imageKitService.getFileDetails(fileId);

        if (!result.success) {
            if (result.error.includes('not found')) {
                return res.status(404).json({
                    status: 'error',
                    message: 'Image not found',
                    error: result.error
                });
            }
            
            return res.status(500).json({
                status: 'error',
                message: 'Failed to get image details',
                error: result.error
            });
        }

        res.status(200).json({
            status: 'success',
            message: 'Image details retrieved successfully',
            data: result.data
        });

    } catch (error) {
        console.error('Get image details error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Internal server error during image details retrieval',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};

/**
 * @description Middleware for bulk image operations
 * @data {Object} req - Express request object
 * @data {Object} res - Express response object
 */
const bulkImageOperations = async (req, res) => {
    try {
        const { operation, fileIds, tags } = req.body;

        if (!operation || !Array.isArray(fileIds) || fileIds.length === 0) {
            return res.status(400).json({
                status: 'error',
                message: 'Operation type and file IDs array are required'
            });
        }

        if (fileIds.length > 50) {
            return res.status(400).json({
                status: 'error',
                message: 'Maximum 50 files can be processed in bulk'
            });
        }

        let result;

        switch (operation) {
            case 'delete':
                result = await imageKitService.deleteMultipleImages(fileIds);
                break;
            
            case 'add_tags':
                if (!Array.isArray(tags) || tags.length === 0) {
                    return res.status(400).json({
                        status: 'error',
                        message: 'Tags array is required for add_tags operation'
                    });
                }
                // Note: ImageKit doesn't have a native bulk update API
                // This would need to be implemented with individual API calls
                return res.status(501).json({
                    status: 'error',
                    message: 'Bulk tag operations not yet implemented'
                });

            default:
                return res.status(400).json({
                    status: 'error',
                    message: 'Invalid operation. Supported operations: delete, add_tags'
                });
        }

        if (!result.success) {
            return res.status(500).json({
                status: 'error',
                message: `Failed to execute bulk ${operation} operation`,
                data: result.data
            });
        }

        res.status(200).json({
            status: 'success',
            message: `Bulk ${operation} operation completed`,
            data: result.data
        });

    } catch (error) {
        console.error('Bulk image operations error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Internal server error during bulk operation',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};

export {
    uploadPropertyImage,
    uploadGalleryImages,
    updatePropertyImage,
    deletePropertyImage,
    deleteGalleryImages,
    validateImageKitConfig,
    getImageKitAuth,
    generateImageUrls,
    listImages,
    getImageDetails,
    bulkImageOperations
};