/**
 * Generic Data Manager with MUI DataGrid
 * Reusable component for all CRUD operations
 */

import React, { useState, useEffect } from 'react';
import {
    Box,
    Button,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    TextField,
    Typography,
    Alert,
    CircularProgress,
} from '@mui/material';
import { DataGrid } from '@mui/x-data-grid';
import { Add, Edit, Delete } from '@mui/icons-material';

const DataManager = ({ title, apiService, columns, formFields, prepareFormData }) => {
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [openDialog, setOpenDialog] = useState(false);
    const [editingItem, setEditingItem] = useState(null);
    const [formData, setFormData] = useState({});
    const [error, setError] = useState('');

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        setLoading(true);
        setError('');
        try {
            const response = await apiService.getAll();
            console.log(`🔍 ${title} Raw API Response:`, response.data);

            // Handle different response structures  
            let items = response.data?.data || response.data || [];

            // Flatten metadata into top level for display
            if (Array.isArray(items)) {
                items = items.map(item => {
                    // Create a new object with all properties
                    const flatItem = { ...item };

                    // If metadata exists, spread it into the top level
                    if (item.metadata && typeof item.metadata === 'object') {
                        Object.assign(flatItem, item.metadata);
                    }

                    return flatItem;
                });
            }

            setData(Array.isArray(items) ? items : []);
            console.log(`✅ ${title} Flattened Data (${items.length} items):`, items);

            // Show first 5 items in table format for easy debugging
            if (items.length > 0) {
                console.log(`📊 ${title} Sample Data (first 3):`);
                console.table(items.slice(0, 3));
            }
        } catch (error) {
            console.error(`❌ ${title} Load error:`, error);
            setError(error.response?.data?.message || 'Failed to load data');
            setData([]);
        } finally {
            setLoading(false);
        }
    };

    const handleAdd = () => {
        setEditingItem(null);
        setFormData({});
        setOpenDialog(true);
    };

    const handleEdit = (item) => {
        setEditingItem(item);

        // Use custom preparation logic if provided, otherwise just use the item
        const initialData = prepareFormData ? prepareFormData(item) : { ...item };
        setFormData(initialData);

        setOpenDialog(true);
    };

    const handleDelete = async (id) => {
        if (!confirm('Delete this item?')) return;

        try {
            await apiService.delete(id);
            loadData();
        } catch (error) {
            alert('Failed to delete: ' + (error.response?.data?.message || error.message));
        }
    };

    const handleSave = async () => {
        try {
            if (editingItem) {
                await apiService.update(editingItem._id, formData);
            } else {
                await apiService.create(formData);
            }
            setOpenDialog(false);
            loadData();
        } catch (error) {
            alert('Failed to save: ' + (error.response?.data?.message || error.message));
        }
    };

    const actionColumn = {
        field: 'actions',
        headerName: 'Actions',
        width: 150,
        sortable: false,
        renderCell: (params) => (
            <Box>
                <Button size="small" onClick={() => handleEdit(params.row)} startIcon={<Edit />}>
                    Edit
                </Button>
                <Button
                    size="small"
                    color="error"
                    onClick={() => handleDelete(params.row._id)}
                    startIcon={<Delete />}
                >
                    Del
                </Button>
            </Box>
        ),
    };

    if (loading) {
        return (
            <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
                <CircularProgress />
            </Box>
        );
    }

    return (
        <Box>
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                <div>
                    <Typography variant="h5" fontWeight="bold">
                        {title}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                        Manage {title.toLowerCase()} - {data.length} items
                    </Typography>
                </div>
                <Button variant="contained" startIcon={<Add />} onClick={handleAdd}>
                    Add {title.slice(0, -1)}
                </Button>
            </Box>

            {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

            <Box sx={{ height: 600, width: '100%', bgcolor: 'white' }}>
                <DataGrid
                    rows={data}
                    columns={[...columns, actionColumn]}
                    initialState={{
                        pagination: {
                            paginationModel: { pageSize: 100 },
                        },
                    }}
                    pageSizeOptions={[10, 25, 50, 100]}
                    getRowId={(row) => row._id || row.id || Math.random()}
                    disableSelectionOnClick
                    disableRowSelectionOnClick
                />
            </Box>

            <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="sm" fullWidth>
                <DialogTitle>{editingItem ? 'Edit' : 'Add'} {title.slice(0, -1)}</DialogTitle>
                <DialogContent>
                    <Box sx={{ pt: 1 }}>
                        {formFields.map((field) => (
                            <TextField
                                key={field.name}
                                fullWidth
                                label={field.label}
                                type={field.type || 'text'}
                                margin="normal"
                                value={formData[field.name] || ''}
                                onChange={(e) => setFormData({ ...formData, [field.name]: e.target.value })}
                                required={field.required}
                                multiline={field.multiline}
                                rows={field.rows || 1}
                            />
                        ))}
                    </Box>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setOpenDialog(false)}>Cancel</Button>
                    <Button onClick={handleSave} variant="contained">
                        Save
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
};

export default DataManager;
