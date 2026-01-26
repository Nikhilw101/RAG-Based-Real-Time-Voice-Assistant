/**
 * Admin Routes - Main Router
 * Aggregates all admin routes
 */

const express = require('express');
const router = express.Router();
const { login, logout, verifyAdmin, getCurrentAdmin } = require('../../middleware/adminAuth');

// Auth routes (no auth required)
router.post('/auth/login', login);
router.post('/auth/logout', logout);
router.get('/auth/me', verifyAdmin, getCurrentAdmin);

// Department routes
const departmentController = require('../../controllers/admin/departmentController');
router.get('/departments', verifyAdmin, departmentController.getAllDepartments);
router.get('/departments/:id', verifyAdmin, departmentController.getDepartment);
router.post('/departments', verifyAdmin, departmentController.createDepartment);
router.put('/departments/:id', verifyAdmin, departmentController.updateDepartment);
router.delete('/departments/:id', verifyAdmin, departmentController.deleteDepartment);

// Faculty routes
const facultyController = require('../../controllers/admin/facultyController');
router.get('/faculty', verifyAdmin, facultyController.getAllFaculty);
router.get('/faculty/:id', verifyAdmin, facultyController.getFaculty);
router.post('/faculty', verifyAdmin, facultyController.createFaculty);
router.put('/faculty/:id', verifyAdmin, facultyController.updateFaculty);
router.delete('/faculty/:id', verifyAdmin, facultyController.deleteFaculty);

// Course routes
const courseController = require('../../controllers/admin/courseController');
router.get('/courses', verifyAdmin, courseController.getAllCourses);
router.get('/courses/:id', verifyAdmin, courseController.getCourse);
router.post('/courses', verifyAdmin, courseController.createCourse);
router.put('/courses/:id', verifyAdmin, courseController.updateCourse);
router.delete('/courses/:id', verifyAdmin, courseController.deleteCourse);

// Hostel routes
const hostelController = require('../../controllers/admin/hostelController');
router.get('/hostels', verifyAdmin, hostelController.getAllHostels);
router.post('/hostels', verifyAdmin, hostelController.createHostel);
router.put('/hostels/:id', verifyAdmin, hostelController.updateHostel);
router.delete('/hostels/:id', verifyAdmin, hostelController.deleteHostel);

// Notice & FAQ routes
const noticeController = require('../../controllers/admin/noticeController');
router.get('/notices', verifyAdmin, noticeController.getAllNotices);
router.post('/notices', verifyAdmin, noticeController.createNotice);
router.put('/notices/:id', verifyAdmin, noticeController.updateNotice);
router.delete('/notices/:id', verifyAdmin, noticeController.deleteNotice);

router.get('/faqs', verifyAdmin, noticeController.getAllFAQs);
router.post('/faqs', verifyAdmin, noticeController.createFAQ);
router.put('/faqs/:id', verifyAdmin, noticeController.updateFAQ);
router.delete('/faqs/:id', verifyAdmin, noticeController.deleteFAQ);

// Document routes
const documentRoutes = require('./documentRoutes');
router.use('/documents', verifyAdmin, documentRoutes);

// System routes
const hotReloadService = require('../../services/hotReloadService');
router.post('/system/reindex', verifyAdmin, async (req, res) => {
    try {
        const result = await hotReloadService.fullReindex();
        res.json({ success: true, message: 'Full reindex completed', data: result });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Reindex failed', error: error.message });
    }
});

router.get('/system/stats', verifyAdmin, async (req, res) => {
    try {
        const mongodbService = require('../../services/mongodbService');
        const faissService = require('../../services/faissService');

        const documents = await mongodbService.getAllDocuments();
        const embeddings = await mongodbService.getAllEmbeddings();
        const faissStats = faissService.getStats();

        res.json({
            success: true,
            data: {
                documents: documents.length,
                embeddings: embeddings.length,
                faissVectors: faissStats.totalVectors,
                categories: [...new Set(documents.map(d => d.category))]
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Failed to get stats', error: error.message });
    }
});

module.exports = router;
