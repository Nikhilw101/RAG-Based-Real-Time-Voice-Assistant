/**
 * Course Controller
 */

const logger = require('../../utils/logger');
const adminService = require('../../services/admin/adminService');

const getAllCourses = async (req, res) => {
    try {
        const courses = await adminService.getDocumentsByCategory('courses');
        res.json({ success: true, count: courses.length, data: courses });
    } catch (error) {
        logger.error(`Get courses error: ${error.message}`);
        res.status(500).json({ success: false, message: 'Failed to fetch courses', error: error.message });
    }
};

const getCourse = async (req, res) => {
    try {
        const mongodbService = require('../../services/mongodbService');
        const course = await mongodbService.getDocumentById(req.params.id);
        if (!course) return res.status(404).json({ success: false, message: 'Course not found' });
        res.json({ success: true, data: course });
    } catch (error) {
        logger.error(`Get course error: ${error.message}`);
        res.status(500).json({ success: false, message: 'Failed to fetch course', error: error.message });
    }
};

const createCourse = async (req, res) => {
    try {
        const { course_code, title, degree, duration_years, intake, department } = req.body;

        if (!course_code || !title) {
            return res.status(400).json({ success: false, message: 'course_code and title are required' });
        }

        const documentData = {
            title: `Course: ${title}`,
            content: `${title} (${course_code}) is a ${duration_years}-year ${degree} program offered by ${department} department. Intake: ${intake || 'N/A'}.`,
            lang: 'en',
            category: 'courses',
            metadata: { course_code, title, degree, duration_years, intake, department }
        };

        const created = await adminService.createDocument(documentData);
        res.status(201).json({ success: true, message: 'Course created successfully', data: created });
    } catch (error) {
        logger.error(`Create course error: ${error.message}`);
        res.status(500).json({ success: false, message: 'Failed to create course', error: error.message });
    }
};

const updateCourse = async (req, res) => {
    try {
        const { course_code, title, degree, duration_years, intake, department } = req.body;

        const mongodbService = require('../../services/mongodbService');
        const existing = await mongodbService.getDocumentById(req.params.id);
        if (!existing) {
            return res.status(404).json({ success: false, message: 'Course not found' });
        }

        const updates = {
            title: title ? `Course: ${title}` : undefined,
            content: title ? `${title} (${course_code}) is a ${duration_years}-year ${degree} program offered by ${department} department. Intake: ${intake || 'N/A'}.` : undefined,
            metadata: {
                ...existing.metadata,
                ...(course_code !== undefined && { course_code }),
                ...(title !== undefined && { title }),
                ...(degree !== undefined && { degree }),
                ...(duration_years !== undefined && { duration_years }),
                ...(intake !== undefined && { intake }),
                ...(department !== undefined && { department })
            }
        };

        Object.keys(updates).forEach(key => updates[key] === undefined && delete updates[key]);
        const updated = await adminService.updateDocument(req.params.id, updates);
        res.json({ success: true, message: 'Course updated successfully', data: updated });
    } catch (error) {
        logger.error(`Update course error: ${error.message}`);
        res.status(500).json({ success: false, message: 'Failed to update course', error: error.message });
    }
};

const deleteCourse = async (req, res) => {
    try {
        await adminService.deleteDocument(req.params.id);
        res.json({ success: true, message: 'Course deleted successfully' });
    } catch (error) {
        logger.error(`Delete course error: ${error.message}`);
        res.status(500).json({ success: false, message: 'Failed to delete course', error: error.message });
    }
};

module.exports = { getAllCourses, getCourse, createCourse, updateCourse, deleteCourse };
