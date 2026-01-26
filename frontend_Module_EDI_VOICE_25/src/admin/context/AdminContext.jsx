/**
 * Admin Context - Authentication & State Management
 */

import React, { createContext, useState, useContext, useEffect } from 'react';
import { adminAPI } from '../services/adminApi';

const AdminContext = createContext();

export const useAdmin = () => {
    const context = useContext(AdminContext);
    if (!context) {
        throw new Error('useAdmin must be used within AdminProvider');
    }
    return context;
};

export const AdminProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        checkAuth();
    }, []);

    const checkAuth = async () => {
        const token = localStorage.getItem('adminToken');
        if (token) {
            try {
                const response = await adminAPI.auth.me();
                setUser(response.data.user);
                setIsAuthenticated(true);
            } catch (error) {
                localStorage.removeItem('adminToken');
            }
        }
        setLoading(false);
    };

    const login = async (credentials) => {
        try {
            const response = await adminAPI.auth.login(credentials);
            localStorage.setItem('adminToken', response.data.token);
            setUser(response.data.user);
            setIsAuthenticated(true);
            return { success: true };
        } catch (error) {
            return { success: false, error: error.response?.data?.message || 'Login failed' };
        }
    };

    const logout = async () => {
        try {
            await adminAPI.auth.logout();
        } catch (error) {
            console.error('Logout error:', error);
        } finally {
            localStorage.removeItem('adminToken');
            setUser(null);
            setIsAuthenticated(false);
        }
    };

    return (
        <AdminContext.Provider value={{ user, isAuthenticated, loading, login, logout }}>
            {children}
        </AdminContext.Provider>
    );
};

export default AdminContext;
