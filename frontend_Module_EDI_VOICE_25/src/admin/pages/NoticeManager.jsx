/**
 * Notice Manager - Simplified
 */

import React from 'react';
import { adminAPI } from '../services/adminApi';
import DataManager from '../components/DataManager';

const columns = [
    { field: 'title', headerName: 'Title', width: 300 },
    { field: 'content', headerName: 'Content', width: 400 },
    { field: 'date', headerName: 'Date', width: 150 },
];

const formFields = [
    { name: 'title', label: 'Notice Title', required: true },
    { name: 'content', label: 'Content', required: true, multiline: true, rows: 4 },
    { name: 'date', label: 'Date', type: 'date' },
];

const NoticeManager = () => (
    <DataManager
        title="Notices"
        apiService={adminAPI.notices}
        columns={columns}
        formFields={formFields}
    />
);

export default NoticeManager;
