/**
 * Document Routes
 * Admin routes for document management
 */

const express = require('express');
const multer = require('multer');
const documentController = require('../../controllers/admin/documentController');

const router = express.Router();

// Configure multer for file uploads
const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 50 * 1024 * 1024 // 50MB limit
    },
    fileFilter: (req, file, cb) => {
        // Accept PDF and Word documents
        const allowedMimes = [
            'application/pdf',
            'application/msword',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
        ];

        if (allowedMimes.includes(file.mimetype) ||
            file.originalname.toLowerCase().endsWith('.pdf') ||
            file.originalname.toLowerCase().endsWith('.doc') ||
            file.originalname.toLowerCase().endsWith('.docx')) {
            cb(null, true);
        } else {
            cb(new Error('Invalid file type. Only PDF and Word documents are allowed.'));
        }
    }
});

// POST /api/admin/documents/upload - Upload document
router.post('/upload', upload.single('document'), documentController.uploadDocument.bind(documentController));

// GET /api/admin/documents - Get all documents
router.get('/', documentController.getAllDocuments.bind(documentController));

// DELETE /api/admin/documents/:id - Delete document
router.delete('/:id', documentController.deleteDocument.bind(documentController));

// POST /api/admin/documents/reindex - Reindex all documents
router.post('/reindex', documentController.reindexDocuments.bind(documentController));

module.exports = router;
