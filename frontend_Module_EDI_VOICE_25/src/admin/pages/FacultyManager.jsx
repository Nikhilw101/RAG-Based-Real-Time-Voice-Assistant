/**
 * Faculty Manager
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
        else if (row.title) data.name = row.title.replace('Faculty: ', '').replace('Dr. ', '');
    }

    // Extract Department
    if (!data.department) {
        if (row.metadata?.department) data.department = row.metadata.department;
        else if (row.metadata?.dept) data.department = row.metadata.dept;
    }

    // Extract Designation
    if (!data.designation) {
        if (row.metadata?.designation) data.designation = row.metadata.designation;
        else if (row.content) {
            try {
                const match = row.content.match(/is a (.*?) in/i);
                if (match) data.designation = match[1];
            } catch (e) { }
        }
        if (!data.designation) data.designation = 'Professor';
    }

    // Extract Email
    if (!data.email) {
        if (row.metadata?.email) data.email = row.metadata.email;
        else if (row.content) {
            try {
                const match = row.content.match(/([a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9_-]+)/);
                if (match) data.email = match[0];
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
        field: 'department',
        headerName: 'Department',
        width: 200,
        valueGetter: (value, row) => extractData(row || {}).department || 'N/A'
    },
    {
        field: 'designation',
        headerName: 'Designation',
        width: 150,
        valueGetter: (value, row) => extractData(row || {}).designation || 'N/A'
    },
    {
        field: 'email',
        headerName: 'Email',
        width: 250,
        valueGetter: (value, row) => extractData(row || {}).email || 'N/A'
    },
];

const formFields = [
    { name: 'name', label: 'Name', required: true },
    { name: 'department', label: 'Department', required: true },
    { name: 'designation', label: 'Designation' },
    { name: 'qualification', label: 'Qualification' },
    { name: 'email', label: 'Email', type: 'email' },
    { name: 'experience_years', label: 'Experience (years)', type: 'number' },
    { name: 'research_interests', label: 'Research Interests' },
];

const FacultyManager = () => (
    <DataManager
        title="Faculty"
        apiService={adminAPI.faculty}
        columns={columns}
        formFields={formFields}
        prepareFormData={extractData}
    />
);

export default FacultyManager;
