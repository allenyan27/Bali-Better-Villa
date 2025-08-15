import Joi from "joi";

/**
 * @description Joi schema for property creation
 * @data {Object} Joi validation schema for creating properties
 */
export const propertySchema = Joi.object({
    name: Joi.string()
        .trim()
        .min(2)
        .max(255)
        .required()
        .messages({
            'string.base': 'Property name must be a string',
            'string.empty': 'Property name is required',
            'string.min': 'Property name must be at least 2 characters long',
            'string.max': 'Property name must not exceed 255 characters',
            'any.required': 'Property name is required'
        }),
    description: Joi.object()
        .required()
        .messages({
            'object.base': 'Description must be an object',
            'any.required': 'Description is required'
        }),
    metaTitle: Joi.string()
        .trim()
        .min(10)
        .max(60)
        .required()
        .messages({
            'string.base': 'Meta title must be a string',
            'string.empty': 'Meta title is required',
            'string.min': 'Meta title must be at least 10 characters long',
            'string.max': 'Meta title must not exceed 60 characters',
            'any.required': 'Meta title is required'
        }),
    metaDescription: Joi.string()
        .trim()
        .min(50)
        .max(160)
        .required()
        .messages({
            'string.base': 'Meta description must be a string',
            'string.empty': 'Meta description is required',
            'string.min': 'Meta description must be at least 50 characters long',
            'string.max': 'Meta description must not exceed 160 characters',
            'any.required': 'Meta description is required'
        }),
    image: Joi.string()
        .uri()
        .required()
        .messages({
            'string.base': 'Feature image must be a string',
            'string.uri': 'Feature image must be a valid URL',
            'any.required': 'Feature image is required'
        }),
    maxGuest: Joi.number()
        .integer()
        .min(1)
        .max(50)
        .required()
        .messages({
            'number.base': 'Max guest must be a number',
            'number.integer': 'Max guest must be an integer',
            'number.min': 'Max guest must be at least 1',
            'number.max': 'Max guest must not exceed 50',
            'any.required': 'Max guest is required'
        }),
    areaId: Joi.number()
        .integer()
        .min(1)
        .required()
        .messages({
            'number.base': 'Area ID must be a number',
            'number.integer': 'Area ID must be an integer',
            'number.min': 'Area ID must be a positive number',
            'any.required': 'Area ID is required'
        }),
    bedroom: Joi.number()
        .integer()
        .min(0)
        .max(20)
        .required()
        .messages({
            'number.base': 'Bedroom count must be a number',
            'number.integer': 'Bedroom count must be an integer',
            'number.min': 'Bedroom count cannot be negative',
            'number.max': 'Bedroom count must not exceed 20',
            'any.required': 'Bedroom count is required'
        }),
    bathroom: Joi.number()
        .integer()
        .min(0)
        .max(20)
        .required()
        .messages({
            'number.base': 'Bathroom count must be a number',
            'number.integer': 'Bathroom count must be an integer',
            'number.min': 'Bathroom count cannot be negative',
            'number.max': 'Bathroom count must not exceed 20',
            'any.required': 'Bathroom count is required'
        }),
    amenities: Joi.array()
        .items(Joi.string().trim().min(1).max(100))
        .min(0)
        .max(50)
        .default([])
        .messages({
            'array.base': 'Amenities must be an array',
            'array.max': 'Cannot have more than 50 amenities',
            'string.min': 'Amenity name cannot be empty',
            'string.max': 'Amenity name must not exceed 100 characters'
        })
});