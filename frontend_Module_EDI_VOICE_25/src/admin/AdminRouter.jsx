/**
 * Admin Router - Material UI Version
 */

import React, { useState } from 'react';
import { CircularProgress, Box } from '@mui/material';
import { useAdmin } from './context/AdminContext';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import DepartmentManager from './pages/DepartmentManager';
import FacultyManager from './pages/FacultyManager';
import CourseManager from './pages/CourseManager';
import HostelManager from './pages/HostelManager';
import NoticeManager from './pages/NoticeManager';
import FAQManager from './pages/FAQManager';
import DocumentManager from './pages/DocumentManager';
import AdminLayout from './components/AdminLayout';

const AdminRouter = () => {
    const { isAuthenticated, loading } = useAdmin();
    const [currentPage, setCurrentPage] = useState('dashboard');

    if (loading) {
        return (
            <Box display="flex" justifyContent="center" alignItems="center" minHeight="100vh">
                <CircularProgress />
            </Box>
        );
    }

    if (!isAuthenticated) {
        return <Login />;
    }

    const renderPage = () => {
        switch (currentPage) {
            case 'dashboard':
                return <Dashboard />;
            case 'departments':
                return <DepartmentManager />;
            case 'faculty':
                return <FacultyManager />;
            case 'courses':
                return <CourseManager />;
            case 'hostels':
                return <HostelManager />;
            case 'notices':
                return <NoticeManager />;
            case 'faqs':
                return <FAQManager />;
            case 'documents':
                return <DocumentManager />;
            default:
                return <Dashboard />;
        }
    };

    return (
        <AdminLayout currentPage={currentPage} onNavigate={setCurrentPage}>
            {renderPage()}
        </AdminLayout>
    );
};

export default AdminRouter;
