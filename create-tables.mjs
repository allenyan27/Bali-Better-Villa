import { sql } from './src/config/database.mjs';

/**
 * @description Create all database tables using individual SQL statements
 * @data {void} Creates all necessary database tables
 */
const createTables = async () => {
    console.log('🚀 Creating database tables...');

    try {
        // 1. Create update function first
        console.log('📄 Creating update function...');
        await sql`
            CREATE OR REPLACE FUNCTION update_updated_at_column()
            RETURNS TRIGGER AS $$
            BEGIN
                NEW.updated_at = CURRENT_TIMESTAMP;
                RETURN NEW;
            END;
            $$ language 'plpgsql'
        `;
        console.log('✅ Update function created');

        // 2. Create areas table
        console.log('📄 Creating areas table...');
        await sql`
            CREATE TABLE IF NOT EXISTS areas (
                id SERIAL PRIMARY KEY,
                name VARCHAR(255) NOT NULL,
                slug VARCHAR(255) NOT NULL UNIQUE,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
            )
        `;
        
        await sql`CREATE INDEX IF NOT EXISTS idx_areas_slug ON areas(slug)`;
        
        await sql`
            CREATE TRIGGER update_areas_updated_at 
                BEFORE UPDATE ON areas 
                FOR EACH ROW 
                EXECUTE FUNCTION update_updated_at_column()
        `;
        console.log('✅ Areas table created');

        // 3. Create properties table
        console.log('📄 Creating properties table...');
        await sql`
            CREATE TABLE IF NOT EXISTS properties (
                id SERIAL PRIMARY KEY,
                name VARCHAR(255) NOT NULL,
                slug VARCHAR(255) NOT NULL UNIQUE,
                description JSONB,
                meta_title VARCHAR(255),
                meta_description TEXT,
                image VARCHAR(500),
                max_guest INTEGER NOT NULL DEFAULT 1,
                area_id INTEGER NOT NULL,
                bedroom INTEGER NOT NULL DEFAULT 1,
                bathroom INTEGER NOT NULL DEFAULT 1,
                amenities TEXT[],
                is_active BOOLEAN DEFAULT true,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
                
                CONSTRAINT fk_properties_area_id 
                    FOREIGN KEY (area_id) 
                    REFERENCES areas(id) 
                    ON DELETE CASCADE
            )
        `;
        
        await sql`CREATE INDEX IF NOT EXISTS idx_properties_slug ON properties(slug)`;
        await sql`CREATE INDEX IF NOT EXISTS idx_properties_area_id ON properties(area_id)`;
        await sql`CREATE INDEX IF NOT EXISTS idx_properties_is_active ON properties(is_active)`;
        
        await sql`
            CREATE TRIGGER update_properties_updated_at 
                BEFORE UPDATE ON properties 
                FOR EACH ROW 
                EXECUTE FUNCTION update_updated_at_column()
        `;
        console.log('✅ Properties table created');

        // 4. Create galleries table
        console.log('📄 Creating galleries table...');
        await sql`
            CREATE TABLE IF NOT EXISTS galleries (
                id SERIAL PRIMARY KEY,
                property_id INTEGER NOT NULL,
                image VARCHAR(500) NOT NULL,
                display_order INTEGER NOT NULL DEFAULT 0,
                alt_text VARCHAR(255),
                is_active BOOLEAN DEFAULT true,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
                
                CONSTRAINT fk_galleries_property_id 
                    FOREIGN KEY (property_id) 
                    REFERENCES properties(id) 
                    ON DELETE CASCADE
            )
        `;
        
        await sql`CREATE INDEX IF NOT EXISTS idx_galleries_property_id ON galleries(property_id)`;
        await sql`CREATE INDEX IF NOT EXISTS idx_galleries_display_order ON galleries(display_order)`;
        
        await sql`
            CREATE TRIGGER update_galleries_updated_at 
                BEFORE UPDATE ON galleries 
                FOR EACH ROW 
                EXECUTE FUNCTION update_updated_at_column()
        `;
        console.log('✅ Galleries table created');

        // 5. Create bookings table
        console.log('📄 Creating bookings table...');
        await sql`
            CREATE TABLE IF NOT EXISTS bookings (
                id SERIAL PRIMARY KEY,
                booking_id VARCHAR(20) NOT NULL UNIQUE,
                property_id INTEGER NOT NULL,
                start_date DATE NOT NULL,
                end_date DATE NOT NULL,
                nights INTEGER NOT NULL,
                first_name VARCHAR(100) NOT NULL,
                last_name VARCHAR(100) NOT NULL,
                email VARCHAR(255),
                phone VARCHAR(20),
                adults INTEGER NOT NULL DEFAULT 1,
                children INTEGER NOT NULL DEFAULT 0,
                message TEXT,
                status VARCHAR(20) NOT NULL DEFAULT 'Pending',
                total_amount DECIMAL(10,2),
                currency VARCHAR(3) DEFAULT 'USD',
                special_requests TEXT,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
                
                CONSTRAINT fk_bookings_property_id 
                    FOREIGN KEY (property_id) 
                    REFERENCES properties(id) 
                    ON DELETE CASCADE,
                    
                CONSTRAINT chk_bookings_status 
                    CHECK (status IN ('Pending', 'Confirmed', 'Approved', 'Canceled', 'Completed')),
                    
                CONSTRAINT chk_bookings_dates 
                    CHECK (end_date > start_date),
                    
                CONSTRAINT chk_bookings_guests 
                    CHECK (adults > 0 AND children >= 0)
            )
        `;
        
        await sql`CREATE INDEX IF NOT EXISTS idx_bookings_booking_id ON bookings(booking_id)`;
        await sql`CREATE INDEX IF NOT EXISTS idx_bookings_property_id ON bookings(property_id)`;
        await sql`CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status)`;
        
        await sql`
            CREATE TRIGGER update_bookings_updated_at 
                BEFORE UPDATE ON bookings 
                FOR EACH ROW 
                EXECUTE FUNCTION update_updated_at_column()
        `;
        console.log('✅ Bookings table created');

        // 6. Create invoices table
        console.log('📄 Creating invoices table...');
        await sql`
            CREATE TABLE IF NOT EXISTS invoices (
                id SERIAL PRIMARY KEY,
                invoice_number VARCHAR(50) NOT NULL UNIQUE,
                booking_id INTEGER NOT NULL,
                subtotal DECIMAL(10,2) NOT NULL DEFAULT 0.00,
                tax_amount DECIMAL(10,2) NOT NULL DEFAULT 0.00,
                tax_rate DECIMAL(5,2) NOT NULL DEFAULT 0.00,
                discount_amount DECIMAL(10,2) NOT NULL DEFAULT 0.00,
                total_amount DECIMAL(10,2) NOT NULL DEFAULT 0.00,
                currency VARCHAR(3) NOT NULL DEFAULT 'USD',
                payment_status VARCHAR(20) NOT NULL DEFAULT 'Pending',
                payment_method VARCHAR(50),
                payment_date TIMESTAMP WITH TIME ZONE,
                due_date DATE,
                notes TEXT,
                invoice_date DATE NOT NULL DEFAULT CURRENT_DATE,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
                
                CONSTRAINT fk_invoices_booking_id 
                    FOREIGN KEY (booking_id) 
                    REFERENCES bookings(id) 
                    ON DELETE CASCADE,
                    
                CONSTRAINT chk_invoices_payment_status 
                    CHECK (payment_status IN ('Pending', 'Paid', 'Partially_Paid', 'Overdue', 'Canceled', 'Refunded'))
            )
        `;
        
        await sql`CREATE INDEX IF NOT EXISTS idx_invoices_invoice_number ON invoices(invoice_number)`;
        await sql`CREATE INDEX IF NOT EXISTS idx_invoices_booking_id ON invoices(booking_id)`;
        await sql`CREATE INDEX IF NOT EXISTS idx_invoices_payment_status ON invoices(payment_status)`;
        
        await sql`
            CREATE TRIGGER update_invoices_updated_at 
                BEFORE UPDATE ON invoices 
                FOR EACH ROW 
                EXECUTE FUNCTION update_updated_at_column()
        `;
        console.log('✅ Invoices table created');

                // 7. Verify tables
        console.log('\n📊 Verifying tables...');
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

        // 8. Insert sample data
        console.log('\n🌱 Inserting sample data...');
        const areas = await sql`
            INSERT INTO areas (name, slug) 
            VALUES 
                ('Downtown', 'downtown'),
                ('Beach Area', 'beach-area'),
                ('Mountain View', 'mountain-view')
            ON CONFLICT (slug) DO NOTHING
            RETURNING *
        `;
        
        console.log(`✅ Inserted ${areas.length} sample areas`);
        
        console.log('\n🎉 Database setup completed successfully!');
        console.log('🚀 You can now test your API endpoints:');
        console.log('📡 curl http://localhost:3000/api/areas');
        console.log('📡 curl http://localhost:3000/api/docs');
        
    } catch (error) {
        console.error('❌ Table creation failed:', error.message);
        console.error('🔍 Error details:', error);
        process.exit(1);
    }
    
    process.exit(0);
};

createTables();