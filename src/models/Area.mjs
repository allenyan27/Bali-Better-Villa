import { query } from '../config/database.mjs';
import { slugify } from '../utils/helpers.mjs';

/**
 * @description Area model for managing property areas/locations
 * @data {Object} Area model with CRUD operations
 */
class Area {
    /**
     * @description Create a new area
     * @data {Object} areaData - Area data object containing name
     */
    static async create(areaData) {
        const { name } = areaData;
        const slug = slugify(name);

        const text = `
            INSERT INTO areas (name, slug) 
            VALUES ($1, $2) 
            RETURNING *
        `;
        const values = [name, slug];

        const result = await query(text, values);
        return result.rows[0];
    }

    /**
     * @description Get all areas with optional pagination
     * @data {Object} options - Query options (page, limit, search)
     */
    static async findAll(options = {}) {
        const { page = 1, limit = 10, search = '' } = options;
        const offset = (page - 1) * limit;

        let whereClause = '';
        const values = [];

        if (search) {
            whereClause = 'WHERE name ILIKE $1';
            values.push(`%${search}%`);
        }

        // Get total count
        const countText = `SELECT COUNT(*) FROM areas ${whereClause}`;
        const countResult = await query(countText, values);
        const total = parseInt(countResult.rows[0].count);

        // Get areas with pagination
        const text = `
            SELECT * FROM areas 
            ${whereClause}
            ORDER BY created_at DESC 
            LIMIT $${values.length + 1} OFFSET $${values.length + 2}
        `;
        values.push(limit, offset);

        const result = await query(text, values);

        return {
            areas: result.rows,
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
     * @description Find area by ID
     * @data {number} id - Area ID
     */
    static async findById(id) {
        const text = `
            SELECT a.*, 
                   COUNT(p.id) as property_count
            FROM areas a
            LEFT JOIN properties p ON p.area_id = a.id AND p.is_active = true
            WHERE a.id = $1
            GROUP BY a.id
        `;
        const result = await query(text, [id]);
        return result.rows[0];
    }

    /**
     * @description Find area by slug
     * @data {string} slug - Area slug
     */
    static async findBySlug(slug) {
        const text = `
            SELECT a.*, 
                   COUNT(p.id) as property_count
            FROM areas a
            LEFT JOIN properties p ON p.area_id = a.id AND p.is_active = true
            WHERE a.slug = $1
            GROUP BY a.id
        `;
        const result = await query(text, [slug]);
        return result.rows[0];
    }

    /**
     * @description Update area by ID
     * @data {number} id - Area ID
     * @data {Object} updateData - Data to update
     */
    static async update(id, updateData) {
        const { name } = updateData;
        
        let slug;
        if (name) {
            slug = slugify(name);
        }

        const updates = [];
        const values = [];
        let paramCount = 1;

        if (name) {
            updates.push(`name = $${paramCount}`);
            values.push(name);
            paramCount++;
        }

        if (slug) {
            updates.push(`slug = $${paramCount}`);
            values.push(slug);
            paramCount++;
        }

        if (updates.length === 0) {
            throw new Error('No valid fields to update');
        }

        values.push(id);
        const text = `
            UPDATE areas 
            SET ${updates.join(', ')} 
            WHERE id = $${paramCount}
            RETURNING *
        `;

        const result = await query(text, values);
        return result.rows[0];
    }

    /**
     * @description Delete area by ID
     * @data {number} id - Area ID
     */
    static async delete(id) {
        // Check if area has properties
        const propertyCheck = await query(
            'SELECT COUNT(*) FROM properties WHERE area_id = $1',
            [id]
        );

        if (parseInt(propertyCheck.rows[0].count) > 0) {
            throw new Error('Cannot delete area that has properties associated with it');
        }

        const text = 'DELETE FROM areas WHERE id = $1 RETURNING *';
        const result = await query(text, [id]);
        return result.rows[0];
    }

    /**
     * @description Check if area name exists (for validation)
     * @data {string} name - Area name to check
     * @data {number} excludeId - ID to exclude from check (for updates)
     */
    static async nameExists(name, excludeId = null) {
        const slug = slugify(name);
        let text = 'SELECT id FROM areas WHERE slug = $1';
        const values = [slug];

        if (excludeId) {
            text += ' AND id != $2';
            values.push(excludeId);
        }

        const result = await query(text, values);
        return result.rows.length > 0;
    }

    /**
     * @description Get areas with their property counts
     * @data {Object} Statistics for areas
     */
    static async getAreasWithStats() {
        const text = `
            SELECT 
                a.*,
                COUNT(p.id) as total_properties,
                COUNT(CASE WHEN p.is_active = true THEN 1 END) as active_properties
            FROM areas a
            LEFT JOIN properties p ON p.area_id = a.id
            GROUP BY a.id
            ORDER BY total_properties DESC, a.name ASC
        `;

        const result = await query(text);
        return result.rows;
    }
}

export default Area;