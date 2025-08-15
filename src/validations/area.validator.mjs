import Joi from "joi";

/**
 * @description Joi schema for area creation
 * @data {Object} Joi validation schema for creating areas
 */
export const areaSchema = Joi.object({
    name: Joi.string()
        .trim()
        .min(2)
        .max(255)
        .required()
        .messages({
            'string.base': 'Area name must be a string',
            'string.empty': 'Area name is required',
            'string.min': 'Area name must be at least 2 characters long',
            'string.max': 'Area name must not exceed 255 characters',
            'any.required': 'Area name is required'
        })
});

/**
 * @description Joi schema for area update
 * @data {Object} Joi validation schema for updating areas
 */
export const areaUpdateSchema = Joi.object({
    name: Joi.string()
        .trim()
        .min(2)
        .max(255)
        .required()
        .messages({
            'string.base': 'Area name must be a string',
            'string.empty': 'Area name is required',
            'string.min': 'Area name must be at least 2 characters long',
            'string.max': 'Area name must not exceed 255 characters',
            'any.required': 'Area name is required'
        })
});

/**
 * @description Joi schema for bulk area creation
 * @data {Object} Joi validation schema for bulk creating areas
 */
export const bulkAreasSchema = Joi.object({
    areas: Joi.array()
        .items(
            Joi.object({
                name: Joi.string()
                    .trim()
                    .min(2)
                    .max(255)
                    .required()
                    .messages({
                        'string.base': 'Area name must be a string',
                        'string.empty': 'Area name is required',
                        'string.min': 'Area name must be at least 2 characters long',
                        'string.max': 'Area name must not exceed 255 characters',
                        'any.required': 'Area name is required'
                    })
            })
        )
        .min(1)
        .max(20)
        .required()
        .messages({
            'array.base': 'Areas must be an array',
            'array.min': 'At least one area is required',
            'array.max': 'Cannot create more than 20 areas at once',
            'any.required': 'Areas array is required'
        })
});