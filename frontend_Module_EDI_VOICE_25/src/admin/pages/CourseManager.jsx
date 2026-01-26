/**
 * Course Manager - Simplified
 */

import React from 'react';
import { adminAPI } from '../services/adminApi';
import DataManager from '../components/DataManager';

const columns = [
    { field: 'course_code', headerName: 'Code', width: 120 },
    { field: 'title', headerName: 'Title', width: 250 },
    { field: 'degree', headerName: 'Degree', width: 100 },
    { field: 'duration_years', headerName: 'Duration', width: 100 },
];

const formFields = [
    { name: 'course_code', label: 'Course Code', required: true },
    { name: 'title', label: 'Course Title', required: true },
    { name: 'degree', label: 'Degree' },
    { name: 'duration_years', label: 'Duration (years)', type: 'number' },
    { name: 'intake', label: 'Intake', type: 'number' },
    { name: 'department', label: 'Department' },
];

const CourseManager = () => (
    <DataManager
        title="Courses"
        apiService={adminAPI.courses}
        columns={columns}
        formFields={formFields}
    />
);

export default CourseManager;
