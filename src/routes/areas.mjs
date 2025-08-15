import express from 'express';
import AreaController from '../controllers/areaController.mjs';
import { validateArea, validateAreaUpdate, validateBulkAreas } from '../middleware/validation.mjs';

const router = express.Router();

/**
 * @description Area routes configuration for property management system
 * @data {Object} Express router with all area-related endpoints
 */

/**
 * @description Get all areas with optional pagination, search, and statistics
 * @route GET /api/areas
 * @access Public
 * @data {Object} Query parameters: page, limit, search, include_stats
 */
router.get('/', AreaController.getAllAreas);

/**
 * @description Get area statistics
 * @route GET /api/areas/stats
 * @access Public
 * @data {Object} Area statistics including total areas, properties, and distribution
 */
router.get('/stats', AreaController.getAreaStats);

/**
 * @description Create a new area
 * @route POST /api/areas
 * @access Public
 * @data {Object} Request body: { name }
 */
router.post('/', validateArea, AreaController.createArea);

/**
 * @description Bulk create multiple areas
 * @route POST /api/areas/bulk
 * @access Public
 * @data {Object} Request body: { areas: [{ name }, { name }, ...] }
 */
router.post('/bulk', validateBulkAreas, AreaController.bulkCreateAreas);

/**
 * @description Get area by ID
 * @route GET /api/areas/:id
 * @access Public
 * @data {Object} URL parameter: id (integer)
 */
router.get('/:id(\\d+)', AreaController.getAreaById);

/**
 * @description Get area by slug
 * @route GET /api/areas/slug/:slug
 * @access Public
 * @data {Object} URL parameter: slug (string)
 */
router.get('/slug/:slug', AreaController.getAreaBySlug);

/**
 * @description Update an area by ID
 * @route PUT /api/areas/:id
 * @access Public
 * @data {Object} URL parameter: id (integer), Request body: { name }
 */
router.put('/:id(\\d+)', validateAreaUpdate, AreaController.updateArea);

/**
 * @description Delete an area by ID
 * @route DELETE /api/areas/:id
 * @access Public
 * @data {Object} URL parameter: id (integer)
 */
router.delete('/:id(\\d+)', AreaController.deleteArea);

/**
 * @description Handle invalid routes for areas
 * @route ALL /api/areas/*
 * @access Public
 * @data {Object} Error response for undefined area routes
 */
router.all('*', (req, res) => {
    res.status(404).json({
        status: 'error',
        message: `Route ${req.originalUrl} not found`,
        availableRoutes: {
            'GET /api/areas': 'Get all areas with pagination and search',
            'GET /api/areas/stats': 'Get area statistics',
            'POST /api/areas': 'Create a new area',
            'POST /api/areas/bulk': 'Bulk create areas',
            'GET /api/areas/:id': 'Get area by ID',
            'GET /api/areas/slug/:slug': 'Get area by slug',
            'PUT /api/areas/:id': 'Update area by ID',
            'DELETE /api/areas/:id': 'Delete area by ID'
        }
    });
});

export default router;