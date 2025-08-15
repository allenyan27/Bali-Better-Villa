import { query } from '../config/database.mjs';
import { slugify } from '../utils/helpers.mjs';

/**
 * @description Property model for managing properties and their details
 * @data {Object} Property model with CRUD operations
 */
class Property {
    /**
     * @description Create a new property
     * @data {Object} propertyData - Property data object
     */
    static async create(propertyData) {
        const {
            name,
            description,
            metaTitle,
            metaDescription,
            image,
            maxGuest,
            areaId,
            bedroom,
            bathroom,
            amenities = []
        } = propertyData;

        const slug = slugify(name);

        const text = `
            INSERT INTO properties (
                name, slug, description, meta_title, meta_description, 
                image, max_guest, area_id, bedroom, bathroom, amenities
            ) 
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) 
            RETURNING *
        `;

        const values = [
            name,
            slug,
            description ? JSON.stringify(description) : null,
            metaTitle,
            metaDescription,
            image,
            maxGuest,
            areaId,
            bedroom,
            bathroom,
            amenities
        ];

        const result = await query(text, values);
        return result.rows[0];
    }

    /**
     * @description Get all properties with optional filters and pagination
     * @data {Object} options - Query options (page, limit, search, areaId, etc.)
     */
    static async findAll(options = {}) {
        const {
            page = 1,
            limit = 10,
            search = '',
            areaId = null,
            minGuest = null,
            maxGuest = null,
            bedroom = null,
            bathroom = null,
            amenities = [],
            isActive = true
        } = options;

        const offset = (page - 1) * limit;
        const conditions = [];
        const values = [];
        let paramCount = 1;

        // Build WHERE conditions
        if (isActive !== null) {
            conditions.push(`p.is_active = $${paramCount}`);
            values.push(isActive);
            paramCount++;
        }

        if (search) {
            conditions.push(`(p.name ILIKE $${paramCount} OR p.meta_description ILIKE $${paramCount})`);
            values.push(`%${search}%`);
            paramCount++;
        }

        if (areaId) {
            conditions.push(`p.area_id = $${paramCount}`);
            values.push(areaId);
            paramCount++;
        }

        if (minGuest) {
            conditions.push(`p.max_guest >= $${paramCount}`);
            values.push(minGuest);
            paramCount++;
        }

        if (maxGuest) {
            conditions.push(`p.max_guest <= $${paramCount}`);
            values.push(maxGuest);
            paramCount++;
        }

        if (bedroom) {
            conditions.push(`p.bedroom >= $${paramCount}`);
            values.push(bedroom);
            paramCount++;
        }

        if (bathroom) {
            conditions.push(`p.bathroom >= $${paramCount}`);
            values.push(bathroom);
            paramCount++;
        }

        if (amenities.length > 0) {
            conditions.push(`p.amenities @> $${paramCount}`);
            values.push(amenities);
            paramCount++;
        }

        const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

        // Get total count
        const countText = `
            SELECT COUNT(*) 
            FROM properties p 
            LEFT JOIN areas a ON p.area_id = a.id 
            ${whereClause}
        `;
        const countResult = await query(countText, values);
        const total = parseInt(countResult.rows[0].count);

        // Get properties with area information
        const text = `
            SELECT 
                p.id, p.name, p.slug, p.meta_title, p.meta_description, p.image, 
                p.max_guest, p.area_id, p.bedroom, p.bathroom, p.amenities, 
                p.is_active, p.created_at, p.updated_at,
                a.name as area_name,
                a.slug as area_slug,
                (
                    SELECT json_agg(
                        json_build_object(
                            'id', g.id,
                            'image', g.image,
                            'display_order', g.display_order,
                            'alt_text', g.alt_text
                        ) ORDER BY g.display_order
                    )
                    FROM galleries g 
                    WHERE g.property_id = p.id AND g.is_active = true
                ) as gallery_images
            FROM properties p
            LEFT JOIN areas a ON p.area_id = a.id
            ${whereClause}
            ORDER BY p.created_at DESC 
            LIMIT $${paramCount} OFFSET $${paramCount + 1}
        `;

        values.push(limit, offset);
        const result = await query(text, values);

        return {
            properties: result.rows.map(row => ({
                ...row,
                gallery_images: row.gallery_images || []
            })),
            pagination: {
                currentPage: page,
                totalPages: Math.ceil(total / limit),
                totalItems: total,
                itemsPerPage: limit,
                hasNextPage: page < Math.ceil(total / limit),
                hasPrevPage: page > 1
            }
        };
    }

    /**
     * @description Find property by ID with full details
     * @data {number} id - Property ID
     */
    static async findById(id) {
        const text = `
            SELECT 
                p.*,
                a.name as area_name,
                a.slug as area_slug,
                (
                    SELECT json_agg(
                        json_build_object(
                            'id', g.id,
                            'image', g.image,
                            'display_order', g.display_order,
                            'alt_text', g.alt_text
                        ) ORDER BY g.display_order
                    )
                    FROM galleries g 
                    WHERE g.property_id = p.id AND g.is_active = true
                ) as gallery_images
            FROM properties p
            LEFT JOIN areas a ON p.area_id = a.id
            WHERE p.id = $1
        `;

        const result = await query(text, [id]);
        if (result.rows.length === 0) return null;

        const property = result.rows[0];
        return {
            ...property,
            gallery_images: property.gallery_images || []
        };
    }

    /**
     * @description Find property by slug with full details
     * @data {string} slug - Property slug
     */
    static async findBySlug(slug) {
        const text = `
            SELECT 
                p.*,
                a.name as area_name,
                a.slug as area_slug,
                (
                    SELECT json_agg(
                        json_build_object(
                            'id', g.id,
                            'image', g.image,
                            'display_order', g.display_order,
                            'alt_text', g.alt_text
                        ) ORDER BY g.display_order
                    )
                    FROM galleries g 
                    WHERE g.property_id = p.id AND g.is_active = true
                ) as gallery_images
            FROM properties p
            LEFT JOIN areas a ON p.area_id = a.id
            WHERE p.slug = $1 AND p.is_active = true
        `;

        const result = await query(text, [slug]);
        if (result.rows.length === 0) return null;

        const property = result.rows[0];
        return {
            ...property,
            gallery_images: property.gallery_images || []
        };
    }

    /**
     * @description Update property by ID
     * @data {number} id - Property ID
     * @data {Object} updateData - Data to update
     */
    static async update(id, updateData) {
        const {
            name,
            description,
            metaTitle,
            metaDescription,
            image,
            maxGuest,
            areaId,
            bedroom,
            bathroom,
            amenities,
            isActive
        } = updateData;

        const updates = [];
        const values = [];
        let paramCount = 1;

        if (name !== undefined) {
            updates.push(`name = $${paramCount}`);
            values.push(name);
            paramCount++;
            
            updates.push(`slug = $${paramCount}`);
            values.push(slugify(name));
            paramCount++;
        }

        if (description !== undefined) {
            updates.push(`description = $${paramCount}`);
            values.push(description ? JSON.stringify(description) : null);
            paramCount++;
        }

        if (metaTitle !== undefined) {
            updates.push(`meta_title = $${paramCount}`);
            values.push(metaTitle);
            paramCount++;
        }

        if (metaDescription !== undefined) {
            updates.push(`meta_description = $${paramCount}`);
            values.push(metaDescription);
            paramCount++;
        }

        if (image !== undefined) {
            updates.push(`image = $${paramCount}`);
            values.push(image);
            paramCount++;
        }

        if (maxGuest !== undefined) {
            updates.push(`max_guest = $${paramCount}`);
            values.push(maxGuest);
            paramCount++;
        }

        if (areaId !== undefined) {
            updates.push(`area_id = $${paramCount}`);
            values.push(areaId);
            paramCount++;
        }

        if (bedroom !== undefined) {
            updates.push(`bedroom = $${paramCount}`);
            values.push(bedroom);
            paramCount++;
        }

        if (bathroom !== undefined) {
            updates.push(`bathroom = $${paramCount}`);
            values.push(bathroom);
            paramCount++;
        }

        if (amenities !== undefined) {
            updates.push(`amenities = $${paramCount}`);
            values.push(amenities);
            paramCount++;
        }

        if (isActive !== undefined) {
            updates.push(`is_active = $${paramCount}`);
            values.push(isActive);
            paramCount++;
        }

        if (updates.length === 0) {
            throw new Error('No valid fields to update');
        }

        values.push(id);
        const text = `
            UPDATE properties 
            SET ${updates.join(', ')} 
            WHERE id = $${paramCount}
            RETURNING *
        `;

        const result = await query(text, values);
        return result.rows[0];
    }

    /**
     * @description Delete property by ID (soft delete by setting is_active to false)
     * @data {number} id - Property ID
     */
    static async delete(id) {
        const text = 'UPDATE properties SET is_active = false WHERE id = $1 RETURNING *';
        const result = await query(text, [id]);
        return result.rows[0];
    }

    /**
     * @description Hard delete property by ID
     * @data {number} id - Property ID
     */
    static async hardDelete(id) {
        const text = 'DELETE FROM properties WHERE id = $1 RETURNING *';
        const result = await query(text, [id]);
        return result.rows[0];
    }

    /**
     * @description Check if property slug exists
     * @data {string} name - Property name to generate slug from
     * @data {number} excludeId - ID to exclude from check (for updates)
     */
    static async slugExists(name, excludeId = null) {
        const slug = slugify(name);
        let text = 'SELECT id FROM properties WHERE slug = $1';
        const values = [slug];

        if (excludeId) {
            text += ' AND id != $2';
            values.push(excludeId);
        }

        const result = await query(text, values);
        return result.rows.length > 0;
    }

    /**
     * @description Get available properties for booking in date range
     * @data {Date} startDate - Check-in date
     * @data {Date} endDate - Check-out date
     * @data {Object} options - Additional filter options
     */
    static async getAvailableProperties(startDate, endDate, options = {}) {
        const { areaId, minGuest, amenities = [] } = options;
        
        const conditions = ['p.is_active = true'];
        const values = [startDate, endDate];
        let paramCount = 3;

        if (areaId) {
            conditions.push(`p.area_id = $${paramCount}`);
            values.push(areaId);
            paramCount++;
        }

        if (minGuest) {
            conditions.push(`p.max_guest >= $${paramCount}`);
            values.push(minGuest);
            paramCount++;
        }

        if (amenities.length > 0) {
            conditions.push(`p.amenities @> $${paramCount}`);
            values.push(amenities);
            paramCount++;
        }

        const whereClause = conditions.join(' AND ');

        const text = `
            SELECT 
                p.*,
                a.name as area_name,
                a.slug as area_slug
            FROM properties p
            LEFT JOIN areas a ON p.area_id = a.id
            WHERE ${whereClause}
            AND p.id NOT IN (
                SELECT DISTINCT b.property_id 
                FROM bookings b 
                WHERE b.status IN ('Confirmed', 'Approved')
                AND (
                    (b.start_date <= $1 AND b.end_date > $1) OR
                    (b.start_date < $2 AND b.end_date >= $2) OR
                    (b.start_date >= $1 AND b.end_date <= $2)
                )
            )
            ORDER BY p.name
        `;

        const result = await query(text, values);
        return result.rows.map(row => ({
            ...row,
            description: row.description ? JSON.parse(row.description) : null
        }));
    }
}

export default Property;