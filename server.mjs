import dotenv from 'dotenv';
import app from './src/app.mjs';
import { testConnection } from './src/config/database.mjs';

dotenv.config();

const PORT = process.env.PORT || 3000;

/**
 * @description Start the Express server
 * @data {number} PORT - Server port number
 */
const startServer = async () => {
    try {
        // Test database connection
        const dbConnected = await testConnection();
        if (!dbConnected) {
            console.error('❌ Failed to connect to database. Exiting...');
            process.exit(1);
        }

        // Start server
        app.listen(PORT, () => {
            console.log(`🚀 Server running on port ${PORT}`);
            console.log(`📍 Environment: ${process.env.NODE_ENV || 'development'}`);
            console.log(`🔗 Local: http://localhost:${PORT}`);
            
            if (process.env.NODE_ENV === 'development') {
                console.log(`📚 API Documentation: http://localhost:${PORT}/api/docs`);
            }
        });

    } catch (error) {
        console.error('❌ Failed to start server:', error.message);
        process.exit(1);
    }
};

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
    console.error('🔥 Unhandled Promise Rejection:', err);
    process.exit(1);
});

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
    console.error('🔥 Uncaught Exception:', err);
    process.exit(1);
});

startServer();