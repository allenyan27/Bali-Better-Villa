-- Create Galleries table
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
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_galleries_property_id ON galleries(property_id);
CREATE INDEX IF NOT EXISTS idx_galleries_display_order ON galleries(display_order);
CREATE INDEX IF NOT EXISTS idx_galleries_is_active ON galleries(is_active);

-- Create unique constraint for property_id and display_order combination
CREATE UNIQUE INDEX IF NOT EXISTS idx_galleries_property_order 
    ON galleries(property_id, display_order) 
    WHERE is_active = true;

-- Create trigger for galleries table
CREATE TRIGGER update_galleries_updated_at 
    BEFORE UPDATE ON galleries 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();