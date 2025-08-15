import Property from '../models/Property.mjs';
import Area from '../models/Area.mjs';

/**
 * @description Property controller for handling HTTP requests related to properties
 * @data {Object} Controller object with CRUD operations for properties
 */
class PropertyController {
    /**
     * @description Create a new property
     * @data {Object} req - Express request object
     * @data {Object} res - Express response object
     */
    static async createProperty(req, res) {
        try {
            const {
                name,
                description,
                metaTitle,
                metaDescription,
                image,
                maxGuest,
                areaId,
                bedroom,
                bathroom,
                amenities = []
            } = req.body;

            // Validate required fields
            if (!name || name.trim() === '') {
                return res.status(400).json({
                    success: false,
                    status: 'error',
                    message: 'Property name is required'
                });
            }

            if (!description || typeof description !== 'object') {
                return res.status(400).json({
                    success: false,
                    status: 'error',
                    message: 'Property description is required and must be an object'
                });
            }

            if (!metaTitle || metaTitle.trim() === '') {
                return res.status(400).json({
                    success: false,
                    status: 'error',
                    message: 'Meta title is required'
                });
            }

            if (!metaDescription || metaDescription.trim() === '') {
                return res.status(400).json({
                    success: false,
                    status: 'error',
                    message: 'Meta description is required'
                });
            }

            if (!image || image.trim() === '') {
                return res.status(400).json({
                    success: false,
                    status: 'error',
                    message: 'Feature image is required'
                });
            }

            if (!areaId || isNaN(parseInt(areaId))) {
                return res.status(400).json({
                    success: false,
                    status: 'error',
                    message: 'Valid area ID is required'
                });
            }

            // Validate image URL (ImageKit format)
            if (!PropertyController.isValidImageKitUrl(image)) {
                return res.status(400).json({
                    success: false,
                    status: 'error',
                    message: 'Invalid ImageKit URL format for feature image'
                });
            }

            // Check if area exists
            const areaExists = await Area.findById(parseInt(areaId));
            if (!areaExists) {
                return res.status(404).json({
                    success: false,
                    status: 'error',
                    message: 'Area not found'
                });
            }

            // Check if property slug already exists
            const slugExists = await Property.slugExists(name.trim());
            if (slugExists) {
                return res.status(409).json({
                    success: false,
                    status: 'error',
                    message: 'Property with this name already exists'
                });
            }

            // Validate and sanitize amenities
            const validAmenities = PropertyController.validateAmenities(amenities);

            // Create the property
            const propertyData = {
                name: name.trim(),
                description,
                metaTitle: metaTitle.trim(),
                metaDescription: metaDescription.trim(),
                image: image.trim(),
                maxGuest: parseInt(maxGuest) || 1,
                areaId: parseInt(areaId),
                bedroom: parseInt(bedroom) || 1,
                bathroom: parseInt(bathroom) || 1,
                amenities: validAmenities
            };

            const newProperty = await Property.create(propertyData);

            res.status(201).json({
                success: true,
                status: 'success',
                message: 'Property created successfully',
                data: {
                    property: newProperty
                }
            });

        } catch (error) {
            console.error('Error creating property:', error);
            res.status(500).json({
                success: false,
                status: 'error',
                message: 'Internal server error while creating property',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    /**
     * @description Get all properties with optional filters and pagination
     * @data {Object} req - Express request object
     * @data {Object} res - Express response object
     */
    static async getAllProperties(req, res) {
        try {
            const {
                page = 1,
                limit = 10,
                search = '',
                areaId = null,
                minGuest = null,
                maxGuest = null,
                bedroom = null,
                bathroom = null,
                amenities = '',
                isActive = 'true'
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

            // Parse amenities filter
            const amenitiesArray = amenities ? amenities.split(',').map(a => a.trim()).filter(a => a) : [];

            // Build filter options
            const filterOptions = {
                page: pageNum,
                limit: limitNum,
                search: search.trim(),
                isActive: isActive === 'true'
            };

            if (areaId && !isNaN(parseInt(areaId))) {
                filterOptions.areaId = parseInt(areaId);
            }

            if (minGuest && !isNaN(parseInt(minGuest))) {
                filterOptions.minGuest = parseInt(minGuest);
            }

            if (maxGuest && !isNaN(parseInt(maxGuest))) {
                filterOptions.maxGuest = parseInt(maxGuest);
            }

            if (bedroom && !isNaN(parseInt(bedroom))) {
                filterOptions.bedroom = parseInt(bedroom);
            }

            if (bathroom && !isNaN(parseInt(bathroom))) {
                filterOptions.bathroom = parseInt(bathroom);
            }

            if (amenitiesArray.length > 0) {
                filterOptions.amenities = amenitiesArray;
            }

            const result = await Property.findAll(filterOptions);

            res.status(200).json({
                success: true,
                status: 'success',
                message: 'Properties retrieved successfully',
                data: result.properties,
                pagination: result.pagination
            });

        } catch (error) {
            console.error('Error getting properties:', error);
            res.status(500).json({
                success: false,
                status: 'error',
                message: 'Internal server error while retrieving properties',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    /**
     * @description Get a single property by ID
     * @data {Object} req - Express request object
     * @data {Object} res - Express response object
     */
    static async getPropertyById(req, res) {
        try {
            const { id } = req.params;

            // Validate ID parameter
            const propertyId = parseInt(id, 10);
            if (isNaN(propertyId) || propertyId < 1) {
                return res.status(400).json({
                    success: false,
                    status: 'error',
                    message: 'Invalid property ID'
                });
            }

            const property = await Property.findById(propertyId);

            if (!property) {
                return res.status(404).json({
                    success: false,
                    status: 'error',
                    message: 'Property not found'
                });
            }

            res.status(200).json({
                success: true,
                status: 'success',
                message: 'Property retrieved successfully',
                data: property
            });

        } catch (error) {
            console.error('Error getting property by ID:', error);
            res.status(500).json({
                success: false,
                status: 'error',
                message: 'Internal server error while retrieving property',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    /**
     * @description Get a single property by slug
     * @data {Object} req - Express request object
     * @data {Object} res - Express response object
     */
    static async getPropertyBySlug(req, res) {
        try {
            const { slug } = req.params;

            // Validate slug parameter
            if (!slug || slug.trim() === '') {
                return res.status(400).json({
                    success: false,
                    status: 'error',
                    message: 'Property slug is required'
                });
            }

            const property = await Property.findBySlug(slug.trim());

            if (!property) {
                return res.status(404).json({
                    success: false,
                    status: 'error',
                    message: 'Property not found'
                });
            }

            res.status(200).json({
                success: true,
                status: 'success',
                message: 'Property retrieved successfully',
                data: property
            });

        } catch (error) {
            console.error('Error getting property by slug:', error);
            res.status(500).json({
                success: false,
                status: 'error',
                message: 'Internal server error while retrieving property',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    /**
     * @description Update an existing property
     * @data {Object} req - Express request object
     * @data {Object} res - Express response object
     */
    static async updateProperty(req, res) {
        try {
            const { id } = req.params;
            const {
                name,
                description,
                metaTitle,
                metaDescription,
                image,
                maxGuest,
                areaId,
                bedroom,
                bathroom,
                amenities,
                isActive
            } = req.body;

            // Validate ID parameter
            const propertyId = parseInt(id, 10);
            if (isNaN(propertyId) || propertyId < 1) {
                return res.status(400).json({
                    success: false,
                    status: 'error',
                    message: 'Invalid property ID'
                });
            }

            // Check if property exists
            const existingProperty = await Property.findById(propertyId);
            if (!existingProperty) {
                return res.status(404).json({
                    success: false,
                    status: 'error',
                    message: 'Property not found'
                });
            }

            // Validate area if provided
            if (areaId && !isNaN(parseInt(areaId))) {
                const areaExists = await Area.findById(parseInt(areaId));
                if (!areaExists) {
                    return res.status(404).json({
                        success: false,
                        status: 'error',
                        message: 'Area not found'
                    });
                }
            }

            // Check if new name creates existing slug (excluding current property)
            if (name && name.trim() !== existingProperty.name) {
                const slugExists = await Property.slugExists(name.trim(), propertyId);
                if (slugExists) {
                    return res.status(409).json({
                        success: false,
                        status: 'error',
                        message: 'Property with this name already exists'
                    });
                }
            }

            // Validate image URL if provided
            if (image && !PropertyController.isValidImageKitUrl(image)) {
                return res.status(400).json({
                    success: false,
                    status: 'error',
                    message: 'Invalid ImageKit URL format for feature image'
                });
            }

            // Prepare update data
            const updateData = {};

            if (name !== undefined) updateData.name = name.trim();
            if (description !== undefined) updateData.description = description;
            if (metaTitle !== undefined) updateData.metaTitle = metaTitle.trim();
            if (metaDescription !== undefined) updateData.metaDescription = metaDescription.trim();
            if (image !== undefined) updateData.image = image.trim();
            if (maxGuest !== undefined) updateData.maxGuest = parseInt(maxGuest);
            if (areaId !== undefined) updateData.areaId = parseInt(areaId);
            if (bedroom !== undefined) updateData.bedroom = parseInt(bedroom);
            if (bathroom !== undefined) updateData.bathroom = parseInt(bathroom);
            if (amenities !== undefined) updateData.amenities = PropertyController.validateAmenities(amenities);
            if (isActive !== undefined) updateData.isActive = Boolean(isActive);

            if (Object.keys(updateData).length === 0) {
                return res.status(400).json({
                    success: false,
                    status: 'error',
                    message: 'No valid fields to update'
                });
            }

            // Update the property
            const updatedProperty = await Property.update(propertyId, updateData);

            res.status(200).json({
                success: true,
                status: 'success',
                message: 'Property updated successfully',
            });

        } catch (error) {
            console.error('Error updating property:', error);
            res.status(500).json({
                success: false,
                status: 'error',
                message: 'Internal server error while updating property',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    /**
     * @description Delete a property (soft delete)
     * @data {Object} req - Express request object
     * @data {Object} res - Express response object
     */
    static async deleteProperty(req, res) {
        try {
            const { id } = req.params;

            // Validate ID parameter
            const propertyId = parseInt(id, 10);
            if (isNaN(propertyId) || propertyId < 1) {
                return res.status(400).json({
                    success: false,
                    status: 'error',
                    message: 'Invalid property ID'
                });
            }

            // Check if property exists
            const existingProperty = await Property.findById(propertyId);
            if (!existingProperty) {
                return res.status(404).json({
                    success: false,
                    status: 'error',
                    message: 'Property not found'
                });
            }

            if (!existingProperty.is_active) {
                return res.status(400).json({
                    success: false,
                    status: 'error',
                    message: 'Property is already deactivated'
                });
            }

            // Soft delete the property
            const deletedProperty = await Property.delete(propertyId);

            res.status(200).json({
                success: true,
                status: 'success',
                message: 'Property deactivated successfully',
            });

        } catch (error) {
            console.error('Error deleting property:', error);
            res.status(500).json({
                success: false,
                status: 'error',
                message: 'Internal server error while deleting property',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    /**
     * @description Hard delete a property (permanent deletion)
     * @data {Object} req - Express request object
     * @data {Object} res - Express response object
     */
    static async hardDeleteProperty(req, res) {
        try {
            const { id } = req.params;

            // Validate ID parameter
            const propertyId = parseInt(id, 10);
            if (isNaN(propertyId) || propertyId < 1) {
                return res.status(400).json({
                    success: false,
                    status: 'error',
                    message: 'Invalid property ID'
                });
            }

            // Check if property exists
            const existingProperty = await Property.findById(propertyId);
            if (!existingProperty) {
                return res.status(404).json({
                    success: false,
                    status: 'error',
                    message: 'Property not found'
                });
            }

            // Hard delete the property
            const deletedProperty = await Property.hardDelete(propertyId);

            res.status(200).json({
                success: true,
                status: 'success',
                message: 'Property permanently deleted successfully',
            });

        } catch (error) {
            console.error('Error hard deleting property:', error);
            
            if (error.code === '23503') {
                return res.status(409).json({
                    success: false,
                    status: 'error',
                    message: 'Cannot delete property that has related records (bookings, galleries, etc.)'
                });
            }

            res.status(500).json({
                success: false,
                status: 'error',
                message: 'Internal server error while permanently deleting property',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    /**
     * @description Restore a soft-deleted property
     * @data {Object} req - Express request object
     * @data {Object} res - Express response object
     */
    static async restoreProperty(req, res) {
        try {
            const { id } = req.params;

            // Validate ID parameter
            const propertyId = parseInt(id, 10);
            if (isNaN(propertyId) || propertyId < 1) {
                return res.status(400).json({
                    success: false,
                    status: 'error',
                    message: 'Invalid property ID'
                });
            }

            // Check if property exists
            const existingProperty = await Property.findById(propertyId);
            if (!existingProperty) {
                return res.status(404).json({
                    success: false,
                    status: 'error',
                    message: 'Property not found'
                });
            }

            if (existingProperty.is_active) {
                return res.status(400).json({
                    success: false,
                    status: 'error',
                    message: 'Property is already active'
                });
            }

            // Restore the property
            const restoredProperty = await Property.update(propertyId, { isActive: true });

            res.status(200).json({
                success: true,
                status: 'success',
                message: 'Property restored successfully',
            });

        } catch (error) {
            console.error('Error restoring property:', error);
            res.status(500).json({
                success: false,
                status: 'error',
                message: 'Internal server error while restoring property',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    /**
     * @description Get available properties for a date range
     * @data {Object} req - Express request object
     * @data {Object} res - Express response object
     */
    static async getAvailableProperties(req, res) {
        try {
            const { startDate, endDate, areaId, minGuest, amenities } = req.query;

            // Validate required parameters
            if (!startDate || !endDate) {
                return res.status(400).json({
                    success: false,
                    status: 'error',
                    message: 'Start date and end date are required'
                });
            }

            // Validate dates
            const start = new Date(startDate);
            const end = new Date(endDate);

            if (isNaN(start.getTime()) || isNaN(end.getTime())) {
                return res.status(400).json({
                    success: false,
                    status: 'error',
                    message: 'Invalid date format'
                });
            }

            if (start >= end) {
                return res.status(400).json({
                    success: false,
                    status: 'error',
                    message: 'End date must be after start date'
                });
            }

            if (start < new Date().setHours(0, 0, 0, 0)) {
                return res.status(400).json({
                    success: false,
                    status: 'error',
                    message: 'Start date cannot be in the past'
                });
            }

            // Build filter options
            const options = {};

            if (areaId && !isNaN(parseInt(areaId))) {
                options.areaId = parseInt(areaId);
            }

            if (minGuest && !isNaN(parseInt(minGuest))) {
                options.minGuest = parseInt(minGuest);
            }

            if (amenities) {
                options.amenities = amenities.split(',').map(a => a.trim()).filter(a => a);
            }

            const availableProperties = await Property.getAvailableProperties(start, end, options);

            res.status(200).json({
                success: true,
                status: 'success',
                message: 'Available properties retrieved successfully',
                totalAvailable: availableProperties.length,
                searchCriteria: {
                    startDate,
                    endDate,
                    ...options
                },
                data: availableProperties
            });

        } catch (error) {
            console.error('Error getting available properties:', error);
            res.status(500).json({
                success: false,
                status: 'error',
                message: 'Internal server error while retrieving available properties',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    /**
     * @description Validate ImageKit URL format
     * @data {string} url - URL to validate
     */
    static isValidImageKitUrl(url) {
        try {
            const urlObj = new URL(url);
            // Check if it's an ImageKit URL (ik.imagekit.io domain)
            return urlObj.hostname.includes('imagekit.io') || 
                   urlObj.hostname.includes('ik.imagekit.io') ||
                   urlObj.protocol === 'https:';
        } catch {
            return false;
        }
    }

    /**
     * @description Validate and sanitize amenities array
     * @data {Array} amenities - Array of amenity strings
     */
    static validateAmenities(amenities) {
        if (!Array.isArray(amenities)) {
            return [];
        }

        return amenities
            .map(amenity => typeof amenity === 'string' ? amenity.trim() : '')
            .filter(amenity => amenity.length > 0 && amenity.length <= 100)
            .slice(0, 50); // Limit to 50 amenities
    }

    /**
     * @description Get property statistics
     * @data {Object} req - Express request object
     * @data {Object} res - Express response object
     */
    static async getPropertyStats(req, res) {
        try {
            // Get all properties (active and inactive)
            const allPropertiesResult = await Property.findAll({ 
                page: 1, 
                limit: 1000, 
                isActive: null 
            });
            
            const activePropertiesResult = await Property.findAll({ 
                page: 1, 
                limit: 1000, 
                isActive: true 
            });

            const allProperties = allPropertiesResult.properties;
            const activeProperties = activePropertiesResult.properties;

            const stats = {
                totalProperties: allProperties.length,
                activeProperties: activeProperties.length,
                inactiveProperties: allProperties.length - activeProperties.length,
                averageMaxGuest: activeProperties.length > 0 
                    ? (activeProperties.reduce((sum, p) => sum + p.max_guest, 0) / activeProperties.length).toFixed(1)
                    : 0,
                totalBedrooms: activeProperties.reduce((sum, p) => sum + p.bedroom, 0),
                totalBathrooms: activeProperties.reduce((sum, p) => sum + p.bathroom, 0),
                propertiesByArea: {},
                propertiesByBedroom: {},
                propertiesByMaxGuest: {},
                topAmenities: {}
            };

            // Group by area
            activeProperties.forEach(property => {
                const areaName = property.area_name || 'Unknown';
                stats.propertiesByArea[areaName] = (stats.propertiesByArea[areaName] || 0) + 1;
            });

            // Group by bedroom count
            activeProperties.forEach(property => {
                const bedrooms = property.bedroom;
                stats.propertiesByBedroom[bedrooms] = (stats.propertiesByBedroom[bedrooms] || 0) + 1;
            });

            // Group by max guest capacity
            activeProperties.forEach(property => {
                const maxGuest = property.max_guest;
                const range = maxGuest <= 2 ? '1-2' : maxGuest <= 4 ? '3-4' : maxGuest <= 6 ? '5-6' : '7+';
                stats.propertiesByMaxGuest[range] = (stats.propertiesByMaxGuest[range] || 0) + 1;
            });

            // Count amenities
            activeProperties.forEach(property => {
                if (Array.isArray(property.amenities)) {
                    property.amenities.forEach(amenity => {
                        stats.topAmenities[amenity] = (stats.topAmenities[amenity] || 0) + 1;
                    });
                }
            });

            // Sort top amenities
            const sortedAmenities = Object.entries(stats.topAmenities)
                .sort(([,a], [,b]) => b - a)
                .slice(0, 10)
                .reduce((obj, [key, value]) => {
                    obj[key] = value;
                    return obj;
                }, {});

            stats.topAmenities = sortedAmenities;

            res.status(200).json({
                success: true,
                status: 'success',
                message: 'Property statistics retrieved successfully',
                data: { stats }
            });

        } catch (error) {
            console.error('Error getting property statistics:', error);
            res.status(500).json({
                success: false,
                status: 'error',
                message: 'Internal server error while retrieving property statistics',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    /**
     * @description Get similar properties based on property ID
     * @data {Object} req - Express request object
     * @data {Object} res - Express response object
     */

    static async getSimilarProperties(req, res) {
        try {
            const { id } = req.params;
            const { limit = 5 } = req.query;

            // Validate ID parameter
            const propertyId = parseInt(id, 10);
            if (isNaN(propertyId) || propertyId < 1) {
                return res.status(400).json({
                    success: false,
                    status: 'error',
                    message: 'Invalid property ID'
                });
            }

            // Get the original property
            const originalProperty = await Property.findById(id);
            if (!originalProperty) {
                return res.status(404).json({
                    success: false,
                    status: 'error',
                    message: 'Property not found'
                });
            }

            // Find similar properties (same area, similar guest capacity, some common amenities)
            const similarOptions = {
                page: 1,
                limit: parseInt(limit, 10) + 1, // Get one extra to exclude current property
                areaId: originalProperty.area_id,
                minGuest: Math.max(1, originalProperty.max_guest - 2),
                maxGuest: originalProperty.max_guest + 2,
                isActive: true
            };

            const similarResult = await Property.findAll(similarOptions);
            
            // Filter out the current property
            const similarProperties = similarResult.properties
                .filter(prop => prop.id !== propertyId)
                .slice(0, parseInt(limit, 10));

            res.status(200).json({
                success: true,
                status: 'success',
                message: 'Similar properties retrieved successfully',
                data: {
                    properties: similarProperties,
                    totalFound: similarProperties.length,
                    basedOn: {
                        propertyId: propertyId,
                        area: originalProperty.area_name,
                        maxGuest: originalProperty.max_guest
                    }
                }
            });

        } catch (error) {
            console.error('Error getting similar properties:', error);
            res.status(500).json({
                success: false,
                status: 'error',
                message: 'Internal server error while retrieving similar properties',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    /**
     * @description Advanced property search with multiple filters
     * @data {Object} req - Express request object
     * @data {Object} res - Express response object
     */

    static async advancedMultiSearch(req, res) {
        try {
            const {
                filters = {},
                pagination = { page: 1, limit: 10 },
                sort = { field: 'created_at', order: 'desc' }
            } = req.body;

            // Validate pagination
            const page = Math.max(1, parseInt(pagination.page, 10) || 1);
            const limit = Math.min(100, Math.max(1, parseInt(pagination.limit, 10) || 10));

            // Build search options
            const searchOptions = {
                page: page,
                limit: limit,
                isActive: true
            };

            // Add filters
            if (filters.search) searchOptions.search = filters.search.trim();
            if (filters.areaId && !isNaN(parseInt(filters.areaId))) {
                searchOptions.areaId = parseInt(filters.areaId);
            }
            if (filters.minGuest && !isNaN(parseInt(filters.minGuest))) {
                searchOptions.minGuest = parseInt(filters.minGuest);
            }
            if (filters.maxGuest && !isNaN(parseInt(filters.maxGuest))) {
                searchOptions.maxGuest = parseInt(filters.maxGuest);
            }
            if (filters.bedroom && !isNaN(parseInt(filters.bedroom))) {
                searchOptions.bedroom = parseInt(filters.bedroom);
            }
            if (filters.bathroom && !isNaN(parseInt(filters.bathroom))) {
                searchOptions.bathroom = parseInt(filters.bathroom);
            }
            if (Array.isArray(filters.amenities) && filters.amenities.length > 0) {
                searchOptions.amenities = filters.amenities;
            }

            const result = await Property.findAll(searchOptions);

            res.status(200).json({
                success: true,
                status: 'success',
                message: 'Property search completed successfully',
                searchCriteria: {
                    filters: filters,
                    pagination: { page, limit },
                    sort: sort
                },
                data: result
            });

        } catch (error) {
            console.error('Error in advanced property search:', error);
            res.status(500).json({
                success: false,
                status: 'error',
                message: 'Internal server error during property search',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }
}

export default PropertyController;