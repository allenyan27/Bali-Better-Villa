import express from 'express';

// Import route modules
import areaRoutes from './areas.mjs';
import propertyRoutes from './properties.mjs';
import galleryRoutes from './galleries.mjs';
import bookingRoutes from './bookings.mjs';
// import invoiceRoutes from './invoices.mjs';

const router = express.Router();

/**
 * @description Main API router that combines all route modules
 * @data {Router} Express router instance with all API routes
 */

// API welcome endpoint
router.get('/', (req, res) => {
    res.status(200).json({
        status: 'success',
        message: 'Welcome to Property Management System API',
        version: '1.0.0',
        documentation: '/api/docs',
        endpoints: {
            areas: {
                path: '/api/areas',
                methods: ['GET', 'POST', 'PUT', 'DELETE'],
                description: 'Manage property areas/locations'
            },
            properties: {
                path: '/api/properties',
                methods: ['GET', 'POST', 'PUT', 'DELETE'],
                description: 'Manage properties and their details'
            },
            galleries: {
                path: '/api/galleries',
                methods: ['GET', 'POST', 'PUT', 'DELETE'],
                description: 'Manage property image galleries'
            },
            bookings: {
                path: '/api/bookings',
                methods: ['GET', 'POST', 'PUT', 'DELETE'],
                description: 'Manage property bookings and reservations'
            },
            invoices: {
                path: '/api/invoices',
                methods: ['GET', 'POST', 'PUT', 'DELETE'],
                description: 'Manage booking invoices and billing'
            }
        }
    });
});

// Mount route modules
router.use('/areas', areaRoutes);
router.use('/properties', propertyRoutes);
router.use('/galleries', galleryRoutes);
router.use('/bookings', bookingRoutes);
// router.use('/invoices', invoiceRoutes);

export default router;