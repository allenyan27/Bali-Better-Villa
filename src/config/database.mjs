import { neon } from '@neondatabase/serverless';
import dotenv from 'dotenv';

// Load environment variables first
dotenv.config();

// Check if DATABASE_URL exists
if (!process.env.DATABASE_URL) {
    console.error('❌ DATABASE_URL environment variable is not set');
    console.error('📝 Please check your .env file and make sure DATABASE_URL is configured');
    console.error('💡 Example: DATABASE_URL=postgresql://user:pass@host/db');
    process.exit(1);
}

/**
 * @description Neon serverless database connection
 * @data {Function} SQL query function optimized for serverless environments
 */
const sql = neon(process.env.DATABASE_URL);

/**
 * @description Test database connection
 * @data {Promise<boolean>} Returns true if connection successful
 */
const testConnection = async () => {
    try {
        const result = await sql`SELECT NOW() as current_time, version() as pg_version`;
        console.log('✅ Neon database connected successfully');
        console.log('📅 Server Time:', result[0].current_time);
        console.log('🗄️  PostgreSQL Version:', result[0].pg_version.split(' ')[0]);
        return true;
    } catch (error) {
        console.error('❌ Neon database connection failed:', error.message);
        return false;
    }
};

/**
 * @description Execute a database query using Neon serverless with proper method
 * @data {string} text - SQL query string with $1, $2, etc. placeholders
 * @data {Array} params - Query parameter values
 */
const query = async (text, params = []) => {
    const start = Date.now();
    try {
        // Use sql.query() method for conventional parameterized queries
        const result = await sql.query(text, params);
        const duration = Date.now() - start;
        
        if (process.env.NODE_ENV === 'development') {
            console.log('🔍 Neon Query executed:', {
                text: text.substring(0, 100) + (text.length > 100 ? '...' : ''),
                duration: `${duration}ms`,
                rows: result.length
            });
        }
        
        return {
            rows: result,
            rowCount: result.length
        };
    } catch (error) {
        console.error('❌ Neon Query error:', error.message);
        throw error;
    }
};

/**
 * @description Execute raw SQL with Neon template literals (recommended for new code)
 * @data {TemplateStringsArray} strings - SQL template strings
 * @data {Array} values - Template literal values
 */
const executeSQL = sql;

/**
 * @description Execute SQL using template literals (alternative method)
 * @data {string} queryText - SQL query as string
 * @data {Array} values - Values to interpolate
 */
const sqlTemplate = async (queryText, values = []) => {
    const start = Date.now();
    try {
        let result;
        
        if (values.length === 0) {
            // No parameters - use template literal directly
            result = await sql([queryText]);
        } else {
            // With parameters - build template literal
            const queryParts = queryText.split(/\$\d+/);
            let templateResult = queryParts[0];
            
            for (let i = 0; i < values.length; i++) {
                const value = values[i];
                templateResult += `${value}${queryParts[i + 1] || ''}`;
            }
            
            result = await sql([templateResult]);
        }
        
        const duration = Date.now() - start;
        
        if (process.env.NODE_ENV === 'development') {
            console.log('🔍 Neon Template Query executed:', {
                text: queryText.substring(0, 100) + (queryText.length > 100 ? '...' : ''),
                duration: `${duration}ms`,
                rows: result.length
            });
        }
        
        return {
            rows: result,
            rowCount: result.length
        };
    } catch (error) {
        console.error('❌ Neon Template Query error:', error.message);
        throw error;
    }
};

/**
 * @description Get a mock client for compatibility (Neon doesn't use traditional clients)
 * @data {Promise<Object>} Mock client object
 */
const getClient = async () => {
    return {
        query: query,
        release: () => {}, // No-op for Neon
    };
};

/**
 * @description Close database connection (no-op for Neon serverless)
 * @data {Promise<void>} Void promise
 */
const closePool = async () => {
    console.log('📪 Neon serverless connection closed (automatic)');
};

// Export both the raw SQL function and compatibility functions
export {
    sql,
    executeSQL,
    query,
    sqlTemplate,
    getClient,
    testConnection,
    closePool
};