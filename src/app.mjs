import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';

// Import routes
import routes from './routes/index.mjs';

// Import middleware
import { errorHandler } from './middleware/errorHandler.mjs';

const app = express();

/**
 * @description Configure Express application with middleware and routes
 * @data {Object} Express application instance
 */

// Security middleware
app.use(helmet({
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: "cross-origin" }
}));

// CORS configuration
app.use(cors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true
}));

// Logging middleware
if (process.env.NODE_ENV === 'development') {
    app.use(morgan('dev'));
} else {
    app.use(morgan('combined'));
}

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Static files (if needed for uploaded images)
app.use('/uploads', express.static('uploads'));

/**
 * @description Health check endpoint
 * @data {Object} Health status response
 */
app.get('/health', (req, res) => {
    res.status(200).json({
        status: 'success',
        message: 'Property Management System API is running',
        timestamp: new Date().toISOString(),
        environment: process.env.NODE_ENV || 'development'
    });
});

/**
 * @description API documentation endpoint
 * @data {Object} API documentation response
 */
app.get('/api/docs', (req, res) => {
    res.status(200).json({
        status: 'success',
        message: 'Property Management System API Documentation',
        version: '1.0.0',
        endpoints: {
            areas: '/api/areas',
            properties: '/api/properties',
            galleries: '/api/galleries',
            bookings: '/api/bookings',
            invoices: '/api/invoices'
        },
        methods: ['GET', 'POST', 'PUT', 'DELETE'],
        authentication: 'JWT Bearer Token (where required)'
    });
});

// API routes
app.use('/api', routes);

/**
 * @description Handle 404 errors for undefined routes
 * @data {Object} Error response for not found routes
 */
app.use('*', (req, res) => {
    res.status(404).json({
        status: 'error',
        message: `Route ${req.originalUrl} not found`,
        availableRoutes: [
            '/api/areas',
            '/api/properties', 
            '/api/galleries',
            '/api/bookings',
            '/api/invoices'
        ]
    });
});

// Global error handling middleware
app.use(errorHandler);

export default app;