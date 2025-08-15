import Area from '../models/Area.mjs';

/**
 * @description Area controller for handling HTTP requests related to areas
 * @data {Object} Controller object with CRUD operations for areas
 */
class AreaController {
    /**
     * @description Create a new area
     * @data {Object} req - Express request object
     * @data {Object} res - Express response object
     */
    static async createArea(req, res) {
        try {
            const { name } = req.body;

            // Validate required fields
            if (!name || name.trim() === '') {
                return res.status(400).json({
                    success: false,
                    status: 'error',
                    message: 'Area name is required'
                });
            }

            // Check if area name already exists
            const nameExists = await Area.nameExists(name.trim());
            if (nameExists) {
                return res.status(409).json({
                    success: false,
                    status: 'error',
                    message: 'Area with this name already exists'
                });
            }

            // Create the area
            const newArea = await Area.create({ name: name.trim() });

            res.status(201).json({
                success: true,
                status: 'success',
                message: 'Area created successfully',
                data: {
                    area: newArea
                }
            });

        } catch (error) {
            console.error('Error creating area:', error);
            res.status(500).json({
                success: false,
                status: 'error',
                message: 'Internal server error while creating area',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    /**
     * @description Get all areas with optional pagination and search
     * @data {Object} req - Express request object
     * @data {Object} res - Express response object
     */
    static async getAllAreas(req, res) {
        try {
            const {
                page = 1,
                limit = 10,
                search = '',
                include_stats = 'false'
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

            let result;

            if (include_stats === 'true') {
                // Get areas with statistics
                const areas = await Area.getAreasWithStats();
                result = {
                    areas,
                    pagination: {
                        currentPage: 1,
                        totalPages: 1,
                        totalItems: areas.length,
                        itemsPerPage: areas.length,
                        hasNextPage: false,
                        hasPrevPage: false
                    }
                };
            } else {
                // Get areas with pagination
                result = await Area.findAll({
                    page: pageNum,
                    limit: limitNum,
                    search: search.trim()
                });
            }

            res.status(200).json({
                success: true,
                status: 'success',
                message: 'Areas retrieved successfully',
                data: result.areas,
                pagination: result.pagination
            });

        } catch (error) {
            console.error('Error getting areas:', error);
            res.status(500).json({
                success: false,
                status: 'error',
                message: 'Internal server error while retrieving areas',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    /**
     * @description Get a single area by ID
     * @data {Object} req - Express request object
     * @data {Object} res - Express response object
     */
    static async getAreaById(req, res) {
        try {
            const { id } = req.params;

            // Validate ID parameter
            const areaId = parseInt(id, 10);
            if (isNaN(areaId) || areaId < 1) {
                return res.status(400).json({
                    success: false,
                    status: 'error',
                    message: 'Invalid area ID'
                });
            }

            const area = await Area.findById(areaId);

            if (!area) {
                return res.status(404).json({
                    success: false,
                    status: 'error',
                    message: 'Area not found'
                });
            }

            res.status(200).json({
                success: true,
                status: 'success',
                message: 'Area retrieved successfully',
                data: area
            });

        } catch (error) {
            console.error('Error getting area by ID:', error);
            res.status(500).json({
                success: false,
                status: 'error',
                message: 'Internal server error while retrieving area',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    /**
     * @description Get a single area by slug
     * @data {Object} req - Express request object
     * @data {Object} res - Express response object
     */
    static async getAreaBySlug(req, res) {
        try {
            const { slug } = req.params;

            // Validate slug parameter
            if (!slug || slug.trim() === '') {
                return res.status(400).json({
                    success: false,
                    status: 'error',
                    message: 'Area slug is required'
                });
            }

            const area = await Area.findBySlug(slug.trim());

            if (!area) {
                return res.status(404).json({
                    success: false,
                    status: 'error',
                    message: 'Area not found'
                });
            }

            res.status(200).json({
                success: true,
                status: 'success',
                message: 'Area retrieved successfully',
                data: area
            });

        } catch (error) {
            console.error('Error getting area by slug:', error);
            res.status(500).json({
                success: false,
                status: 'error',
                message: 'Internal server error while retrieving area',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    /**
     * @description Update an existing area
     * @data {Object} req - Express request object
     * @data {Object} res - Express response object
     */
    static async updateArea(req, res) {
        try {
            const { id } = req.params;
            const { name } = req.body;

            // Validate ID parameter
            const areaId = parseInt(id, 10);
            if (isNaN(areaId) || areaId < 1) {
                return res.status(400).json({
                    success: false,
                    status: 'error',
                    message: 'Invalid area ID'
                });
            }

            // Validate required fields
            if (!name || name.trim() === '') {
                return res.status(400).json({
                    success: false,
                    status: 'error',
                    message: 'Area name is required'
                });
            }

            // Check if area exists
            const existingArea = await Area.findById(areaId);
            if (!existingArea) {
                return res.status(404).json({
                    success: false,
                    status: 'error',
                    message: 'Area not found'
                });
            }

            // Check if new name already exists (excluding current area)
            const nameExists = await Area.nameExists(name.trim(), areaId);
            if (nameExists) {
                return res.status(409).json({
                    success: false,
                    status: 'error',
                    message: 'Area with this name already exists'
                });
            }

            // Update the area
            const updatedArea = await Area.update(areaId, { name: name.trim() });

            res.status(200).json({
                success: true,
                status: 'success',
                message: 'Area updated successfully',
            });

        } catch (error) {
            console.error('Error updating area:', error);
            res.status(500).json({
                success: false,
                status: 'error',
                message: 'Internal server error while updating area',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    /**
     * @description Delete an area
     * @data {Object} req - Express request object
     * @data {Object} res - Express response object
     */
    static async deleteArea(req, res) {
        try {
            const { id } = req.params;

            // Validate ID parameter
            const areaId = parseInt(id, 10);
            if (isNaN(areaId) || areaId < 1) {
                return res.status(400).json({
                    success: false,
                    status: 'error',
                    message: 'Invalid area ID'
                });
            }

            // Check if area exists
            const existingArea = await Area.findById(areaId);
            if (!existingArea) {
                return res.status(404).json({
                    success: false,
                    status: 'error',
                    message: 'Area not found'
                });
            }

            // Delete the area
            const deletedArea = await Area.delete(areaId);

            res.status(200).json({
                success: true,
                status: 'success',
                message: 'Area deleted successfully',
            });

        } catch (error) {
            console.error('Error deleting area:', error);
            
            if (error.message.includes('Cannot delete area that has properties')) {
                return res.status(409).json({
                    success: false,
                    status: 'error',
                    message: 'Cannot delete area that has properties associated with it'
                });
            }

            res.status(500).json({
                success: false,
                status: 'error',
                message: 'Internal server error while deleting area',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    /**
     * @description Get area statistics
     * @data {Object} req - Express request object
     * @data {Object} res - Express response object
     */
    static async getAreaStats(req, res) {
        try {
            const areas = await Area.getAreasWithStats();

            const stats = {
                totalAreas: areas.length,
                totalProperties: areas.reduce((sum, area) => sum + parseInt(area.total_properties || 0), 0),
                activeProperties: areas.reduce((sum, area) => sum + parseInt(area.active_properties || 0), 0),
                areasWithProperties: areas.filter(area => parseInt(area.total_properties || 0) > 0).length,
                areasWithoutProperties: areas.filter(area => parseInt(area.total_properties || 0) === 0).length
            };

            res.status(200).json({
                success: true,
                status: 'success',
                message: 'Area statistics retrieved successfully',
                data: {
                    stats,
                    areas
                }
            });

        } catch (error) {
            console.error('Error getting area statistics:', error);
            res.status(500).json({
                success: false,
                status: 'error',
                message: 'Internal server error while retrieving area statistics',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    /**
     * @description Bulk create areas
     * @data {Object} req - Express request object
     * @data {Object} res - Express response object
     */
    static async bulkCreateAreas(req, res) {
        try {
            const { areas } = req.body;

            if (!Array.isArray(areas) || areas.length === 0) {
                return res.status(400).json({
                    success: false,
                    status: 'error',
                    message: 'Areas array is required and must not be empty'
                });
            }

            if (areas.length > 20) {
                return res.status(400).json({
                    success: false,
                    status: 'error',
                    message: 'Cannot create more than 20 areas at once'
                });
            }

            const results = {
                created: [],
                failed: [],
                duplicates: []
            };

            for (const areaData of areas) {
                try {
                    const { name } = areaData;

                    if (!name || name.trim() === '') {
                        results.failed.push({
                            name: name || 'undefined',
                            error: 'Area name is required'
                        });
                        continue;
                    }

                    // Check if area name already exists
                    const nameExists = await Area.nameExists(name.trim());
                    if (nameExists) {
                        results.duplicates.push({
                            name: name.trim(),
                            error: 'Area already exists'
                        });
                        continue;
                    }

                    // Create the area
                    const newArea = await Area.create({ name: name.trim() });
                    results.created.push(newArea);

                } catch (error) {
                    results.failed.push({
                        name: areaData.name || 'undefined',
                        error: error.message
                    });
                }
            }

            const statusCode = results.created.length > 0 ? 201 : 400;
            const message = results.created.length > 0 
                ? `Bulk area creation completed. Created: ${results.created.length}, Failed: ${results.failed.length}, Duplicates: ${results.duplicates.length}`
                : 'No areas were created';

            res.status(statusCode).json({
                status: results.created.length > 0 ? true : false,
                status: results.created.length > 0 ? 'success' : 'error',
                message,
                data: results
            });

        } catch (error) {
            console.error('Error in bulk create areas:', error);
            res.status(500).json({
                success: false,
                status: 'error',
                message: 'Internal server error while bulk creating areas',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }
}

export default AreaController;