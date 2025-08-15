/**
 * @description Generate a URL-friendly slug from text
 * @data {string} text - Text to convert to slug
 */
const slugify = (text) => {
    return text
        .toString()
        .toLowerCase()
        .trim()
        .replace(/\s+/g, '-')           // Replace spaces with -
        .replace(/[^\w\-]+/g, '')       // Remove all non-word chars
        .replace(/\-\-+/g, '-')         // Replace multiple - with single -
        .replace(/^-+/, '')             // Trim - from start of text
        .replace(/-+$/, '');            // Trim - from end of text
};

/**
 * @description Generate a random booking ID
 * @data {string} Generated booking ID (format: BBV123ABC)
 */
const generateBookingId = () => {
    const prefix = 'BBV';
    const numbers = Math.floor(100 + Math.random() * 900); // 3 digit number
    const letters = Math.random().toString(36).substring(2, 5).toUpperCase(); // 3 random letters
    return `${prefix}${numbers}${letters}`;
};

/**
 * @description Generate a random invoice number
 * @data {string} Generated invoice number (format: INV-2024-001234)
 */
const generateInvoiceNumber = () => {
    const year = new Date().getFullYear();
    const randomNum = Math.floor(100000 + Math.random() * 900000); // 6 digit number
    return `INV-${year}-${randomNum}`;
};

/**
 * @description Calculate number of nights between two dates
 * @data {Date|string} startDate - Check-in date
 * @data {Date|string} endDate - Check-out date
 */
const calculateNights = (startDate, endDate) => {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffTime = Math.abs(end - start);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
};

/**
 * @description Validate date format and ensure it's not in the past
 * @data {Date|string} date - Date to validate
 * @data {boolean} allowPast - Whether to allow past dates
 */
const validateDate = (date, allowPast = false) => {
    const inputDate = new Date(date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (isNaN(inputDate.getTime())) {
        throw new Error('Invalid date format');
    }

    if (!allowPast && inputDate < today) {
        throw new Error('Date cannot be in the past');
    }

    return true;
};

/**
 * @description Format date to YYYY-MM-DD
 * @data {Date|string} date - Date to format
 */
const formatDate = (date) => {
    const d = new Date(date);
    return d.toISOString().split('T')[0];
};

/**
 * @description Validate email format
 * @data {string} email - Email address to validate
 */
const validateEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
};

/**
 * @description Sanitize HTML content to prevent XSS
 * @data {string} content - Content to sanitize
 */
const sanitizeHtml = (content) => {
    if (typeof content !== 'string') return content;
    
    return content
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
};

/**
 * @description Create pagination object
 * @data {number} page - Current page number
 * @data {number} limit - Items per page
 * @data {number} total - Total number of items
 */
const createPagination = (page, limit, total) => {
    const currentPage = Math.max(1, Math.floor(page) || 1);
    const itemsPerPage = Math.max(1, Math.min(100, Math.floor(limit) || 10));
    const totalPages = Math.ceil(total / itemsPerPage);
    const offset = (currentPage - 1) * itemsPerPage;

    return {
        currentPage,
        itemsPerPage,
        totalItems: total,
        totalPages,
        hasNextPage: currentPage < totalPages,
        hasPrevPage: currentPage > 1,
        nextPage: currentPage < totalPages ? currentPage + 1 : null,
        prevPage: currentPage > 1 ? currentPage - 1 : null,
        offset
    };
};

/**
 * @description Format API response
 * @data {string} status - Response status (success, error, fail)
 * @data {string} message - Response message
 * @data {Object} data - Response data
 * @data {Object} meta - Additional metadata
 */
const formatResponse = (status = 'success', message = '', data = null, meta = null) => {
    const response = {
        status,
        message,
        timestamp: new Date().toISOString()
    };

    if (data !== null) {
        response.data = data;
    }

    if (meta !== null) {
        response.meta = meta;
    }

    return response;
};

export {
    slugify,
    generateBookingId,
    generateInvoiceNumber,
    calculateNights,
    validateDate,
    formatDate,
    validateEmail,
    sanitizeHtml,
    createPagination,
    formatResponse
};