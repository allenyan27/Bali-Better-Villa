/**
 * @description Global error handling middleware for Express application
 * @data {Error} err - Error object
 * @data {Request} req - Express request object
 * @data {Response} res - Express response object
 * @data {NextFunction} next - Express next function
 */
const errorHandler = (err, req, res, next) => {
    let error = { ...err };
    error.message = err.message;

    // Log error in development
    if (process.env.NODE_ENV === 'development') {
        console.error('🔥 Error Details:', {
            name: err.name,
            message: err.message,
            stack: err.stack,
            url: req.originalUrl,
            method: req.method,
            ip: req.ip,
            timestamp: new Date().toISOString()
        });
    }

    // PostgreSQL error handling
    if (err.code) {
        switch (err.code) {
            case '23505':
                // Unique violation
                error.message = 'Duplicate field value entered';
                error.statusCode = 400;
                break;
            case '23503':
                // Foreign key violation
                error.message = 'Invalid reference to related resource';
                error.statusCode = 400;
                break;
            case '23502':
                // Not null violation
                error.message = 'Required field is missing';
                error.statusCode = 400;
                break;
            case '42703':
                // Undefined column
                error.message = 'Invalid field specified';
                error.statusCode = 400;
                break;
            default:
                error.message = 'Database error occurred';
                error.statusCode = 500;
        }
    }

    // Validation error
    if (err.name === 'ValidationError') {
        const message = Object.values(err.details || {}).map(val => val.message).join(', ');
        error.message = `Validation Error: ${message}`;
        error.statusCode = 400;
    }

    // JWT errors
    if (err.name === 'JsonWebTokenError') {
        error.message = 'Invalid token';
        error.statusCode = 401;
    }

    if (err.name === 'TokenExpiredError') {
        error.message = 'Token expired';
        error.statusCode = 401;
    }

    // Cast error (invalid ObjectId, etc.)
    if (err.name === 'CastError') {
        error.message = 'Invalid resource ID format';
        error.statusCode = 400;
    }

    // Set default values
    const statusCode = error.statusCode || err.statusCode || 500;
    const message = error.message || 'Internal Server Error';

    // Response object
    const errorResponse = {
        status: 'error',
        message: message,
        ...(process.env.NODE_ENV === 'development' && {
            stack: err.stack,
            error: err
        })
    };

    res.status(statusCode).json(errorResponse);
};

/**
 * @description Create a custom error with status code
 * @data {string} message - Error message
 * @data {number} statusCode - HTTP status code
 */
class AppError extends Error {
    constructor(message, statusCode) {
        super(message);
        this.statusCode = statusCode;
        this.status = `${statusCode}`.startsWith('4') ? 'fail' : 'error';
        this.isOperational = true;

        Error.captureStackTrace(this, this.constructor);
    }
}

/**
 * @description Async error handler wrapper
 * @data {Function} fn - Async function to wrap
 */
const catchAsync = (fn) => {
    return (req, res, next) => {
        fn(req, res, next).catch(next);
    };
};

export {
    errorHandler,
    AppError,
    catchAsync
};