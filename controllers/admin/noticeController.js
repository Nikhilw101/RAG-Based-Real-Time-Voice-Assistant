/**
 * Notice/FAQ Controller
 */

const logger = require('../../utils/logger');
const adminService = require('../../services/admin/adminService');

const getAllNotices = async (req, res) => {
    try {
        const notices = await adminService.getDocumentsByCategory('notices');
        res.json({ success: true, count: notices.length, data: notices });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Failed to fetch notices', error: error.message });
    }
};

const getAllFAQs = async (req, res) => {
    try {
        const faqs = await adminService.getDocumentsByCategory('faq');
        res.json({ success: true, count: faqs.length, data: faqs });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Failed to fetch FAQs', error: error.message });
    }
};

const createNotice = async (req, res) => {
    try {
        const { notice_id, title, content, date } = req.body;

        if (!title || !content) {
            return res.status(400).json({ success: false, message: 'title and content are required' });
        }

        const documentData = {
            title: `Notice: ${title}`,
            content: `Date: ${date || new Date().toISOString()}. ${content}`,
            lang: 'en',
            category: 'notices',
            metadata: { notice_id, date }
        };

        const created = await adminService.createDocument(documentData);
        res.status(201).json({ success: true, message: 'Notice created successfully', data: created });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Failed to create notice', error: error.message });
    }
};

const createFAQ = async (req, res) => {
    try {
        const { q_id, question, answer } = req.body;

        if (!question || !answer) {
            return res.status(400).json({ success: false, message: 'question and answer are required' });
        }

        const documentData = {
            title: `FAQ: ${question}`,
            content: `Question: ${question}\nAnswer: ${answer}`,
            lang: 'en',
            category: 'faq',
            metadata: { q_id }
        };

        const created = await adminService.createDocument(documentData);
        res.status(201).json({ success: true, message: 'FAQ created successfully', data: created });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Failed to create FAQ', error: error.message });
    }
};

const updateNotice = async (req, res) => {
    try {
        const { title, content, date } = req.body;

        const updates = {
            title: title ? `Notice: ${title}` : undefined,
            content: content ? `Date: ${date || new Date().toISOString()}. ${content}` : undefined,
            metadata: { date }
        };

        Object.keys(updates).forEach(key => updates[key] === undefined && delete updates[key]);
        const updated = await adminService.updateDocument(req.params.id, updates);
        res.json({ success: true, message: 'Notice updated successfully', data: updated });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Failed to update notice', error: error.message });
    }
};

const updateFAQ = async (req, res) => {
    try {
        const { question, answer } = req.body;

        const updates = {
            title: question ? `FAQ: ${question}` : undefined,
            content: question && answer ? `Question: ${question}\nAnswer: ${answer}` : undefined
        };

        Object.keys(updates).forEach(key => updates[key] === undefined && delete updates[key]);
        const updated = await adminService.updateDocument(req.params.id, updates);
        res.json({ success: true, message: 'FAQ updated successfully', data: updated });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Failed to update FAQ', error: error.message });
    }
};

const deleteNotice = async (req, res) => {
    try {
        await adminService.deleteDocument(req.params.id);
        res.json({ success: true, message: 'Notice deleted successfully' });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Failed to delete notice', error: error.message });
    }
};

const deleteFAQ = async (req, res) => {
    try {
        await adminService.deleteDocument(req.params.id);
        res.json({ success: true, message: 'FAQ deleted successfully' });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Failed to delete FAQ', error: error.message });
    }
};

module.exports = { getAllNotices, getAllFAQs, createNotice, createFAQ, updateNotice, updateFAQ, deleteNotice, deleteFAQ };
