import React, { useState, useEffect } from 'react';
import { Upload, FileText, Trash2, RefreshCw, CheckCircle, XCircle, Loader } from 'lucide-react';
import { adminAPI as adminApi } from '../services/adminApi';

// ============================================================================
// DOCUMENT MANAGER
// ============================================================================

export default function DocumentManager() {
    const [documents, setDocuments] = useState([]);
    const [uploading, setUploading] = useState(false);
    const [reindexing, setReindexing] = useState(false);
    const [error, setError] = useState(null);
    const [success, setSuccess] = useState(null);
    const [loading, setLoading] = useState(true);

    // Load documents on mount
    useEffect(() => {
        loadDocuments();
    }, []);

    const loadDocuments = async () => {
        try {
            setLoading(true);
            const response = await adminApi.documents.getAll();
            setDocuments(response.data.data || []);
            setError(null);
        } catch (err) {
            console.error('Error loading documents:', err);
            setError('Failed to load documents');
        } finally {
            setLoading(false);
        }
    };

    const handleFileUpload = async (event) => {
        const file = event.target.files?.[0];
        if (!file) return;

        // Validate file type
        const validTypes = [
            'application/pdf',
            'application/msword',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
        ];

        if (!validTypes.includes(file.type) &&
            !file.name.toLowerCase().endsWith('.pdf') &&
            !file.name.toLowerCase().endsWith('.doc') &&
            !file.name.toLowerCase().endsWith('.docx')) {
            setError('Invalid file type. Only PDF and Word documents are allowed.');
            return;
        }

        // Validate file size (50MB max)
        if (file.size > 50 * 1024 * 1024) {
            setError('File too large. Maximum size is 50MB.');
            return;
        }

        try {
            setUploading(true);
            setError(null);
            setSuccess(null);

            const formData = new FormData();
            formData.append('document', file);

            const response = await adminApi.documents.upload(formData);

            setSuccess(`Document "${response.data.data.filename}" uploaded successfully! Processed ${response.data.data.chunkCount} chunks.`);

            // Reload documents
            await loadDocuments();

            // Clear file input
            event.target.value = '';
        } catch (err) {
            console.error('Upload error:', err);
            setError(err.response?.data?.error || 'Failed to upload document');
        } finally {
            setUploading(false);
        }
    };

    const handleDelete = async (id, filename) => {
        if (!window.confirm(`Are you sure you want to delete "${filename}"?`)) {
            return;
        }

        try {
            setError(null);
            await adminApi.documents.delete(id);
            setSuccess(`Document "${filename}" deleted successfully`);
            await loadDocuments();
        } catch (err) {
            console.error('Delete error:', err);
            setError('Failed to delete document');
        }
    };

    const handleReindex = async () => {
        if (!window.confirm('Reindex all documents? This may take a few moments.')) {
            return;
        }

        try {
            setReindexing(true);
            setError(null);
            const response = await adminApi.documents.reindex();
            setSuccess(response.message || 'Reindexing completed successfully');
        } catch (err) {
            console.error('Reindex error:', err);
            setError('Failed to reindex documents');
        } finally {
            setReindexing(false);
        }
    };

    return (
        <div className="p-6">
            <div className="mb-6">
                <h1 className="text-2xl font-bold text-gray-900 mb-2">Document Manager</h1>
                <p className="text-gray-600">Upload PDF or Word documents to enhance the RAG knowledge base</p>
            </div>

            {/* Error/Success Messages */}
            {error && (
                <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
                    <XCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                    <div className="flex-1">
                        <p className="text-sm text-red-600">{error}</p>
                    </div>
                    <button onClick={() => setError(null)} className="text-red-400 hover:text-red-600">
                        ×
                    </button>
                </div>
            )}

            {success && (
                <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg flex items-start gap-3">
                    <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                    <div className="flex-1">
                        <p className="text-sm text-green-600">{success}</p>
                    </div>
                    <button onClick={() => setSuccess(null)} className="text-green-400 hover:text-green-600">
                        ×
                    </button>
                </div>
            )}

            {/* Upload Section */}
            <div className="mb-6 bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <div className="flex items-center justify-between mb-4">
                    <h2 className="text-lg font-semibold text-gray-900">Upload Document</h2>
                    <button
                        onClick={handleReindex}
                        disabled={reindexing || uploading}
                        className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                        <RefreshCw className={`w-4 h-4 ${reindexing ? 'animate-spin' : ''}`} />
                        {reindexing ? 'Reindexing...' : 'Reindex All'}
                    </button>
                </div>

                <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-blue-400 transition-colors">
                    <input
                        type="file"
                        id="document-upload"
                        accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                        onChange={handleFileUpload}
                        disabled={uploading}
                        className="hidden"
                    />
                    <label
                        htmlFor="document-upload"
                        className={`cursor-pointer ${uploading ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                        <Upload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                        <p className="text-sm font-medium text-gray-900 mb-1">
                            {uploading ? 'Uploading and processing...' : 'Click to upload or drag and drop'}
                        </p>
                        <p className="text-xs text-gray-500">PDF or Word documents (Max 50MB)</p>
                    </label>
                </div>
            </div>

            {/* Documents List */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200">
                <div className="p-4 border-b border-gray-200">
                    <h2 className="text-lg font-semibold text-gray-900">Uploaded Documents ({documents.length})</h2>
                </div>

                {loading ? (
                    <div className="p-8 text-center">
                        <Loader className="w-8 h-8 text-blue-600 animate-spin mx-auto mb-2" />
                        <p className="text-sm text-gray-500">Loading documents...</p>
                    </div>
                ) : documents.length === 0 ? (
                    <div className="p-8 text-center">
                        <FileText className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                        <p className="text-sm text-gray-500">No documents uploaded yet</p>
                    </div>
                ) : (
                    <div className="divide-y divide-gray-200">
                        {documents.map((doc) => (
                            <div key={doc._id} className="p-4 hover:bg-gray-50 transition-colors">
                                <div className="flex items-start justify-between">
                                    <div className="flex items-start gap-3 flex-1">
                                        <FileText className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                                        <div className="flex-1 min-w-0">
                                            <h3 className="text-sm font-medium text-gray-900 truncate">{doc.filename}</h3>
                                            <div className="mt-1 flex items-center gap-4 text-xs text-gray-500">
                                                <span>{((doc?.size || 0) / 1024).toFixed(2)} KB</span>
                                                <span>{doc?.chunkCount || 0} chunks</span>
                                                <span>{(doc?.textLength || 0).toLocaleString()} characters</span>
                                                <span>{doc?.uploadedAt ? new Date(doc.uploadedAt).toLocaleDateString() : 'Unknown date'}</span>
                                            </div>
                                            <div className="mt-1">
                                                <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${doc.status === 'processed'
                                                    ? 'bg-green-100 text-green-800'
                                                    : 'bg-yellow-100 text-yellow-800'
                                                    }`}>
                                                    {doc.status}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => handleDelete(doc._id, doc.filename)}
                                        className="ml-4 p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                        title="Delete document"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
