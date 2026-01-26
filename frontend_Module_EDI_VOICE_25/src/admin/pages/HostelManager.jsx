/**
 * Hostel Manager
 * Crash-proof data extraction & Edit Form Prefill
 */

import React from 'react';
import { adminAPI } from '../services/adminApi';
import DataManager from '../components/DataManager';

// Helper function to extract data safely
const extractData = (row) => {
    const data = { ...row };

    // Extract Name
    if (!data.name) {
        if (row.metadata?.name) data.name = row.metadata.name;
        else if (row.title) data.name = row.title.replace('Hostel: ', '');
    }

    // Extract Capacity
    if (!data.capacity) {
        if (row.metadata?.capacity) data.capacity = row.metadata.capacity;
        else if (row.content) {
            try {
                const match = row.content.match(/Capacity:?\s*(\d+)/i);
                if (match) data.capacity = match[1];
            } catch (e) { }
        }
    }

    // Extract Warden
    if (!data.warden) {
        if (row.metadata?.warden) data.warden = row.metadata.warden;
        else if (row.content) {
            try {
                const match = row.content.match(/Warden:?\s*([^.]+)/i);
                if (match) data.warden = match[1].trim();
            } catch (e) { }
        }
    }

    return data;
};

const columns = [
    {
        field: 'name',
        headerName: 'Name',
        width: 200,
        valueGetter: (value, row) => extractData(row || {}).name || 'N/A'
    },
    {
        field: 'capacity',
        headerName: 'Capacity',
        width: 120,
        valueGetter: (value, row) => extractData(row || {}).capacity || 'N/A'
    },
    {
        field: 'warden',
        headerName: 'Warden',
        width: 200,
        valueGetter: (value, row) => extractData(row || {}).warden || 'N/A'
    },
];

const formFields = [
    { name: 'name', label: 'Hostel Name', required: true },
    { name: 'capacity', label: 'Capacity', type: 'number' },
    { name: 'warden', label: 'Warden Name' },
    { name: 'mess', label: 'Mess Details' },
    { name: 'amenities', label: 'Amenities' },
];

const HostelManager = () => (
    <DataManager
        title="Hostels"
        apiService={adminAPI.hostels}
        columns={columns}
        formFields={formFields}
        prepareFormData={extractData}
    />
);

export default HostelManager;
