import { query } from '../config/database.mjs';

/**
 * @description Gallery model for managing property gallery images
 * @data {Object} Gallery model with CRUD operations and bulk features
 */
class Gallery {
    /**
     * @description Create a new gallery image
     * @data {Object} galleryData - Gallery image data object
     */
    static async create(galleryData) {
        const {
            propertyId,
            image,
            displayOrder = 0,
            altText = null
        } = galleryData;

        const text = `
            INSERT INTO galleries (property_id, image, display_order, alt_text) 
            VALUES ($1, $2, $3, $4) 
            RETURNING *
        `;
        const values = [propertyId, image, displayOrder, altText];

        const result = await query(text, values);
        return result.rows[0];
    }

    /**
     * @description Find gallery image by ID
     * @data {number} id - Gallery image ID
     */
    static async findById(id) {
        const text = `
            SELECT 
                g.*,
                p.name as property_name,
                p.slug as property_slug
            FROM galleries g
            LEFT JOIN properties p ON g.property_id = p.id
            WHERE g.id = $1
        `;
        const result = await query(text, [id]);
        return result.rows[0];
    }

    /**
     * @description Find all gallery images by property ID
     * @data {number} propertyId - Property ID
     */
    static async findByPropertyId(propertyId) {
        const text = `
            SELECT 
                g.*,
                p.name as property_name,
                p.slug as property_slug
            FROM galleries g
            LEFT JOIN properties p ON g.property_id = p.id
            WHERE g.property_id = $1 AND g.is_active = true
            ORDER BY g.display_order ASC, g.created_at ASC
        `;

        const result = await query(text, [propertyId]);
        return result.rows;
    }

    /**
     * @description Delete gallery image by ID (hard delete)
     * @data {number} id - Gallery image ID
     */
    static async delete(id) {
        const text = 'DELETE FROM galleries WHERE id = $1 RETURNING *';
        const result = await query(text, [id]);
        return result.rows[0];
    }

    /**
     * @description Get the next available display order for a property
     * @data {number} propertyId - Property ID
     */
    static async getNextDisplayOrder(propertyId) {
        const text = `
            SELECT COALESCE(MAX(display_order), 0) + 1 as next_order 
            FROM galleries 
            WHERE property_id = $1 AND is_active = true
        `;
        const result = await query(text, [propertyId]);
        return result.rows[0].next_order;
    }

    /**
     * @description Update display orders for multiple gallery images
     * @data {number} propertyId - Property ID
     * @data {Array} imageOrders - Array of {id, displayOrder} objects
     */
    static async updateDisplayOrders(propertyId, imageOrders) {
        const updateResults = {
            updated: [],
            failed: []
        };

        for (const orderItem of imageOrders) {
            try {
                const { id, displayOrder } = orderItem;
                const galleryId = parseInt(id);
                const order = parseInt(displayOrder);

                // Verify that the gallery image belongs to the specified property
                const verifyText = `
                    SELECT id FROM galleries 
                    WHERE id = $1 AND property_id = $2 AND is_active = true
                `;
                const verifyResult = await query(verifyText, [galleryId, propertyId]);
                
                if (verifyResult.rows.length === 0) {
                    updateResults.failed.push({
                        id: galleryId,
                        error: 'Gallery image not found or does not belong to this property'
                    });
                    continue;
                }

                // Update the display order
                const updateText = `
                    UPDATE galleries 
                    SET display_order = $1 
                    WHERE id = $2 AND property_id = $3
                    RETURNING *
                `;
                const updateResult = await query(updateText, [order, galleryId, propertyId]);
                
                if (updateResult.rows.length > 0) {
                    updateResults.updated.push(updateResult.rows[0]);
                } else {
                    updateResults.failed.push({
                        id: galleryId,
                        error: 'Failed to update display order'
                    });
                }

            } catch (error) {
                updateResults.failed.push({
                    id: orderItem.id,
                    error: error.message
                });
            }
        }

        return {
            success: updateResults.updated.length > 0,
            data: {
                updated: updateResults.updated,
                failed: updateResults.failed,
                summary: {
                    total: imageOrders.length,
                    successful: updateResults.updated.length,
                    failed: updateResults.failed.length
                }
            }
        };
    }

    /**
     * @description Bulk delete gallery images by IDs
     * @data {Array} imageIds - Array of gallery image IDs
     */
    static async bulkDelete(imageIds) {
        const deleteResults = {
            deleted: [],
            failed: []
        };

        for (const id of imageIds) {
            try {
                const galleryId = parseInt(id);

                // Check if gallery image exists
                const checkText = 'SELECT * FROM galleries WHERE id = $1';
                const checkResult = await query(checkText, [galleryId]);

                if (checkResult.rows.length === 0) {
                    deleteResults.failed.push({
                        id: galleryId,
                        error: 'Gallery image not found'
                    });
                    continue;
                }

                // Delete the gallery image
                const deleteText = 'DELETE FROM galleries WHERE id = $1 RETURNING *';
                const deleteResult = await query(deleteText, [galleryId]);

                if (deleteResult.rows.length > 0) {
                    deleteResults.deleted.push(deleteResult.rows[0]);
                } else {
                    deleteResults.failed.push({
                        id: galleryId,
                        error: 'Failed to delete gallery image'
                    });
                }

            } catch (error) {
                deleteResults.failed.push({
                    id: id,
                    error: error.message
                });
            }
        }

        return {
            deleted: deleteResults.deleted,
            failed: deleteResults.failed,
            summary: {
                total: imageIds.length,
                successful: deleteResults.deleted.length,
                failed: deleteResults.failed.length
            }
        };
    }

    /**
     * @description Delete all gallery images for a property
     * @data {number} propertyId - Property ID
     */
    static async deleteByPropertyId(propertyId) {
        const text = 'DELETE FROM galleries WHERE property_id = $1 RETURNING *';
        const result = await query(text, [propertyId]);
        return result.rows;
    }

    /**
     * @description Bulk create gallery images
     * @data {Array} galleryDataArray - Array of gallery data objects
     */
    static async bulkCreate(galleryDataArray) {
        const createResults = {
            created: [],
            failed: []
        };

        for (const galleryData of galleryDataArray) {
            try {
                const {
                    propertyId,
                    image,
                    displayOrder = 0,
                    altText = null
                } = galleryData;

                const text = `
                    INSERT INTO galleries (property_id, image, display_order, alt_text) 
                    VALUES ($1, $2, $3, $4) 
                    RETURNING *
                `;
                const values = [propertyId, image, displayOrder, altText];

                const result = await query(text, values);
                createResults.created.push(result.rows[0]);

            } catch (error) {
                createResults.failed.push({
                    data: galleryData,
                    error: error.message
                });
            }
        }

        return {
            created: createResults.created,
            failed: createResults.failed,
            summary: {
                total: galleryDataArray.length,
                successful: createResults.created.length,
                failed: createResults.failed.length
            }
        };
    }

    /**
     * @description Get gallery images count by property
     * @data {number} propertyId - Property ID
     */
    static async getCountByPropertyId(propertyId) {
        const text = `
            SELECT COUNT(*) as count 
            FROM galleries 
            WHERE property_id = $1 AND is_active = true
        `;
        const result = await query(text, [propertyId]);
        return parseInt(result.rows[0].count);
    }

    /**
     * @description Check if gallery image exists
     * @data {number} id - Gallery image ID
     */
    static async exists(id) {
        const text = 'SELECT id FROM galleries WHERE id = $1';
        const result = await query(text, [id]);
        return result.rows.length > 0;
    }

    /**
     * @description Get gallery images with pagination
     * @data {Object} options - Query options (page, limit, propertyId)
     */
    static async findAll(options = {}) {
        const {
            page = 1,
            limit = 20,
            propertyId = null
        } = options;

        const offset = (page - 1) * limit;
        let whereClause = 'WHERE g.is_active = true';
        const values = [];
        let paramCount = 1;

        if (propertyId) {
            whereClause += ` AND g.property_id = $${paramCount}`;
            values.push(propertyId);
            paramCount++;
        }

        // Get total count
        const countText = `
            SELECT COUNT(*) 
            FROM galleries g 
            LEFT JOIN properties p ON g.property_id = p.id 
            ${whereClause}
        `;
        const countResult = await query(countText, values);
        const total = parseInt(countResult.rows[0].count);

        // Get galleries with property information
        const text = `
            SELECT 
                g.id, g.property_id, g.image, g.display_order, g.alt_text, 
                g.is_active, g.created_at, g.updated_at,
                p.name as property_name,
                p.slug as property_slug
            FROM galleries g
            LEFT JOIN properties p ON g.property_id = p.id
            ${whereClause}
            ORDER BY g.property_id ASC, g.display_order ASC, g.created_at ASC
            LIMIT $${paramCount} OFFSET $${paramCount + 1}
        `;

        values.push(limit, offset);
        const result = await query(text, values);

        return {
            galleries: result.rows,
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
     * @description Get gallery statistics
     * @data {Object} Statistics for galleries
     */
    static async getStats() {
        const text = `
            SELECT 
                COUNT(*) as total_images,
                COUNT(DISTINCT property_id) as properties_with_images,
                AVG(display_order) as avg_display_order,
                MAX(display_order) as max_display_order,
                MIN(display_order) as min_display_order
            FROM galleries
            WHERE is_active = true
        `;

        const result = await query(text);
        const stats = result.rows[0];

        // Get properties without gallery images
        const propertiesWithoutImagesText = `
            SELECT COUNT(*) as properties_without_images
            FROM properties p
            WHERE p.is_active = true 
            AND p.id NOT IN (
                SELECT DISTINCT property_id 
                FROM galleries 
                WHERE is_active = true
            )
        `;
        const propertiesWithoutImagesResult = await query(propertiesWithoutImagesText);
        stats.properties_without_images = parseInt(propertiesWithoutImagesResult.rows[0].properties_without_images);

        return {
            total_images: parseInt(stats.total_images),
            properties_with_images: parseInt(stats.properties_with_images),
            properties_without_images: stats.properties_without_images,
            avg_display_order: parseFloat(stats.avg_display_order || 0).toFixed(2),
            max_display_order: parseInt(stats.max_display_order || 0),
            min_display_order: parseInt(stats.min_display_order || 0)
        };
    }

    /**
     * @description Update gallery image
     * @data {number} id - Gallery image ID
     * @data {Object} updateData - Data to update
     */
    static async update(id, updateData) {
        const {
            image,
            displayOrder,
            altText
        } = updateData;

        const updates = [];
        const values = [];
        let paramCount = 1;

        if (image !== undefined) {
            updates.push(`image = $${paramCount}`);
            values.push(image);
            paramCount++;
        }

        if (displayOrder !== undefined) {
            updates.push(`display_order = $${paramCount}`);
            values.push(displayOrder);
            paramCount++;
        }

        if (altText !== undefined) {
            updates.push(`alt_text = ${paramCount}`);
            values.push(altText);
            paramCount++;
        }

        if (updates.length === 0) {
            throw new Error('No valid fields to update');
        }

        values.push(id);
        const text = `
            UPDATE galleries 
            SET ${updates.join(', ')} 
            WHERE id = ${paramCount}
            RETURNING *
        `;

        const result = await query(text, values);
        return result.rows[0];
    }

    /**
     * @description Get recent gallery images
     * @data {number} limit - Number of recent images to fetch
     */
    static async getRecentImages(limit = 10) {
        const text = `
            SELECT 
                g.*,
                p.name as property_name,
                p.slug as property_slug
            FROM galleries g
            LEFT JOIN properties p ON g.property_id = p.id
            WHERE g.is_active = true
            ORDER BY g.created_at DESC
            LIMIT $1
        `;

        const result = await query(text, [limit]);
        return result.rows;
    }

    /**
     * @description Search gallery images by alt text
     * @data {string} searchQuery - Search term for alt text
     * @data {Object} options - Additional options (page, limit)
     */
    static async searchByAltText(searchQuery, options = {}) {
        const { page = 1, limit = 20 } = options;
        const offset = (page - 1) * limit;

        const text = `
            SELECT 
                g.*,
                p.name as property_name,
                p.slug as property_slug
            FROM galleries g
            LEFT JOIN properties p ON g.property_id = p.id
            WHERE g.is_active = true
            AND g.alt_text ILIKE $1
            ORDER BY g.created_at DESC
            LIMIT $2 OFFSET $3
        `;

        const result = await query(text, [`%${searchQuery}%`, limit, offset]);
        
        // Get total count for pagination
        const countText = `
            SELECT COUNT(*) 
            FROM galleries g
            WHERE g.is_active = true
            AND g.alt_text ILIKE $1
        `;
        const countResult = await query(countText, [`%${searchQuery}%`]);
        const total = parseInt(countResult.rows[0].count);

        return {
            galleries: result.rows,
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
     * @description Get images by display order range for a property
     * @data {number} propertyId - Property ID
     * @data {number} startOrder - Start order number
     * @data {number} endOrder - End order number
     */
    static async findByOrderRange(propertyId, startOrder, endOrder) {
        const text = `
            SELECT 
                g.*,
                p.name as property_name,
                p.slug as property_slug
            FROM galleries g
            LEFT JOIN properties p ON g.property_id = p.id
            WHERE g.property_id = $1 
            AND g.display_order BETWEEN $2 AND $3 
            AND g.is_active = true
            ORDER BY g.display_order ASC
        `;

        const result = await query(text, [propertyId, startOrder, endOrder]);
        return result.rows;
    }

    /**
     * @description Check if image URL exists for property
     * @data {number} propertyId - Property ID
     * @data {string} imageUrl - Image URL to check
     */
    static async imageExists(propertyId, imageUrl) {
        const text = `
            SELECT id FROM galleries 
            WHERE property_id = $1 AND image = $2 AND is_active = true
        `;
        const result = await query(text, [propertyId, imageUrl]);
        return result.rows.length > 0;
    }

    /**
     * @description Get properties with gallery image counts
     * @data {Object} Properties with their gallery counts
     */
    static async getPropertiesWithImageCounts() {
        const text = `
            SELECT 
                p.id,
                p.name,
                p.slug,
                COUNT(g.id) as image_count
            FROM properties p
            LEFT JOIN galleries g ON p.id = g.property_id AND g.is_active = true
            WHERE p.is_active = true
            GROUP BY p.id, p.name, p.slug
            ORDER BY image_count DESC, p.name ASC
        `;

        const result = await query(text);
        return result.rows;
    }

    /**
     * @description Bulk update display orders for multiple images
     * @data {Array} updates - Array of {id, displayOrder} objects
     */
    static async bulkUpdateDisplayOrders(updates) {
        const updateResults = {
            updated: [],
            failed: []
        };

        for (const update of updates) {
            try {
                const { id, displayOrder } = update;
                const galleryId = parseInt(id);
                const order = parseInt(displayOrder);

                const text = `
                    UPDATE galleries 
                    SET display_order = $1 
                    WHERE id = $2 AND is_active = true
                    RETURNING *
                `;
                
                const result = await query(text, [order, galleryId]);
                
                if (result.rows.length > 0) {
                    updateResults.updated.push(result.rows[0]);
                } else {
                    updateResults.failed.push({
                        id: galleryId,
                        error: 'Gallery image not found or inactive'
                    });
                }

            } catch (error) {
                updateResults.failed.push({
                    id: update.id,
                    error: error.message
                });
            }
        }

        return {
            updated: updateResults.updated,
            failed: updateResults.failed,
            summary: {
                total: updates.length,
                successful: updateResults.updated.length,
                failed: updateResults.failed.length
            }
        };
    }

    /**
     * @description Get gallery images by multiple property IDs
     * @data {Array} propertyIds - Array of property IDs
     */
    static async findByPropertyIds(propertyIds) {
        if (!Array.isArray(propertyIds) || propertyIds.length === 0) {
            return [];
        }

        const placeholders = propertyIds.map((_, index) => `${index + 1}`).join(',');
        const text = `
            SELECT 
                g.*,
                p.name as property_name,
                p.slug as property_slug
            FROM galleries g
            LEFT JOIN properties p ON g.property_id = p.id
            WHERE g.property_id IN (${placeholders})
            AND g.is_active = true
            ORDER BY g.property_id ASC, g.display_order ASC, g.created_at ASC
        `;

        const result = await query(text, propertyIds);
        return result.rows;
    }

    /**
     * @description Soft delete gallery image (set is_active to false)
     * @data {number} id - Gallery image ID
     */
    static async softDelete(id) {
        const text = 'UPDATE galleries SET is_active = false WHERE id = $1 RETURNING *';
        const result = await query(text, [id]);
        return result.rows[0];
    }

    /**
     * @description Restore soft-deleted gallery image
     * @data {number} id - Gallery image ID
     */
    static async restore(id) {
        const text = 'UPDATE galleries SET is_active = true WHERE id = $1 RETURNING *';
        const result = await query(text, [id]);
        return result.rows[0];
    }

    /**
     * @description Get gallery images with inactive ones
     * @data {number} propertyId - Property ID
     * @data {boolean} includeInactive - Include inactive images
     */
    static async findByPropertyIdWithInactive(propertyId, includeInactive = false) {
        let whereClause = 'WHERE g.property_id = $1';
        if (!includeInactive) {
            whereClause += ' AND g.is_active = true';
        }

        const text = `
            SELECT 
                g.*,
                p.name as property_name,
                p.slug as property_slug
            FROM galleries g
            LEFT JOIN properties p ON g.property_id = p.id
            ${whereClause}
            ORDER BY g.display_order ASC, g.created_at ASC
        `;

        const result = await query(text, [propertyId]);
        return result.rows;
    }
}

export default Gallery;