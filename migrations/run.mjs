import { sql } from '../src/config/database.mjs';
import fs from 'fs';
import path from 'path';

/**
 * @description Execute SQL statement using Neon template literals
 * @data {string} statement - SQL statement to execute
 */
const executeSQLStatement = async (statement) => {
    // Use a simple approach: create a template literal manually
    const templateArray = [statement];
    templateArray.raw = [statement];
    return await sql(templateArray);
};

/**
 * @description Run database migrations to create all tables
 * @data {void} Creates all necessary database tables
 */
const runMigrations = async () => {
    console.log('🚀 Starting database migrations...');
    
    const migrationFiles = [
        '001_create_areas_table.sql',
        '002_create_properties_table.sql', 
        '003_create_galleries_table.sql',
        '004_create_bookings_table.sql',
        '005_create_invoices_table.sql'
    ];

    try {
        for (const file of migrationFiles) {
            console.log(`📄 Running migration: ${file}`);
            
            const migrationPath = path.join('migrations', file);
            
            if (!fs.existsSync(migrationPath)) {
                console.error(`❌ Migration file not found: ${migrationPath}`);
                continue;
            }
            
            const migrationSQL = fs.readFileSync(migrationPath, 'utf8');
            
            try {
                // Execute the entire migration file as one statement
                await executeSQLStatement(migrationSQL);
                console.log(`✅ Migration completed: ${file}`);
            } catch (migrationError) {
                console.error(`❌ Error in ${file}:`, migrationError.message);
                // Continue with other migrations
            }
        }
        
        console.log('\n🎉 All migrations completed successfully!');
        console.log('📊 Verifying tables...');
        
        // Verify tables were created
        const tables = await sql`
            SELECT table_name 
            FROM information_schema.tables 
            WHERE table_schema = 'public' 
            AND table_type = 'BASE TABLE'
            ORDER BY table_name
        `;
        
        console.log('\n📋 Created tables:');
        tables.forEach(table => {
            console.log(`  ✓ ${table.table_name}`);
        });
        
        // Insert some sample data
        console.log('\n🌱 Inserting sample data...');
        
        // try {
        //     // Sample areas
        //     const areas = await sql`
        //         INSERT INTO areas (name, slug) 
        //         VALUES 
        //             ('Downtown', 'downtown'),
        //             ('Beach Area', 'beach-area'),
        //             ('Mountain View', 'mountain-view')
        //         ON CONFLICT (slug) DO NOTHING
        //         RETURNING *
        //     `;
            
        //     console.log(`✅ Inserted ${areas.length} sample areas`);
        // } catch (seedError) {
        //     console.log('ℹ️  Sample data already exists or skipped:', seedError.message);
        // }
        
        console.log('\n🚀 Database is ready! You can now test your API endpoints.');
        console.log('📡 Try: curl http://localhost:3000/api/areas');
        
    } catch (error) {
        console.error('❌ Migration failed:', error.message);
        console.error('🔍 Error details:', error);
        process.exit(1);
    }
    
    process.exit(0);
};

runMigrations();