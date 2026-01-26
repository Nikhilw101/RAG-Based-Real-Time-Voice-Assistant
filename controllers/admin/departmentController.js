/**
 * Department Controller
 * Handles CRUD operations for departments
 */

const logger = require('../../utils/logger');
const adminService = require('../../services/admin/adminService');

/**
 * Get all departments
 */
const getAllDepartments = async (req, res) => {
    try {
        const departments = await adminService.getDocumentsByCategory('departments');

        res.json({
            success: true,
            count: departments.length,
            data: departments
        });
    } catch (error) {
        logger.error(`Get departments error: ${error.message}`);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch departments',
            error: error.message
        });
    }
};

/**
 * Get single department
 */
const getDepartment = async (req, res) => {
    try {
        const { id } = req.params;
        const mongodbService = require('../../services/mongodbService');
        const department = await mongodbService.getDocumentById(id);

        if (!department) {
            return res.status(404).json({
                success: false,
                message: 'Department not found'
            });
        }

        res.json({
            success: true,
            data: department
        });
    } catch (error) {
        logger.error(`Get department error: ${error.message}`);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch department',
            error: error.message
        });
    }
};

/**
 * Create department
 */
const createDepartment = async (req, res) => {
    try {
        const { dept_id, name, hod, faculty_count, description } = req.body;

        // Validation
        if (!dept_id || !name) {
            return res.status(400).json({
                success: false,
                message: 'dept_id and name are required'
            });
        }

        const documentData = {
            title: `Department: ${name}`,
            content: `${name} (${dept_id}) - HOD: ${hod || 'TBA'}. Faculty Count: ${faculty_count || 0}. ${description || ''}`,
            lang: 'en',
            category: 'departments',
            metadata: {
                dept_id,
                name,
                hod,
                faculty_count,
                description
            }
        };

        const created = await adminService.createDocument(documentData);

        res.status(201).json({
            success: true,
            message: 'Department created successfully',
            data: created
        });
    } catch (error) {
        logger.error(`Create department error: ${error.message}`);
        res.status(500).json({
            success: false,
            message: 'Failed to create department',
            error: error.message
        });
    }
};

/**
 * Update department
 */
const updateDepartment = async (req, res) => {
    try {
        const { id } = req.params;
        const { dept_id, name, hod, faculty_count, description } = req.body;

        // Get existing document to preserve metadata
        const mongodbService = require('../../services/mongodbService');
        const existing = await mongodbService.getDocumentById(id);
        if (!existing) {
            return res.status(404).json({ success: false, message: 'Department not found' });
        }

        const updates = {
            title: name ? `Department: ${name}` : undefined,
            content: name ? `${name} (${dept_id || 'N/A'}) - HOD: ${hod || 'TBA'}. Faculty Count: ${faculty_count || 0}. ${description || ''}` : undefined,
            metadata: {
                ...existing.metadata,
                ...(dept_id !== undefined && { dept_id }),
                ...(name !== undefined && { name }),
                ...(hod !== undefined && { hod }),
                ...(faculty_count !== undefined && { faculty_count }),
                ...(description !== undefined && { description })
            }
        };

        // Remove undefined fields
        Object.keys(updates).forEach(key => updates[key] === undefined && delete updates[key]);

        const updated = await adminService.updateDocument(id, updates);

        res.json({
            success: true,
            message: 'Department updated successfully',
            data: updated
        });
    } catch (error) {
        logger.error(`Update department error: ${error.message}`);
        res.status(500).json({
            success: false,
            message: 'Failed to update department',
            error: error.message
        });
    }
};

/**
 * Delete department
 */
const deleteDepartment = async (req, res) => {
    try {
        const { id } = req.params;

        await adminService.deleteDocument(id);

        res.json({
            success: true,
            message: 'Department deleted successfully'
        });
    } catch (error) {
        logger.error(`Delete department error: ${error.message}`);
        res.status(500).json({
            success: false,
            message: 'Failed to delete department',
            error: error.message
        });
    }
};

module.exports = {
    getAllDepartments,
    getDepartment,
    createDepartment,
    updateDepartment,
    deleteDepartment
};
