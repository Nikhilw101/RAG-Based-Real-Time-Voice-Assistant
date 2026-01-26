/**
 * Department Manager - Simplified
 */

import React from 'react';
import { adminAPI } from '../services/adminApi';
import DataManager from '../components/DataManager';

const columns = [
    { field: 'dept_id', headerName: 'Dept ID', width: 120 },
    { field: 'name', headerName: 'Name', width: 200 },
    { field: 'hod', headerName: 'HOD', width: 180 },
    { field: 'faculty_count', headerName: 'Faculty', width: 100 },
];

const formFields = [
    { name: 'dept_id', label: 'Department ID', required: true },
    { name: 'name', label: 'Department Name', required: true },
    { name: 'hod', label: 'Head of Department' },
    { name: 'faculty_count', label: 'Faculty Count', type: 'number' },
    { name: 'description', label: 'Description', multiline: true, rows: 3 },
];

const DepartmentManager = () => (
    <DataManager
        title="Departments"
        apiService={adminAPI.departments}
        columns={columns}
        formFields={formFields}
    />
);

export default DepartmentManager;
