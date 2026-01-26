/**
 * Hostel Controller
 */

const logger = require('../../utils/logger');
const adminService = require('../../services/admin/adminService');

const getAllHostels = async (req, res) => {
    try {
        const hostels = await adminService.getDocumentsByCategory('hostels');
        res.json({ success: true, count: hostels.length, data: hostels });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Failed to fetch hostels', error: error.message });
    }
};

const createHostel = async (req, res) => {
    try {
        const { hostel_id, name, capacity, rooms, warden, mess, amenities } = req.body;

        if (!name) {
            return res.status(400).json({ success: false, message: 'name is required' });
        }

        const documentData = {
            title: `Hostel: ${name}`,
            content: `${name} (Capacity: ${capacity}). Rooms: ${(rooms || []).join(', ')}. Warden: ${warden}. Mess: ${mess}. Amenities: ${(amenities || []).join(', ')}.`,
            lang: 'en',
            category: 'hostels',
            metadata: { hostel_id, name, capacity, rooms, warden, mess, amenities }
        };

        const created = await adminService.createDocument(documentData);
        res.status(201).json({ success: true, message: 'Hostel created successfully', data: created });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Failed to create hostel', error: error.message });
    }
};

const updateHostel = async (req, res) => {
    try {
        const { name, capacity, rooms, warden, mess, amenities } = req.body;

        const updates = {
            title: name ? `Hostel: ${name}` : undefined,
            content: name ? `${name} (Capacity: ${capacity}). Rooms: ${(rooms || []).join(', ')}. Warden: ${warden}. Mess: ${mess}. Amenities: ${(amenities || []).join(', ')}.` : undefined,
            metadata: { name, capacity, rooms, warden, mess, amenities }
        };

        Object.keys(updates).forEach(key => updates[key] === undefined && delete updates[key]);
        const updated = await adminService.updateDocument(req.params.id, updates);
        res.json({ success: true, message: 'Hostel updated successfully', data: updated });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Failed to update hostel', error: error.message });
    }
};

const deleteHostel = async (req, res) => {
    try {
        await adminService.deleteDocument(req.params.id);
        res.json({ success: true, message: 'Hostel deleted successfully' });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Failed to delete hostel', error: error.message });
    }
};

module.exports = { getAllHostels, createHostel, updateHostel, deleteHostel };
