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
    Lock as LockIcon
} from '@mui/icons-material';
import TelebirrMockPayment from '../payment/TelebirrMockPayment';
import { API_BASE_URL } from '../../config/api';

const PlaceBid = () => {
    const { user, refreshUser } = useAuth();
    const theme = useTheme();
    const { tenderId } = useParams();
    const navigate = useNavigate();

    const [tender, setTender] = useState(null);
    const [documents, setDocuments] = useState([]);
    const [hasAccess, setHasAccess] = useState(false);
    const [paymentRequired, setPaymentRequired] = useState(false);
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
    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (!user) {
            navigate('/login');
            return;
        }

        if (user.role !== 'bidder') {
            alert('Only bidders can place bids. Your role: ' + user.role);
            navigate('/dashboard');
            return;
        }

        if (!tenderId) {
            setTender(null);
            setLoading(false);
            return;
        }
        setLoading(true);
        const token = sessionStorage.getItem('token');

        // Check payment first
        // Use full URL to bypass proxy issues
        fetch(`${API_BASE_URL}/api/payments/verify-document-access/${tenderId}`, {
            headers: { Authorization: `Bearer ${token}` }
        })
            .then(res => res.json())
            .then(paymentData => {
                if (!paymentData.success || !paymentData.hasAccess) {
                    setPaymentRequired(true);
                    setLoading(false);
                    // Fetch tender details anyway to show what they are paying for
                    // Use full URL to bypass proxy issues
                    return fetch(`${API_BASE_URL}/api/tenders/${tenderId}`, {
                        headers: { Authorization: `Bearer ${token}` }
                    }).then(res => res.json());
                }

                setHasAccess(true);
                setPaymentRequired(false);

                // If paid, fetch tender details AND documents
                return Promise.all([
                    // Use full URL to bypass proxy issues
                    fetch(`${API_BASE_URL}/api/tenders/${tenderId}`, {
                        headers: { Authorization: `Bearer ${token}` }
                    }).then(res => res.json()),
                    fetch(`${API_BASE_URL}/api/tenders/${tenderId}/documents`, {
                        headers: { Authorization: `Bearer ${token}` }
                    }).then(res => res.json())
                ]);
            })
            .then(res => {
                if (Array.isArray(res)) {
                    const [tenderRes, docsRes] = res;
                    if (tenderRes && tenderRes.success) {
                        setTender(tenderRes.data);
                    }
                    if (docsRes && docsRes.success) {
                        setDocuments(docsRes.data || []);
                    }
                } else if (res && res.success) {
                    setTender(res.data);
                }
                setLoading(false);
            })
            .catch((err) => {
                console.error('Error fetching tender/documents:', err);
                setLoading(false);
            });
    }, [tenderId, user, navigate]);

    const handlePaymentSuccess = () => {
        setHasAccess(true);
        setPaymentRequired(false);
        // Refresh documents
        const token = sessionStorage.getItem('token');
        // Use full URL to bypass proxy issues
        fetch(`${API_BASE_URL}/api/tenders/${tenderId}/documents`, {
            headers: { Authorization: `Bearer ${token}` }
        })
            .then(res => res.json())
            .then(docsRes => {
                if (docsRes.success) {
                    setDocuments(docsRes.data || []);
                }
            });
    };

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

    const calculateTotalAmount = () => {
        return bidData.bidAmount ? parseFloat(bidData.bidAmount).toLocaleString() : '0';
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
        if (parseInt(bidData.deliveryTime) <= 0) {
            alert("Delivery time must be a positive number");
            return false;
        }
        if (bidData.warranty && parseInt(bidData.warranty) < 0) {
            alert("Warranty period cannot be negative");
            return false;
        }
        if (!bidData.technicalProposal) {
            alert("Please upload technical proposal");
            return false;
        }
        if (!bidData.financialProposal) {
            alert("Please upload financial proposal");
            return false;
        }
        if (!bidData.taxClearance) {
            alert("Please upload tax clearance certificate");
            return false;
        }
        return true;
    };

    const submitBid = async () => {
        if (!validateBid()) return;

        if (!user) {
            const refreshedUser = refreshUser();
            if (!refreshedUser) {
                navigate('/login');
                return;
            }
        }

        const currentUser = user || refreshUser();
        if (currentUser.role !== 'bidder') {
            alert('Only bidders can place bids. Your role: ' + currentUser.role);
            navigate('/dashboard');
            return;
        }

        setSubmitting(true);
        try {
            // Helper to upload a single file and return its URL
            const uploadFile = async (file) => {
                if (!file) return null;
                const form = new FormData();
                form.append('file', file);
                form.append('bidderId', currentUser?._id || '');
                form.append('uploadedBy', currentUser?.profile?.fullName || 'Bidder');

                const token = sessionStorage.getItem('token');
                // Use full URL to bypass proxy issues
                const res = await fetch(`${API_BASE_URL}/api/documents/upload`, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${token}`
                    },
                    body: form
                });
                const json = await res.json();
                return json.fileUrl || json.url;
            };

            // Upload all documents first
            const documents = [];

            const uploadAndCollect = async (file, type, friendlyName) => {
                if (!file) return;
                const url = await uploadFile(file);
                if (url) {
                    documents.push({
                        name: friendlyName || file.name,
                        url: url,
                        type: type
                    });
                }
                return url;
            };

            // Upload Technical Proposal
            let proposalDocUrl = '';
            if (bidData.technicalProposal) {
                proposalDocUrl = await uploadAndCollect(bidData.technicalProposal, 'technical_proposal', 'Technical Proposal');
            }

            // Upload other documents
            await uploadAndCollect(bidData.financialProposal, 'financial_proposal', 'Financial Proposal');
            await uploadAndCollect(bidData.taxClearance, 'tax_clearance', 'Tax Clearance');

            for (const extra of (bidData.additionalDocuments || [])) {
                await uploadAndCollect(extra, 'additional', extra.name);
            }

            const bidSubmission = {
                tender: tender._id,
                bidderId: currentUser?.id || currentUser?._id, // Fix: use .id as provided by AuthContext
                bidderName: currentUser?.profile?.fullName || currentUser?.username || 'Unknown Bidder',
                proposedAmount: parseFloat(bidData.bidAmount),
                deliveryTime: bidData.deliveryTime,
                warranty: bidData.warranty,
                paymentTerms: bidData.paymentTerms,
                proposalDocument: proposalDocUrl, // Keep for backward compatibility/easy access
                documents: documents // Store all documents on the Bid
            };

            console.log('Submitting bid:', bidSubmission); // Debug log

            const token = sessionStorage.getItem('token');
            // Use full URL to bypass proxy issues
            const response = await fetch(`${API_BASE_URL}/api/bids`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(bidSubmission)
            });

            const result = await response.json();
            console.log('Bid submission result:', result); // Debug log

            if (result.success) {
                alert("🎉 Bid submitted successfully! Your documents will be visible to everyone after tender closing.");
                navigate('/dashboard/my-bids');
            } else {
                console.error('Bid submission failed:', result);
                alert("❌ Failed to submit bid: " + (result.message || result.error || 'Unknown error'));
            }
        } catch (error) {
            console.error("Bid submission error:", error);
            alert("❌ Failed to submit bid. Error: " + error.message);
        } finally {
            setSubmitting(false);
        }
    };

    const downloadDocument = (doc) => {
        alert(`📄 Downloading: ${doc.name}`);
    };

    if (loading) {
        return (
            <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
                <CircularProgress />
                <Typography sx={{ ml: 2 }}>Loading tender details...</Typography>
            </Box>
        );
    }

    if (!tender) {
        return (
            <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
                <Typography variant="h5" color="text.secondary">Tender not found</Typography>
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
                        background: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.primary.dark} 100%)`,
                        color: 'white',
                        position: 'relative',
                        overflow: 'hidden',
                        boxShadow: '0 10px 40px rgba(0,0,0,0.1)'
                    }}
                >
                    <Box
                        sx={{
                            position: 'absolute',
                            top: '-50%',
                            right: '-10%',
                            width: 300,
                            height: 300,
                            background: 'radial-gradient(circle, rgba(255,255,255,0.1) 0%, transparent 70%)',
                            borderRadius: '50%'
                        }}
                    />
                    <Box sx={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', gap: 3 }}>
                        <Box
                            sx={{
                                width: 70,
                                height: 70,
                                bgcolor: 'rgba(255, 255, 255, 0.2)',
                                backdropFilter: 'blur(10px)',
                                borderRadius: 3,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                color: 'white',
                                border: '1px solid rgba(255, 255, 255, 0.3)',
                                boxShadow: 2
                            }}
                        >
                            <BusinessIcon fontSize="large" />
                        </Box>
                        <Box>
                            <Typography variant="h4" fontWeight="bold" gutterBottom>
                                Place Bid
                            </Typography>
                            <Typography variant="body1" sx={{ opacity: 0.9 }}>
                                Submit your bid for: <strong>{tender.title}</strong>
                            </Typography>
                        </Box>
                    </Box>
                </Paper>

                <Grid container spacing={4}>
                    {/* Left Column - Tender Information */}
                    <Grid item xs={12} md={5}>
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                            {/* Tender Details Card */}
                            <Paper variant="outlined" sx={{ p: 3, borderRadius: 2, bgcolor: 'grey.50' }}>
                                <Typography variant="h6" fontWeight="bold" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                    <DescriptionIcon color="primary" /> Tender Details
                                </Typography>
                                <List dense>
                                    <ListItem disableGutters>
                                        <ListItemText
                                            primary="Reference Number"
                                            secondary={tender.referenceNumber}
                                            primaryTypographyProps={{ variant: 'body2', color: 'text.secondary' }}
                                            secondaryTypographyProps={{ variant: 'body1', fontWeight: 500, color: 'text.primary' }}
                                        />
                                    </ListItem>
                                    <Divider component="li" />
                                    <ListItem disableGutters>
                                        <ListItemText
                                            primary="Category"
                                            secondary={tender.category}
                                            primaryTypographyProps={{ variant: 'body2', color: 'text.secondary' }}
                                            secondaryTypographyProps={{ variant: 'body1', fontWeight: 500, color: 'text.primary' }}
                                        />
                                    </ListItem>
                                    <Divider component="li" />

                                    <ListItem disableGutters>
                                        <ListItemText
                                            primary="Closing Date"
                                            secondary={tender.closingDate}
                                            primaryTypographyProps={{ variant: 'body2', color: 'text.secondary' }}
                                            secondaryTypographyProps={{ variant: 'body1', fontWeight: 500, color: 'error.main' }}
                                        />
                                    </ListItem>
                                </List>
                            </Paper>

                            {/* Items to Supply */}
                            <Paper variant="outlined" sx={{ p: 3, borderRadius: 2, bgcolor: 'grey.50' }}>
                                <Typography variant="h6" fontWeight="bold" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                    <CategoryIcon color="primary" /> Items to Supply
                                </Typography>
                                <List>
                                    {(tender.items || []).map((item, index) => (
                                        <Paper key={item.id || index} elevation={0} sx={{ p: 2, mb: 1, border: '1px solid', borderColor: 'divider' }}>
                                            <Typography variant="subtitle1" fontWeight="600">{item.name}</Typography>
                                            <Typography variant="body2" color="text.secondary" paragraph>{item.description}</Typography>
                                            <Chip size="small" label={`Qty: ${item.quantity} ${item.unit}`} color="primary" variant="outlined" />
                                        </Paper>
                                    ))}
                                </List>
                            </Paper>

                            {/* Tender Documents - Secure Access */}
                            <Paper variant="outlined" sx={{ p: 3, borderRadius: 2, bgcolor: hasAccess ? 'success.lighter' : 'warning.lighter', border: '2px solid', borderColor: hasAccess ? 'success.main' : 'warning.main' }}>
                                <Typography variant="h6" fontWeight="bold" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1, color: hasAccess ? 'success.dark' : 'warning.dark' }}>
                                    {hasAccess ? <CheckCircleIcon color="success" /> : <FileIcon color="warning" />} Tender Documents
                                </Typography>

                                {hasAccess ? (
                                    <>
                                        <Typography variant="body2" color="text.secondary" paragraph>
                                            You have full access to the following <strong>{documents.length} document(s)</strong>:
                                        </Typography>
                                        <List dense>
                                            {documents.map((doc, index) => (
                                                <Paper key={doc._id || index} variant="outlined" sx={{ mb: 1, p: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between', bgcolor: 'white' }}>
                                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                                        <FileIcon color="primary" fontSize="small" />
                                                        <Box>
                                                            <Typography variant="body2" fontWeight="bold" noWrap sx={{ maxWidth: 150 }}>
                                                                {doc.name}
                                                            </Typography>
                                                            <Typography variant="caption" color="text.secondary">
                                                                {doc.type}
                                                            </Typography>
                                                        </Box>
                                                    </Box>
                                                    <IconButton
                                                        size="small"
                                                        color="primary"
                                                        onClick={() => {
                                                            const url = doc.url.startsWith('http') ? doc.url : `${API_BASE_URL}${doc.url.startsWith('/') ? '' : '/'}${doc.url}`;
                                                            window.open(url, '_blank');
                                                        }}
                                                        title="Download"
                                                    >
                                                        <CloudDownloadIcon />
                                                    </IconButton>
                                                </Paper>
                                            ))}
                                        </List>
                                        {documents.length === 0 && (
                                            <Typography variant="caption" color="text.secondary">
                                                No documents uploaded for this tender.
                                            </Typography>
                                        )}
                                    </>
                                ) : (
                                    <>
                                        <Typography variant="body2" color="text.secondary" paragraph>
                                            This tender has <strong>{tender.documents?.length || 0} document(s)</strong> available for download.
                                        </Typography>
                                        <Alert severity="warning" sx={{ mb: 2 }}>
                                            🔒 <strong>Payment Required:</strong> To access and download tender documents, you must pay ETB 50 via our secure payment system.
                                        </Alert>
                                    </>
                                )}
                            </Paper>
                        </Box>
                    </Grid>

                    {/* Right Column - Bid Form OR Payment Flow */}
                    <Grid item xs={12} md={7}>
                        {paymentRequired ? (
                            <Paper elevation={3} sx={{ p: 4, borderRadius: 2, bgcolor: '#fff', border: '1px solid #e0e0e0' }}>
                                <Box sx={{ textAlign: 'center', mb: 4 }}>
                                    <LockIcon sx={{ fontSize: 60, color: 'warning.main', mb: 2 }} />
                                    <Typography variant="h5" fontWeight="bold" gutterBottom>
                                        Payment Required
                                    </Typography>
                                    <Typography variant="body1" color="text.secondary">
                                        You must pay the <strong>ETB 50.00</strong> tender document fee before you can submit a bid for this tender.
                                    </Typography>
                                </Box>

                                <TelebirrMockPayment
                                    inline={true}
                                    amount={50}
                                    tenderId={tenderId}
                                    initialPhone={user?.phoneNumber}
                                    onSuccess={handlePaymentSuccess}
                                />

                                <Box sx={{ mt: 3, textAlign: 'center' }}>
                                    <Typography variant="caption" color="text.secondary">
                                        Secure payment powered by Telebirr Mock Gateway
                                    </Typography>
                                </Box>
                            </Paper>
                        ) : (
                            <Paper elevation={3} sx={{ p: 4, borderRadius: 2, bgcolor: '#f8fafc' }}>
                                <Typography variant="h5" fontWeight="bold" color="primary" gutterBottom sx={{ mb: 3 }}>
                                    Bid Submission Form
                                </Typography>

                                <Grid container spacing={3}>
                                    <Grid item xs={12}>
                                        <TextField
                                            fullWidth
                                            label="Total Bid Amount (ETB)"
                                            type="number"
                                            value={bidData.bidAmount}
                                            onChange={(e) => handleInputChange('bidAmount', e.target.value)}
                                            InputProps={{
                                                startAdornment: <InputAdornment position="start"><Typography variant="body2" fontWeight="bold" color="text.secondary">ETB</Typography></InputAdornment>,
                                            }}
                                            helperText={bidData.bidAmount && `Total Amount: ETB ${calculateTotalAmount()}`}
                                        />
                                    </Grid>

                                    <Grid item xs={12} md={6}>
                                        <TextField
                                            fullWidth
                                            label="Delivery Time (Days)"
                                            type="number"
                                            value={bidData.deliveryTime}
                                            onChange={(e) => handleInputChange('deliveryTime', e.target.value)}
                                            InputProps={{
                                                startAdornment: <InputAdornment position="start"><TimerIcon /></InputAdornment>,
                                            }}
                                        />
                                    </Grid>

                                    <Grid item xs={12} md={6}>
                                        <TextField
                                            fullWidth
                                            label="Warranty Period (Months)"
                                            type="number"
                                            value={bidData.warranty}
                                            onChange={(e) => handleInputChange('warranty', e.target.value)}
                                            InputProps={{
                                                startAdornment: <InputAdornment position="start"><SecurityIcon /></InputAdornment>,
                                            }}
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
                                            <MenuItem value="">Select Payment Terms</MenuItem>
                                            <MenuItem value="30_70">30% Advance, 70% on Delivery</MenuItem>
                                            <MenuItem value="40_60">40% Advance, 60% on Delivery</MenuItem>
                                            <MenuItem value="50_50">50% Advance, 50% on Delivery</MenuItem>
                                            <MenuItem value="100_after">100% After Delivery</MenuItem>
                                            <MenuItem value="other">Other (Specify in proposal)</MenuItem>
                                        </TextField>
                                    </Grid>

                                    <Grid item xs={12}>
                                        <Divider sx={{ my: 2 }}>
                                            <Chip label="Required Documents" />
                                        </Divider>
                                    </Grid>

                                    {[
                                        { id: 'technicalProposal', label: 'Technical Proposal', icon: <AssignmentIcon /> },
                                        { id: 'financialProposal', label: 'Financial Proposal', icon: <AttachMoneyIcon /> },
                                        { id: 'taxClearance', label: 'Tax Clearance Certificate', icon: <DescriptionIcon /> }
                                    ].map((doc) => (
                                        <Grid item xs={12} key={doc.id}>
                                            <Paper variant="outlined" sx={{ p: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                                                    {doc.icon}
                                                    <Box>
                                                        <Typography variant="subtitle2">{doc.label}</Typography>
                                                        {bidData[doc.id] && (
                                                            <Typography variant="caption" color="success.main" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                                                <CheckCircleIcon fontSize="inherit" /> {bidData[doc.id].name}
                                                            </Typography>
                                                        )}
                                                    </Box>
                                                </Box>
                                                <Button
                                                    component="label"
                                                    variant="outlined"
                                                    size="small"
                                                    startIcon={<CloudUploadIcon />}
                                                >
                                                    Upload
                                                    <input
                                                        type="file"
                                                        hidden
                                                        accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.png"
                                                        onChange={(e) => handleFileUpload(doc.id, e.target.files)}
                                                    />
                                                </Button>
                                            </Paper>
                                        </Grid>
                                    ))}

                                    <Grid item xs={12}>
                                        <Divider sx={{ my: 2 }}>
                                            <Chip label="Additional Documents (Optional)" />
                                        </Divider>
                                    </Grid>

                                    <Grid item xs={12}>
                                        <Paper variant="outlined" sx={{ p: 2, textAlign: 'center', borderStyle: 'dashed' }}>
                                            <Button
                                                component="label"
                                                startIcon={<CloudUploadIcon />}
                                            >
                                                Upload Additional Documents
                                                <input
                                                    type="file"
                                                    hidden
                                                    multiple
                                                    onChange={(e) => handleAdditionalDocument(e.target.files)}
                                                />
                                            </Button>
                                        </Paper>

                                        {bidData.additionalDocuments.length > 0 && (
                                            <List dense>
                                                {bidData.additionalDocuments.map((doc, index) => (
                                                    <ListItem key={index}>
                                                        <ListItemIcon><FileIcon /></ListItemIcon>
                                                        <ListItemText primary={doc.name} />
                                                        <ListItemSecondaryAction>
                                                            <IconButton edge="end" size="small" color="error" onClick={() => removeAdditionalDocument(index)}>
                                                                <DeleteIcon />
                                                            </IconButton>
                                                        </ListItemSecondaryAction>
                                                    </ListItem>
                                                ))}
                                            </List>
                                        )}
                                    </Grid>

                                    <Grid item xs={12}>
                                        <Button
                                            fullWidth
                                            variant="contained"
                                            size="large"
                                            onClick={submitBid}
                                            disabled={submitting}
                                            startIcon={submitting ? <CircularProgress size={20} color="inherit" /> : <SendIcon />}
                                            sx={{ mt: 2, py: 1.5, fontSize: '1.1rem' }}
                                        >
                                            {submitting ? 'Submitting Bid...' : 'Submit Bid'}
                                        </Button>
                                    </Grid>

                                </Grid>
                            </Paper>
                        )}
                    </Grid>
                </Grid>
            </Paper>
        </Container>
    );
};

export default PlaceBid;


