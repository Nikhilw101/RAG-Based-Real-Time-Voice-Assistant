/**
 * Faculty Controller
 * Handles CRUD operations for faculty members
 */

const logger = require('../../utils/logger');
const adminService = require('../../services/admin/adminService');

const getAllFaculty = async (req, res) => {
    try {
        const faculty = await adminService.getDocumentsByCategory('faculty');
        res.json({ success: true, count: faculty.length, data: faculty });
    } catch (error) {
        logger.error(`Get faculty error: ${error.message}`);
        res.status(500).json({ success: false, message: 'Failed to fetch faculty', error: error.message });
    }
};

const getFaculty = async (req, res) => {
    try {
        const mongodbService = require('../../services/mongodbService');
        const faculty = await mongodbService.getDocumentById(req.params.id);
        if (!faculty) return res.status(404).json({ success: false, message: 'Faculty not found' });
        res.json({ success: true, data: faculty });
    } catch (error) {
        logger.error(`Get faculty error: ${error.message}`);
        res.status(500).json({ success: false, message: 'Failed to fetch faculty', error: error.message });
    }
};

const createFaculty = async (req, res) => {
    try {
        const { id, name, department, designation, qualification, email, experience_years, research_interests, publications } = req.body;

        if (!name || !department) {
            return res.status(400).json({ success: false, message: 'name and department are required' });
        }

        const documentData = {
            title: `Faculty: ${name}`,
            content: `${name} is a ${designation || 'Faculty'} in ${department} department. Qualification: ${qualification || 'N/A'}. Experience: ${experience_years || 0} years. Research Interests: ${(research_interests || []).join(', ')}. Email: ${email || 'N/A'}.`,
            lang: 'en',
            category: 'faculty',
            metadata: { id, name, department, designation, qualification, email, experience_years, research_interests, publications }
        };

        const created = await adminService.createDocument(documentData);
        res.status(201).json({ success: true, message: 'Faculty created successfully', data: created });
    } catch (error) {
        logger.error(`Create faculty error: ${error.message}`);
        res.status(500).json({ success: false, message: 'Failed to create faculty', error: error.message });
    }
};

const updateFaculty = async (req, res) => {
    try {
        const { name, department, designation, qualification, email, experience_years, research_interests, publications } = req.body;

        // Get existing to preserve metadata
        const mongodbService = require('../../services/mongodbService');
        const existing = await mongodbService.getDocumentById(req.params.id);
        if (!existing) {
            return res.status(404).json({ success: false, message: 'Faculty not found' });
        }

        const updates = {
            title: name ? `Faculty: ${name}` : undefined,
            content: name ? `${name} is a ${designation || 'Faculty'} in ${department} department. Qualification: ${qualification || 'N/A'}. Experience: ${experience_years || 0} years. Research Interests: ${(research_interests || []).join(', ')}. Email: ${email || 'N/A'}.` : undefined,
            metadata: {
                ...existing.metadata,
                ...(name !== undefined && { name }),
                ...(department !== undefined && { department }),
                ...(designation !== undefined && { designation }),
                ...(qualification !== undefined && { qualification }),
                ...(email !== undefined && { email }),
                ...(experience_years !== undefined && { experience_years }),
                ...(research_interests !== undefined && { research_interests }),
                ...(publications !== undefined && { publications })
            }
        };

        Object.keys(updates).forEach(key => updates[key] === undefined && delete updates[key]);
        const updated = await adminService.updateDocument(req.params.id, updates);
        res.json({ success: true, message: 'Faculty updated successfully', data: updated });
    } catch (error) {
        logger.error(`Update faculty error: ${error.message}`);
        res.status(500).json({ success: false, message: 'Failed to update faculty', error: error.message });
    }
};

const deleteFaculty = async (req, res) => {
    try {
        await adminService.deleteDocument(req.params.id);
        res.json({ success: true, message: 'Faculty deleted successfully' });
    } catch (error) {
        logger.error(`Delete faculty error: ${error.message}`);
        res.status(500).json({ success: false, message: 'Failed to delete faculty', error: error.message });
    }
};

module.exports = { getAllFaculty, getFaculty, createFaculty, updateFaculty, deleteFaculty };
