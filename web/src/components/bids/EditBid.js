import { API_BASE_URL } from '../../config/api';
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import {
    Box,
    Container,
    Paper,
    Typography,
    TextField,
    Button,
    Grid,
    MenuItem,
    CircularProgress,
    Divider,
    Chip,
    IconButton,
    List,
    ListItem,
    ListItemText,
    ListItemIcon,
    ListItemSecondaryAction,
    InputAdornment,
    Alert,
    useTheme
} from '@mui/material';
import {
    Description as DescriptionIcon,
    AttachMoney as AttachMoneyIcon,
    Event as EventIcon,
    CloudUpload as CloudUploadIcon,
    CloudDownload as CloudDownloadIcon,
    InsertDriveFile as FileIcon,
    Delete as DeleteIcon,
    Send as SendIcon,
    Business as BusinessIcon,
    Category as CategoryIcon,
    Timer as TimerIcon,
    Security as SecurityIcon,
    Assignment as AssignmentIcon,
    CheckCircle as CheckCircleIcon,
    Edit as EditIcon
} from '@mui/icons-material';

const EditBid = () => {
    const { user, refreshUser } = useAuth();
    const theme = useTheme();
    const { bidId } = useParams();
    const navigate = useNavigate();

    const [tender, setTender] = useState(null);
    const [bid, setBid] = useState(null);
    const [existingDocuments, setExistingDocuments] = useState([]);
    const [bidData, setBidData] = useState({
        bidAmount: '',
        deliveryTime: '',
        paymentTerms: '',
        warranty: '',
        technicalProposal: null,
        financialProposal: null,
        taxClearance: null,
        additionalDocuments: []
    });
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (!user) {
            navigate('/login');
            return;
        }

        const fetchBidData = async () => {
            try {
                const token = sessionStorage.getItem('token');
                const response = await fetch(`${API_BASE_URL}/api/bids/${bidId}`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                const result = await response.json();

                if (result.success) {
                    const bid = result.data;
                    setBid(bid);
                    setTender(bid.tender);
                    setBidData({
                        bidAmount: bid.proposedAmount,
                        deliveryTime: bid.deliveryTime,
                        paymentTerms: bid.paymentTerms,
                        warranty: bid.warranty,
                        technicalProposal: null,
                        financialProposal: null,
                        taxClearance: null,
                        additionalDocuments: []
                    });
                    setExistingDocuments(bid.documents || []);

                    // Check if tender is closed
                    if (bid.tender.status === 'closed' || bid.tender.status === 'awarded') {
                        alert('This tender is closed. You cannot edit your bid.');
                        navigate('/dashboard/my-bids');
                    }
                } else {
                    alert('Error fetching bid: ' + result.message);
                    navigate('/dashboard/my-bids');
                }
            } catch (error) {
                console.error('Error fetching bid:', error);
                alert('Failed to fetch bid details');
                navigate('/dashboard/my-bids');
            } finally {
                setLoading(false);
            }
        };

        fetchBidData();
    }, [bidId, user, navigate]);

    const handleInputChange = (field, value) => {
        setBidData(prev => ({
            ...prev,
            [field]: value
        }));
    };

    const handleFileUpload = (field, files) => {
        const file = files[0];
        if (file) {
            setBidData(prev => ({
                ...prev,
                [field]: file
            }));
        }
    };

    const handleAdditionalDocument = (files) => {
        const newDocuments = Array.from(files);
        setBidData(prev => ({
            ...prev,
            additionalDocuments: [...prev.additionalDocuments, ...newDocuments]
        }));
    };

    const removeAdditionalDocument = (index) => {
        setBidData(prev => ({
            ...prev,
            additionalDocuments: prev.additionalDocuments.filter((_, i) => i !== index)
        }));
    };

    const removeExistingDocument = (index) => {
        if (window.confirm('Are you sure you want to remove this document? You must replace it if it is a required document.')) {
            setExistingDocuments(prev => prev.filter((_, i) => i !== index));
        }
    };

    const validateBid = () => {
        if (!bidData.bidAmount || bidData.bidAmount <= 0) {
            alert("Please enter a valid bid amount");
            return false;
        }
        if (!bidData.deliveryTime) {
            alert("Please specify delivery time");
            return false;
        }

        // Check if required documents exist (either existing or newly uploaded)
        const hasTech = existingDocuments.some(d => d.type === 'technical_proposal') || bidData.technicalProposal;
        const hasFin = existingDocuments.some(d => d.type === 'financial_proposal') || bidData.financialProposal;
        const hasTax = existingDocuments.some(d => d.type === 'tax_clearance') || bidData.taxClearance;

        if (!hasTech) { alert("Technical proposal is required"); return false; }
        if (!hasFin) { alert("Financial proposal is required"); return false; }
        if (!hasTax) { alert("Tax clearance is required"); return false; }

        return true;
    };

    const submitUpdate = async () => {
        if (!validateBid()) return;

        setSubmitting(true);
        try {
            const token = sessionStorage.getItem('token');
            const currentUser = user || refreshUser();

            // Helper to upload a single file
            const uploadFile = async (file) => {
                if (!file) return null;
                const form = new FormData();
                form.append('file', file);
                form.append('bidderId', currentUser?._id || '');
                form.append('uploadedBy', currentUser?.profile?.fullName || 'Bidder');

                const res = await fetch(`${API_BASE_URL}/api/documents/upload`, {
                    method: 'POST',
                    headers: { 'Authorization': `Bearer ${token}` },
                    body: form
                });
                const json = await res.json();
                return json.fileUrl || json.url;
            };

            // 1. Upload new files
            const newDocs = [...existingDocuments];

            const uploadAndCollect = async (file, type, friendlyName) => {
                if (!file) return null;
                const url = await uploadFile(file);
                if (url) {
                    // Remove old doc of same type if exists
                    const idx = newDocs.findIndex(d => d.type === type);
                    if (idx > -1) newDocs.splice(idx, 1);

                    newDocs.push({
                        name: friendlyName || file.name,
                        url: url,
                        type: type
                    });
                }
                return url;
            };

            let proposalDocUrl = bid.proposalDocument;
            const newProposalUrl = await uploadAndCollect(bidData.technicalProposal, 'technical_proposal', 'Technical Proposal');
            if (newProposalUrl) proposalDocUrl = newProposalUrl;

            await uploadAndCollect(bidData.financialProposal, 'financial_proposal', 'Financial Proposal');
            await uploadAndCollect(bidData.taxClearance, 'tax_clearance', 'Tax Clearance');

            for (const extra of bidData.additionalDocuments) {
                const url = await uploadFile(extra);
                if (url) {
                    newDocs.push({
                        name: extra.name,
                        url: url,
                        type: 'additional'
                    });
                }
            }

            // 2. Prepare update payload
            const updatePayload = {
                proposedAmount: parseFloat(bidData.bidAmount),
                deliveryTime: bidData.deliveryTime,
                warranty: bidData.warranty,
                paymentTerms: bidData.paymentTerms,
                proposalDocument: proposalDocUrl,
                documents: newDocs
            };

            const response = await fetch(`${API_BASE_URL}/api/bids/${bidId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(updatePayload)
            });

            const result = await response.json();

            if (result.success) {
                alert("🎉 Bid updated successfully!");
                navigate('/dashboard/my-bids');
            } else {
                alert("❌ Failed to update bid: " + result.message);
            }
        } catch (error) {
            console.error("Update error:", error);
            alert("❌ Failed to update bid. Error: " + error.message);
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return (
            <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
                <CircularProgress />
                <Typography sx={{ ml: 2 }}>Loading bid details...</Typography>
            </Box>
        );
    }

    return (
        <Container maxWidth="lg" sx={{ py: 4 }}>
            <Paper elevation={0} sx={{ p: 4, borderRadius: 4, border: '1px solid', borderColor: 'divider' }}>
                {/* Header */}
                <Paper
                    elevation={0}
                    sx={{
                        p: 4,
                        mb: 4,
                        borderRadius: 4,
                        background: `linear-gradient(135deg, ${theme.palette.secondary.main} 0%, ${theme.palette.secondary.dark} 100%)`,
                        color: 'white',
                        position: 'relative',
                        overflow: 'hidden'
                    }}
                >
                    <Box sx={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', gap: 3 }}>
                        <Box sx={{ width: 70, height: 70, bgcolor: 'rgba(255, 255, 255, 0.2)', borderRadius: 3, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <EditIcon fontSize="large" />
                        </Box>
                        <Box>
                            <Typography variant="h4" fontWeight="bold" gutterBottom>Edit Bid</Typography>
                            <Typography variant="body1" sx={{ opacity: 0.9 }}>
                                Updating bid for: <strong>{tender?.title}</strong>
                            </Typography>
                        </Box>
                    </Box>
                </Paper>

                <Grid container spacing={4}>
                    <Grid item xs={12} md={7}>
                        <Paper elevation={3} sx={{ p: 4, borderRadius: 2, bgcolor: '#f8fafc' }}>
                            <Typography variant="h6" fontWeight="bold" gutterBottom sx={{ mb: 3 }}>Bid Details</Typography>

                            <Grid container spacing={3}>
                                <Grid item xs={12}>
                                    <TextField
                                        fullWidth
                                        label="Total Bid Amount (ETB)"
                                        type="number"
                                        value={bidData.bidAmount}
                                        onChange={(e) => handleInputChange('bidAmount', e.target.value)}
                                        InputProps={{
                                            startAdornment: <InputAdornment position="start">ETB</InputAdornment>,
                                        }}
                                    />
                                </Grid>

                                <Grid item xs={12} md={6}>
                                    <TextField
                                        fullWidth
                                        label="Delivery Time (Days)"
                                        type="number"
                                        value={bidData.deliveryTime}
                                        onChange={(e) => handleInputChange('deliveryTime', e.target.value)}
                                    />
                                </Grid>

                                <Grid item xs={12} md={6}>
                                    <TextField
                                        fullWidth
                                        label="Warranty Period (Months)"
                                        type="number"
                                        value={bidData.warranty}
                                        onChange={(e) => handleInputChange('warranty', e.target.value)}
                                    />
                                </Grid>

                                <Grid item xs={12}>
                                    <TextField
                                        select
                                        fullWidth
                                        label="Payment Terms"
                                        value={bidData.paymentTerms}
                                        onChange={(e) => handleInputChange('paymentTerms', e.target.value)}
                                    >
                                        <MenuItem value="30_70">30% Advance, 70% on Delivery</MenuItem>
                                        <MenuItem value="40_60">40% Advance, 60% on Delivery</MenuItem>
                                        <MenuItem value="50_50">50% Advance, 50% on Delivery</MenuItem>
                                        <MenuItem value="100_after">100% After Delivery</MenuItem>
                                        <MenuItem value="other">Other</MenuItem>
                                    </TextField>
                                </Grid>

                                <Grid item xs={12}>
                                    <Divider sx={{ my: 2 }}><Chip label="Update Documents" /></Divider>
                                </Grid>

                                {[
                                    { id: 'technicalProposal', label: 'Technical Proposal', type: 'technical_proposal' },
                                    { id: 'financialProposal', label: 'Financial Proposal', type: 'financial_proposal' },
                                    { id: 'taxClearance', label: 'Tax Clearance Certificate', type: 'tax_clearance' }
                                ].map((doc) => (
                                    <Grid item xs={12} key={doc.id}>
                                        <Paper variant="outlined" sx={{ p: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                            <Box>
                                                <Typography variant="subtitle2">{doc.label}</Typography>
                                                {bidData[doc.id] ? (
                                                    <Typography variant="caption" color="primary.main">{bidData[doc.id].name} (New)</Typography>
                                                ) : existingDocuments.find(d => d.type === doc.type) ? (
                                                    <Typography variant="caption" color="success.main">Current: {existingDocuments.find(d => d.type === doc.type).name}</Typography>
                                                ) : (
                                                    <Typography variant="caption" color="error.main">Missing</Typography>
                                                )}
                                            </Box>
                                            <Button component="label" variant="outlined" size="small" startIcon={<CloudUploadIcon />}>
                                                Replace
                                                <input type="file" hidden onChange={(e) => handleFileUpload(doc.id, e.target.files)} />
                                            </Button>
                                        </Paper>
                                    </Grid>
                                ))}

                                <Grid item xs={12}>
                                    <Button
                                        fullWidth
                                        variant="contained"
                                        size="large"
                                        onClick={submitUpdate}
                                        disabled={submitting}
                                        startIcon={submitting ? <CircularProgress size={20} color="inherit" /> : <SendIcon />}
                                        sx={{ mt: 2 }}
                                    >
                                        {submitting ? 'Updating Bid...' : 'Update Bid Submission'}
                                    </Button>
                                </Grid>
                            </Grid>
                        </Paper>
                    </Grid>

                    <Grid item xs={12} md={5}>
                        <Paper variant="outlined" sx={{ p: 3, borderRadius: 2 }}>
                            <Typography variant="h6" fontWeight="bold" gutterBottom>Current Documents</Typography>
                            <List dense>
                                {existingDocuments.map((doc, index) => (
                                    <ListItem key={index} divider>
                                        <ListItemIcon><FileIcon color="primary" /></ListItemIcon>
                                        <ListItemText primary={doc.name} secondary={doc.type.replace('_', ' ')} />
                                        <ListItemSecondaryAction>
                                            <IconButton edge="end" size="small" color="error" onClick={() => removeExistingDocument(index)}>
                                                <DeleteIcon />
                                            </IconButton>
                                        </ListItemSecondaryAction>
                                    </ListItem>
                                ))}
                            </List>
                        </Paper>
                    </Grid>
                </Grid>
            </Paper>
        </Container>
    );
};

export default EditBid;
