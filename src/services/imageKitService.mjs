import ImageKit from 'imagekit';
import path from 'path';
import crypto from 'crypto';
import dotenv from 'dotenv';

// Load environment variables first
dotenv.config();
/**
 * @description ImageKit service for handling all image operations
 * @data {Object} Service class with methods for upload, delete, and URL generation
 */
class ImageKitService {
    /**
     * @description Initialize ImageKit client
     * @data {Object} ImageKit client instance
     */
    constructor() {
        // Validate configuration
        this.validateConfig();
        
        // Initialize ImageKit client
        this.imagekit = new ImageKit({
            publicKey: process.env.IMAGEKIT_PUBLIC_KEY,
            privateKey: process.env.IMAGEKIT_PRIVATE_KEY,
            urlEndpoint: process.env.IMAGEKIT_URL_ENDPOINT
        });
    }

    /**
     * @description Validate ImageKit configuration
     * @data {void} Throws error if configuration is invalid
     */
    validateConfig() {
        const requiredEnvVars = [
            'IMAGEKIT_PUBLIC_KEY',
            'IMAGEKIT_PRIVATE_KEY', 
            'IMAGEKIT_URL_ENDPOINT'
        ];

        const missingVars = requiredEnvVars.filter(envVar => !process.env[envVar]);
        
        if (missingVars.length > 0) {
            throw new Error(`Missing ImageKit configuration: ${missingVars.join(', ')}`);
        }
    }

    /**
     * @description Generate unique filename with timestamp and random string
     * @data {string} originalName - Original filename
     */
    generateUniqueFileName(originalName) {
        const timestamp = Date.now();
        const extension = path.extname(originalName).toLowerCase();
        const baseName = path.basename(originalName, extension)
            .replace(/[^a-zA-Z0-9]/g, '-')
            .substring(0, 50); // Limit base name length
        
        const fileName = `${baseName}_${timestamp}${extension}`;
        return fileName;
    }

    /**
     * @description Upload single image to ImageKit
     * @data {Buffer} fileBuffer - Image buffer data
     * @data {Object} options - Upload options
     */
    async uploadImage(fileBuffer, options = {}) {
        try {
            const {
                originalName,
                tags = [],
                useUniqueFileName = true,
                transformation = null,
            } = options;

            // Generate filename
            const fileName = useUniqueFileName 
                ? this.generateUniqueFileName(originalName)
                : originalName;

            // Prepare upload parameters
            const uploadParams = {
                file: fileBuffer,
                fileName: fileName,
                tags: tags,
                useUniqueFileName: false, // We handle unique names ourselves
            };

            // Add transformation if provided
            if (transformation) {
                uploadParams.transformation = transformation;
            }

            const uploadResponse = await this.imagekit.upload(uploadParams);

            return {
                success: true,
                data: {
                    fileId: uploadResponse.fileId,
                    name: uploadResponse.name,
                    url: uploadResponse.url,
                    thumbnailUrl: uploadResponse.thumbnailUrl,
                    size: uploadResponse.size,
                    filePath: uploadResponse.filePath,
                    tags: uploadResponse.tags,
                    width: uploadResponse.width,
                    height: uploadResponse.height,
                    fileType: uploadResponse.fileType,
                }
            };
        } catch (error) {
            console.error('ImageKit upload error:', error);
            return {
                success: false,
                error: error.message || 'Failed to upload image to ImageKit',
                code: error.code || 'UPLOAD_ERROR'
            };
        }
    }

    /**
     * @description Upload multiple images to ImageKit
     * @data {Array} files - Array of file objects with buffer and metadata
     * @data {Object} options - Upload options
     */
    async uploadMultipleImages(files, options = {}) {
        const {
            tags = [],
            transformation = null,
        } = options;

        const uploadResults = [];
        const uploadErrors = [];

        for (let i = 0; i < files.length; i++) {
            const file = files[i];
            
            try {
                const uploadOptions = {
                    originalName: file.originalname,
                    tags: [...tags, `batch-${Date.now()}`],
                    transformation: transformation,
                };

                const result = await this.uploadImage(file.buffer, uploadOptions);

                if (result.success) {
                    uploadResults.push({
                        originalName: file.originalname,
                        displayOrder: i + 1,
                        ...result.data
                    });
                } else {
                    uploadErrors.push({
                        originalName: file.originalname,
                        error: result.error,
                        code: result.code
                    });
                }
            } catch (error) {
                uploadErrors.push({
                    originalName: file.originalname,
                    error: error.message,
                    code: 'BATCH_UPLOAD_ERROR'
                });
            }
        }

        return {
            success: uploadResults.length > 0,
            data: {
                uploaded: uploadResults,
                failed: uploadErrors,
                summary: {
                    total: files.length,
                    successful: uploadResults.length,
                    failed: uploadErrors.length
                }
            }
        };
    }

    /**
     * @description Delete image from ImageKit
     * @data {string} fileId - ImageKit file ID to delete
     */
    async deleteImage(fileId) {
        try {
            const result = await this.imagekit.deleteFile(fileId);
            return {
                success: true,
                data: result
            };
        } catch (error) {
            console.error('ImageKit delete error:', error);
            return {
                success: false,
                error: error.message || 'Failed to delete image from ImageKit',
                code: error.code || 'DELETE_ERROR'
            };
        }
    }

    /**
     * @description Delete multiple images from ImageKit
     * @data {Array} fileIds - Array of ImageKit file IDs to delete
     */
    async deleteMultipleImages(fileIds) {
        const deleteResults = [];
        const deleteErrors = [];

        for (const fileId of fileIds) {
            try {
                const result = await this.deleteImage(fileId);
                
                if (result.success) {
                    deleteResults.push({
                        fileId: fileId,
                        deleted: true
                    });
                } else {
                    deleteErrors.push({
                        fileId: fileId,
                        error: result.error,
                        code: result.code
                    });
                }
            } catch (error) {
                deleteErrors.push({
                    fileId: fileId,
                    error: error.message,
                    code: 'BATCH_DELETE_ERROR'
                });
            }
        }

        return {
            success: deleteResults.length > 0,
            data: {
                deleted: deleteResults,
                failed: deleteErrors,
                summary: {
                    total: fileIds.length,
                    successful: deleteResults.length,
                    failed: deleteErrors.length
                }
            }
        };
    }

    /**
     * @description Get file details from ImageKit
     * @data {string} fileId - ImageKit file ID
     */
    async getFileDetails(fileId) {
        try {
            const fileDetails = await this.imagekit.getFileDetails(fileId);
            return {
                success: true,
                data: fileDetails
            };
        } catch (error) {
            console.error('ImageKit get file details error:', error);
            return {
                success: false,
                error: error.message || 'Failed to get file details from ImageKit',
                code: error.code || 'GET_DETAILS_ERROR'
            };
        }
    }

    /**
     * @description List files from ImageKit
     * @data {Object} options - List options (skip, limit, searchQuery, etc.)
     */
    async listFiles(options = {}) {
        try {
            const {
                skip = 0,
                limit = 1000,
                searchQuery = '',
                sort = 'ASC_CREATED',
                path = '',
                fileType = '',
                tags = ''
            } = options;

            const listParams = {
                skip: skip,
                limit: limit
            };

            if (searchQuery) listParams.searchQuery = searchQuery;
            if (sort) listParams.sort = sort;
            if (path) listParams.path = path;
            if (fileType) listParams.fileType = fileType;
            if (tags) listParams.tags = tags;

            const result = await this.imagekit.listFiles(listParams);
            
            return {
                success: true,
                data: result
            };
        } catch (error) {
            console.error('ImageKit list files error:', error);
            return {
                success: false,
                error: error.message || 'Failed to list files from ImageKit',
                code: error.code || 'LIST_FILES_ERROR'
            };
        }
    }

    /**
     * @description Generate ImageKit URL with transformations
     * @data {string} imagePath - ImageKit image path
     * @data {Object} transformations - Transformation parameters
     */
    generateUrl(imagePath, transformations = {}) {
        try {
            const {
                width,
                height,
                quality = 80,
                format = 'auto',
                cropMode = 'maintain_ratio',
                focus = 'auto',
                blur,
                grayscale = false,
                progressive = true
            } = transformations;

            const transformationArray = [];

            // Add basic transformations
            if (width || height) {
                let transform = '';
                if (width) transform += `w-${width}`;
                if (height) transform += (transform ? ',' : '') + `h-${height}`;
                if (cropMode) transform += `,c-${cropMode}`;
                if (focus && cropMode !== 'maintain_ratio') transform += `,fo-${focus}`;
                transformationArray.push(transform);
            }

            // Add quality and format
            if (quality !== 80) transformationArray.push(`q-${quality}`);
            if (format !== 'auto') transformationArray.push(`f-${format}`);

            // Add effects
            if (blur) transformationArray.push(`bl-${blur}`);
            if (grayscale) transformationArray.push('e-grayscale');
            if (progressive) transformationArray.push('pr-true');

            return this.imagekit.url({
                path: imagePath,
                transformation: transformationArray.length > 0 ? [{
                    raw: transformationArray.join(',')
                }] : undefined
            });
        } catch (error) {
            console.error('ImageKit URL generation error:', error);
            return null;
        }
    }

    /**
     * @description Get authentication parameters for client-side uploads
     * @data {string} token - Optional token for authentication
     * @data {number} expire - Optional expiration time
     */
    getAuthenticationParameters(token = null, expire = null) {
        try {
            const params = {};
            
            if (token) params.token = token;
            if (expire) params.expire = expire;

            return {
                success: true,
                data: this.imagekit.getAuthenticationParameters(params)
            };
        } catch (error) {
            console.error('ImageKit authentication error:', error);
            return {
                success: false,
                error: error.message || 'Failed to get authentication parameters',
                code: error.code || 'AUTH_ERROR'
            };
        }
    }

    /**
     * @description Validate image URL format
     * @data {string} url - URL to validate
     */
    isValidImageUrl(url) {
        try {
            const urlObj = new URL(url);
            const validExtensions = ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.bmp', '.tiff'];
            const hasValidExtension = validExtensions.some(ext => 
                urlObj.pathname.toLowerCase().includes(ext)
            );
            
            const isImageKitUrl = urlObj.hostname.includes('imagekit.io') || 
                                 urlObj.hostname.includes('ik.imagekit.io');
            
            const isValidProtocol = urlObj.protocol === 'https:' || urlObj.protocol === 'http:';

            return isValidProtocol && (isImageKitUrl || hasValidExtension);
        } catch {
            return false;
        }
    }

    /**
     * @description Extract file ID from ImageKit URL
     * @data {string} url - ImageKit URL
     */
    extractFileIdFromUrl(url) {
        try {
            // ImageKit URLs typically have the file ID in the path
            const urlObj = new URL(url);
            const pathParts = urlObj.pathname.split('/');
            
            // Look for a segment that looks like a file ID (typically alphanumeric)
            for (let i = pathParts.length - 1; i >= 0; i--) {
                const part = pathParts[i];
                if (part && part.length > 10 && /^[a-zA-Z0-9_-]+$/.test(part.split('.')[0])) {
                    return part.split('.')[0]; // Remove extension if present
                }
            }
            
            return null;
        } catch {
            return null;
        }
    }

    /**
     * @description Get predefined transformation presets
     * @data {Object} Predefined transformation configurations
     */
    getTransformationPresets() {
        return {
            thumbnail: {
                width: 300,
                height: 200,
                cropMode: 'pad_resize',
                quality: 70
            },
            medium: {
                width: 800,
                height: 600,
                cropMode: 'maintain_ratio',
                quality: 80
            },
            large: {
                width: 1920,
                height: 1080,
                cropMode: 'maintain_ratio',
                quality: 85
            },
            avatar: {
                width: 150,
                height: 150,
                cropMode: 'force',
                focus: 'face',
                quality: 75
            },
            banner: {
                width: 1200,
                height: 400,
                cropMode: 'force',
                quality: 80
            }
        };
    }
}

// Create singleton instance
const imageKitService = new ImageKitService();

export default imageKitService;