/**
 * Dashboard Page - Material UI
 */

import React, { useState, useEffect } from 'react';
import {
    Box,
    Grid,
    Paper,
    Typography,
    Card,
    CardContent,
    Button,
    Chip,
    CircularProgress,
    Alert,
} from '@mui/material';
import {
    Description,
    Memory,
    Search,
    Refresh,
} from '@mui/icons-material';
import { adminAPI } from '../services/adminApi';

const Dashboard = () => {
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [reindexing, setReindexing] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        loadStats();
    }, []);

    const loadStats = async () => {
        try {
            const response = await adminAPI.system.getStats();
            setStats(response.data.data);
        } catch (error) {
            setError('Failed to load stats');
        } finally {
            setLoading(false);
        }
    };

    const handleReindex = async () => {
        if (!confirm('Reindex all data? This may take a few minutes.')) return;

        setReindexing(true);
        try {
            await adminAPI.system.reindex();
            alert('Reindex completed!');
            loadStats();
        } catch (error) {
            alert('Reindex failed');
        } finally {
            setReindexing(false);
        }
    };

    if (loading) {
        return (
            <Box display="flex" justifyContent="center" alignItems="center" minHeight="60vh">
                <CircularProgress />
            </Box>
        );
    }

    const statCards = [
        { title: 'Documents', value: stats?.documents || 0, icon: <Description />, color: '#3f51b5' },
        { title: 'Embeddings', value: stats?.embeddings || 0, icon: <Memory />, color: '#4caf50' },
        { title: 'FAISS Vectors', value: stats?.faissVectors || 0, icon: <Search />, color: '#9c27b0' },
    ];

    return (
        <Box>
            <Typography variant="h5" fontWeight="bold" gutterBottom>
                Dashboard
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                Overview of college information system
            </Typography>

            {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

            <Grid container spacing={2} sx={{ mb: 3 }}>
                {statCards.map((card, index) => (
                    <Grid key={index} size={{ xs: 12, md: 4 }}>
                        <Card elevation={2}>
                            <CardContent>
                                <Box display="flex" justifyContent="space-between" alignItems="center">
                                    <Box>
                                        <Typography variant="body2" color="text.secondary" gutterBottom>
                                            {card.title}
                                        </Typography>
                                        <Typography variant="h4" fontWeight="bold">
                                            {card.value}
                                        </Typography>
                                    </Box>
                                    <Box
                                        sx={{
                                            bgcolor: card.color,
                                            color: 'white',
                                            p: 1.5,
                                            borderRadius: 2,
                                            display: 'flex',
                                            alignItems: 'center',
                                        }}
                                    >
                                        {card.icon}
                                    </Box>
                                </Box>
                            </CardContent>
                        </Card>
                    </Grid>
                ))}
            </Grid>

            <Paper sx={{ p: 2, mb: 2 }}>
                <Typography variant="h6" fontWeight="bold" gutterBottom>
                    Content Categories
                </Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                    {stats?.categories?.map((cat) => (
                        <Chip key={cat} label={cat} color="primary" variant="outlined" size="small" />
                    ))}
                </Box>
            </Paper>

            <Paper sx={{ p: 2 }}>
                <Typography variant="h6" fontWeight="bold" gutterBottom>
                    System Actions
                </Typography>
                <Button
                    variant="contained"
                    color="warning"
                    onClick={handleReindex}
                    disabled={reindexing}
                    startIcon={reindexing ? <CircularProgress size={20} /> : <Refresh />}
                >
                    {reindexing ? 'Reindexing...' : 'Full Reindex'}
                </Button>
                <Typography variant="caption" display="block" color="text.secondary" sx={{ mt: 1 }}>
                    Manually trigger a full reindex of all data
                </Typography>
            </Paper>
        </Box>
    );
};

export default Dashboard;
