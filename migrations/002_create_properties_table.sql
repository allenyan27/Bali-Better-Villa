-- Create Properties table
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
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_properties_slug ON properties(slug);
CREATE INDEX IF NOT EXISTS idx_properties_area_id ON properties(area_id);
CREATE INDEX IF NOT EXISTS idx_properties_is_active ON properties(is_active);
CREATE INDEX IF NOT EXISTS idx_properties_max_guest ON properties(max_guest);

-- Create trigger for properties table
CREATE TRIGGER update_properties_updated_at 
    BEFORE UPDATE ON properties 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();