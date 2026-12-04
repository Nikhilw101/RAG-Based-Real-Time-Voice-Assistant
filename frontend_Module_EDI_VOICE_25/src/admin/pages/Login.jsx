/**
 * Login Page - Material UI
 */

import React, { useState } from 'react';
import {
    Box,
    Container,
    Paper,
    TextField,
    Button,
    Typography,
    Alert,
    CircularProgress,
} from '@mui/material';
import { LoginOutlined } from '@mui/icons-material';
import { useAdmin } from '../context/AdminContext';

const Login = () => {
    const { login } = useAdmin();
    const [credentials, setCredentials] = useState({ username: '', password: '' });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        const result = await login(credentials);
        setLoading(false);

        if (!result.success) {
            setError(result.error);
        }
    };

    return (
        <Box
            sx={{
                minHeight: '100vh',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            }}
        >
            <Container maxWidth="xs">
                <Paper elevation={10} sx={{ p: 4, borderRadius: 2 }}>
                    <Box sx={{ textAlign: 'center', mb: 3 }}>
                        <LoginOutlined sx={{ fontSize: 48, color: 'primary.main', mb: 1 }} />
                        <Typography variant="h5" fontWeight="bold" gutterBottom>
                            VIT Pune Portal
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                            Content Management System
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                            For Faculty, Students & Staff
                        </Typography>
                    </Box>

                    <form onSubmit={handleSubmit}>
                        <TextField
                            fullWidth
                            label="Username"
                            variant="outlined"
                            margin="normal"
                            value={credentials.username}
                            onChange={(e) => setCredentials({ ...credentials, username: e.target.value })}
                            required
                            autoFocus
                        />

                        <TextField
                            fullWidth
                            label="Password"
                            type="password"
                            variant="outlined"
                            margin="normal"
                            value={credentials.password}
                            onChange={(e) => setCredentials({ ...credentials, password: e.target.value })}
                            required
                        />

                        {error && (
                            <Alert severity="error" sx={{ mt: 2 }}>
                                {error}
                            </Alert>
                        )}

                        <Button
                            fullWidth
                            type="submit"
                            variant="contained"
                            size="large"
                            disabled={loading}
                            sx={{ mt: 3, mb: 2 }}
                            startIcon={loading ? <CircularProgress size={20} /> : null}
                        >
                            {loading ? 'Signing in...' : 'Sign In'}
                        </Button>

                        <Typography variant="caption" color="text.secondary" display="block" textAlign="center">
                            Sign in with your administrator credentials.
                        </Typography>
                    </form>
                </Paper>
            </Container>
        </Box>
    );
};

export default Login;
