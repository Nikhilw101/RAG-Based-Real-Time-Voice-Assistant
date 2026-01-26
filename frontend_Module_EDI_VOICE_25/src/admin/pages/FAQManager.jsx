/**
 * FAQ Manager
 * Aligned with backend expectations (question/answer)
 */

import React from 'react';
import { adminAPI } from '../services/adminApi';
import DataManager from '../components/DataManager';

// Helper to extract Question and Answer from stored format
const extractData = (row) => {
    const data = { ...row };

    // Extract Question
    if (!data.question) {
        if (row.title) {
            data.question = row.title.replace('FAQ: ', '');
        } else if (row.content) {
            const match = row.content.match(/Question: (.*?)\n/);
            if (match) data.question = match[1];
        }
    }

    // Extract Answer
    if (!data.answer) {
        if (row.content) {
            const match = row.content.match(/Answer: ([\s\S]*)/); // Match everything after Answer:
            if (match) data.answer = match[1].trim();
        }
    }

    return data;
};

const columns = [
    {
        field: 'question',
        headerName: 'Question',
        width: 400,
        valueGetter: (value, row) => extractData(row || {}).question || row?.title || 'N/A'
    },
    {
        field: 'answer',
        headerName: 'Answer',
        width: 500,
        valueGetter: (value, row) => extractData(row || {}).answer || 'N/A'
    },
];

const formFields = [
    { name: 'question', label: 'Question', required: true, multiline: true, rows: 2 },
    { name: 'answer', label: 'Answer', required: true, multiline: true, rows: 4 },
];

const FAQManager = () => (
    <DataManager
        title="FAQs"
        apiService={adminAPI.faqs}
        columns={columns}
        formFields={formFields}
        prepareFormData={extractData}
    />
);

export default FAQManager;
