import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
    Box,
    Container,
    Paper,
    Typography,
    Grid,
    Chip,
    Button,
    Divider,
    CircularProgress,
    Alert,
    Stack,
    Card,
    CardContent,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    LinearProgress,
    Avatar,
    List,
    Tooltip
} from '@mui/material';
import {
    CalendarToday as CalendarIcon,
    AttachMoney as MoneyIcon,
    Description as DescriptionIcon,
    Category as CategoryIcon,
    ArrowBack as ArrowBackIcon,
    Download as DownloadIcon,
    Gavel as GavelIcon,
    EmojiEvents as TrophyIcon,
    FactCheck as FactCheckIcon,
    TrendingUp as TrendingUpIcon,
    Lock as LockIcon,
    Payment as PaymentIcon
} from '@mui/icons-material';
import { useAuth } from '../auth/AuthContext';
import TelebirrMockPayment from '../payment/TelebirrMockPayment';
import { API_BASE_URL } from '../../config/api';

const TenderDetails = () => {
    const { tenderId } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();
    const [tender, setTender] = useState(null);
    const [bids, setBids] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [hasPaid, setHasPaid] = useState(false);
    const [paymentModalOpen, setPaymentModalOpen] = useState(false);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const token = sessionStorage.getItem('token');
                const [tenderRes, bidsRes] = await Promise.all([
                    fetch(`${API_BASE_URL}/api/tenders/${tenderId}`, {
                        headers: { Authorization: `Bearer ${token}` }
                    }),
                    fetch(`${API_BASE_URL}/api/bids`, {
                        headers: { Authorization: `Bearer ${token}` }
                    })
                ]);

                const tenderData = await tenderRes.json();
                const bidsData = await bidsRes.json();

                if (tenderData.success && bidsData.success) {
                    setTender(tenderData.data);
                    // Filter bids for this tender and sort by total score
                    const tenderBids = bidsData.data
                        .filter(bid => (bid.tender?._id || bid.tender) === tenderId)
                        .sort((a, b) => (b.totalScore || 0) - (a.totalScore || 0));
                    setBids(tenderBids);
                } else {
                    setError('Failed to fetch data');
                }
            } catch (err) {
                console.error('Error fetching data:', err);
                setError('Error connecting to server');
            } finally {
                setLoading(false);
            }
        };

        const checkPayment = async () => {
            if (user?.role === 'bidder') {
                try {
                    const token = sessionStorage.getItem('token');
                    const res = await fetch(`${API_BASE_URL}/api/payments/verify-document-access/${tenderId}`, {
                        headers: { Authorization: `Bearer ${token}` }
                    });
                    const data = await res.json();
                    if (data.success && data.hasAccess) {
                        setHasPaid(true);
                    }
                } catch (err) {
                    console.error('Error checking payment:', err);
                }
            }
        };

        if (tenderId) {
            fetchData();
            checkPayment();
        }
    }, [tenderId, user]);

    const handlePaymentSuccess = (paymentData) => {
        console.log('Payment successful:', paymentData);
        setHasPaid(true);
        setPaymentModalOpen(false);
        alert('✅ Payment of ETB 50 successful! Tender documents and bidding are now unlocked.');
    };

    if (loading) return (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
            <CircularProgress />
        </Box>
    );

    if (error) return (
        <Container maxWidth="lg" sx={{ py: 4 }}>
            <Alert severity="error">{error}</Alert>
            <Button startIcon={<ArrowBackIcon />} onClick={() => navigate(-1)} sx={{ mt: 2 }}>
                Go Back
            </Button>
        </Container>
    );

    if (!tender) return null;

    const getScoreColor = (score) => {
        if (score >= 80) return 'success';
        if (score >= 60) return 'warning';
        return 'error';
    };

    return (
        <Container maxWidth="xl" sx={{ py: 4 }}>
            <Button
                startIcon={<ArrowBackIcon />}
                onClick={() => navigate(-1)}
                sx={{ mb: 3 }}
            >
                Back to List
            </Button>

            <Grid container spacing={4}>
                {/* Left Column: Tender Info */}
                <Grid item xs={12} lg={8}>
                    <Paper elevation={0} sx={{ p: 4, borderRadius: 4, border: '1px solid', borderColor: 'divider', mb: 4 }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 3 }}>
                            <Box>
                                <Chip
                                    label={tender.status}
                                    color={tender.status === 'open' ? 'success' : 'default'}
                                    size="small"
                                    sx={{ mb: 1, textTransform: 'uppercase', fontWeight: 'bold' }}
                                />
                                <Typography variant="h4" fontWeight="bold" gutterBottom>
                                    {tender.title}
                                </Typography>
                                <Typography variant="subtitle1" color="text.secondary">
                                    Reference: #{tender.tenderNumber || 'N/A'}
                                </Typography>
                            </Box>

                        </Box>

                        <Divider sx={{ my: 3 }} />

                        <Typography variant="h6" fontWeight="bold" gutterBottom>Description</Typography>
                        <Typography paragraph color="text.secondary" sx={{ whiteSpace: 'pre-wrap' }}>
                            {tender.description}
                        </Typography>

                        <Box sx={{ mt: 4 }}>
                            <Typography variant="h6" fontWeight="bold" gutterBottom>Requirements</Typography>
                            <Typography paragraph color="text.secondary">
                                {tender.requirements || 'No specific requirements listed.'}
                            </Typography>
                        </Box>
                    </Paper>

                    {/* Evaluation Results Section */}
                    <Paper elevation={0} sx={{ p: 4, borderRadius: 4, border: '1px solid', borderColor: 'divider' }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
                            <FactCheckIcon color="primary" fontSize="large" />
                            <Typography variant="h5" fontWeight="bold">
                                Evaluation Results
                            </Typography>
                        </Box>

                        {bids.length === 0 ? (
                            <Alert severity="info">No bids have been submitted for this tender yet.</Alert>
                        ) : (
                            <TableContainer>
                                <Table>
                                    <TableHead>
                                        <TableRow>
                                            <TableCell>Rank</TableCell>
                                            <TableCell>Bidder</TableCell>
                                            <TableCell align="right">Technical Score</TableCell>
                                            <TableCell align="right">Financial Score</TableCell>
                                            <TableCell align="right">Tender Score</TableCell>
                                            <TableCell align="center">Physical Inspection</TableCell>
                                            <TableCell align="center">Status</TableCell>
                                        </TableRow>
                                    </TableHead>
                                    <TableBody>
                                        {bids.map((bid, index) => (
                                            <TableRow key={bid._id} hover sx={{ bgcolor: index === 0 && bid.status === 'awarded' ? 'success.lighter' : 'inherit' }}>
                                                <TableCell>
                                                    {index === 0 ? (
                                                        <Avatar sx={{ bgcolor: 'gold', width: 32, height: 32, fontSize: 16 }}>1</Avatar>
                                                    ) : (
                                                        <Avatar sx={{ bgcolor: 'grey.300', width: 32, height: 32, fontSize: 16 }}>{index + 1}</Avatar>
                                                    )}
                                                </TableCell>
                                                <TableCell>
                                                    <Typography fontWeight="bold">{bid.bidderName}</Typography>
                                                    <Typography variant="caption" color="text.secondary">
                                                        Bid: ETB {bid.proposedAmount?.toLocaleString()}
                                                    </Typography>
                                                </TableCell>
                                                <TableCell align="right">
                                                    <Typography fontWeight="medium">{bid.technicalScore || 0}</Typography>
                                                </TableCell>
                                                <TableCell align="right">
                                                    <Typography fontWeight="medium">{bid.financialScore || 0}</Typography>
                                                </TableCell>
                                                <TableCell align="right">
                                                    <Typography fontWeight="medium" color="secondary.main">
                                                        {Math.round(((bid.complianceScore || 0) + (bid.qualityScore || 0) + (bid.deliveryScore || 0)) / 3)}
                                                    </Typography>
                                                </TableCell>
                                                <TableCell align="center">
                                                    {bid.status === 'awarded' && (
                                                        <Tooltip title={
                                                            <Box sx={{ p: 1 }}>
                                                                <Typography variant="subtitle2" fontWeight="bold">Inspection Comments:</Typography>
                                                                <Typography variant="body2">{bid.physicalInspection?.comments || "No comments provided."}</Typography>
                                                                {bid.physicalInspection?.inspectorName && (
                                                                    <Typography variant="caption" display="block" sx={{ mt: 1, opacity: 0.8 }}>
                                                                        Inspector: {bid.physicalInspection.inspectorName}
                                                                    </Typography>
                                                                )}
                                                            </Box>
                                                        } arrow>
                                                            <Chip
                                                                label={bid.physicalInspection?.status === 'passed' ? 'Verified' : bid.physicalInspection?.status === 'failed' ? 'Error Found' : 'Pending'}
                                                                color={bid.physicalInspection?.status === 'passed' ? 'success' : bid.physicalInspection?.status === 'failed' ? 'error' : 'warning'}
                                                                size="small"
                                                                variant={bid.physicalInspection?.status ? 'filled' : 'outlined'}
                                                            />
                                                        </Tooltip>
                                                    )}
                                                </TableCell>
                                                <TableCell align="center">
                                                    {bid.status === 'awarded' ? (
                                                        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.5 }}>
                                                            <Chip
                                                                icon={<TrophyIcon />}
                                                                label={bid.awardStatus === 'accepted' ? 'Winner (Accepted)' : bid.awardStatus === 'declined' ? 'Award Declined' : bid.awardStatus === 'expired' ? 'Award Expired' : 'Winner (Pending)'}
                                                                color={bid.awardStatus === 'accepted' ? 'success' : bid.awardStatus === 'declined' ? 'error' : bid.awardStatus === 'expired' ? 'default' : 'info'}
                                                                size="small"
                                                            />
                                                            {bid.respondedAt && (
                                                                <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.65rem' }}>
                                                                    {new Date(bid.respondedAt).toLocaleString()}
                                                                </Typography>
                                                            )}
                                                        </Box>
                                                    ) : bid.recommendation === 'accept' ? (
                                                        <Chip label="Recommended" color="info" size="small" />
                                                    ) : (
                                                        <Chip label={bid.status} size="small" variant="outlined" />
                                                    )}
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </TableContainer>
                        )}
                    </Paper>
                </Grid>

                {/* Right Column: Key Info */}
                <Grid item xs={12} lg={4}>
                    <Paper variant="outlined" sx={{ p: 3, borderRadius: 2, bgcolor: 'grey.50', mb: 3 }}>
                        <Typography variant="subtitle1" fontWeight="bold" gutterBottom>Key Information</Typography>

                        <Stack spacing={2} sx={{ mt: 2 }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                                <CalendarIcon color="action" />
                                <Box>
                                    <Typography variant="caption" display="block" color="text.secondary">Closing Date</Typography>
                                    <Typography variant="body2" fontWeight="medium">
                                        {new Date(tender.closingDate || tender.deadline).toLocaleDateString()}
                                    </Typography>
                                </Box>
                            </Box>

                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                                <CategoryIcon color="action" />
                                <Box>
                                    <Typography variant="caption" display="block" color="text.secondary">Category</Typography>
                                    <Typography variant="body2" fontWeight="medium" sx={{ textTransform: 'capitalize' }}>
                                        {tender.category || 'General'}
                                    </Typography>
                                </Box>
                            </Box>

                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                                <GavelIcon color="action" />
                                <Box>
                                    <Typography variant="caption" display="block" color="text.secondary">Evaluation Method</Typography>
                                    <Typography variant="body2" fontWeight="medium">
                                        Quality & Cost Based
                                    </Typography>
                                </Box>
                            </Box>
                        </Stack>
                    </Paper>

                    <Paper variant="outlined" sx={{ p: 3, borderRadius: 2, mb: 3 }}>
                        <Typography variant="subtitle1" fontWeight="bold" gutterBottom>
                            <TrendingUpIcon sx={{ verticalAlign: 'middle', mr: 1 }} />
                            Tender Statistics
                        </Typography>
                        <Stack spacing={2} sx={{ mt: 2 }}>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                <Typography variant="body2" color="text.secondary">Total Bids</Typography>
                                <Typography variant="body2" fontWeight="bold">{bids.length}</Typography>
                            </Box>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                <Typography variant="body2" color="text.secondary">Highest Score</Typography>
                                <Typography variant="body2" fontWeight="bold" color="success.main">
                                    {bids.length > 0 ? Math.max(...bids.map(b => b.totalScore || 0)) : 0}
                                </Typography>
                            </Box>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                <Typography variant="body2" color="text.secondary">Lowest Bid</Typography>
                                <Typography variant="body2" fontWeight="bold">
                                    ETB {bids.length > 0 ? Math.min(...bids.map(b => b.proposedAmount || 0)).toLocaleString() : 0}
                                </Typography>
                            </Box>
                        </Stack>
                    </Paper>

                    {user?.role === 'bidder' && !hasPaid ? (
                        <Paper variant="outlined" sx={{ p: 3, borderRadius: 2, bgcolor: '#fff', border: '2px solid', borderColor: 'warning.main', mb: 3 }}>
                            <Typography variant="subtitle1" fontWeight="bold" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1, color: 'warning.dark' }}>
                                <LockIcon color="warning" /> Payment Required
                            </Typography>
                            <Typography variant="body2" color="text.secondary" paragraph>
                                You must pay a <strong>Tender Fee of ETB 50</strong> to download documents and place a bid for this tender.
                            </Typography>

                            <TelebirrMockPayment
                                inline={true}
                                amount={50}
                                tenderId={tenderId}
                                initialPhone={user?.phoneNumber}
                                onSuccess={handlePaymentSuccess}
                            />
                        </Paper>
                    ) : user?.role === 'bidder' && hasPaid ? (
                        <Alert severity="success" sx={{ mb: 3, borderRadius: 2 }}>
                            ✅ <strong>Payment Verified:</strong> You have full access to this tender.
                        </Alert>
                    ) : null}

                    {/* Tender Documents List */}
                    {hasPaid || ['admin', 'purchasing_officer', 'finance_officer', 'tender_committee', 'technical_evaluator'].includes(user?.role) ? (
                        <Paper variant="outlined" sx={{ p: 3, borderRadius: 2, mb: 3 }}>
                            <Typography variant="subtitle1" fontWeight="bold" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                <DescriptionIcon color="primary" /> Tender Documents
                            </Typography>
                            <List>
                                {(tender.documents && tender.documents.length > 0) ? (
                                    tender.documents.map((doc, index) => (
                                        <Paper key={doc._id || index} variant="outlined" sx={{ mb: 1, p: 1.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between', bgcolor: 'grey.50' }}>
                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                                                <DescriptionIcon color="action" />
                                                <Box>
                                                    <Typography variant="body2" fontWeight="bold">{doc.name}</Typography>
                                                    <Typography variant="caption" color="text.secondary">{doc.type} • {doc.size ? `${(doc.size / 1024).toFixed(1)} KB` : 'N/A'}</Typography>
                                                </Box>
                                            </Box>
                                            <Button
                                                size="small"
                                                startIcon={<DownloadIcon />}
                                                onClick={() => {
                                                    const url = doc.url.startsWith('http') ? doc.url : `${API_BASE_URL}${doc.url.startsWith('/') ? '' : '/'}${doc.url}`;
                                                    window.open(url, '_blank');
                                                }}
                                            >
                                                Download
                                            </Button>
                                        </Paper>
                                    ))
                                ) : tender.tenderDocument ? (
                                    <Paper variant="outlined" sx={{ mb: 1, p: 1.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between', bgcolor: 'grey.50' }}>
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                                            <DescriptionIcon color="action" />
                                            <Box>
                                                <Typography variant="body2" fontWeight="bold">Tender Document</Typography>
                                            </Box>
                                        </Box>
                                        <Button
                                            size="small"
                                            startIcon={<DownloadIcon />}
                                            onClick={() => {
                                                const url = tender.tenderDocument.startsWith('http') ? tender.tenderDocument : `${API_BASE_URL}${tender.tenderDocument.startsWith('/') ? '' : '/'}${tender.tenderDocument}`;
                                                window.open(url, '_blank');
                                            }}
                                        >
                                            Download
                                        </Button>
                                    </Paper>
                                ) : (
                                    <Typography variant="body2" color="text.secondary">No documents available.</Typography>
                                )}
                            </List>
                        </Paper>
                    ) : (
                        <Button
                            variant="contained"
                            fullWidth
                            startIcon={<DownloadIcon />}
                            disabled={(!tender.tenderDocument && (!tender.documents || tender.documents.length === 0)) || (user?.role === 'bidder' && !hasPaid)}
                            onClick={() => {
                                alert('Please pay the tender fee to access documents.');
                            }}
                            sx={{ mb: 2 }}
                        >
                            Pay to Download Documents
                        </Button>
                    )}

                    {user?.role === 'bidder' && (
                        <Button
                            variant="outlined"
                            fullWidth
                            color="primary"
                            size="large"
                            disabled={!hasPaid || tender.status !== 'open'}
                            onClick={() => navigate(`/dashboard/place-bid/${tenderId}`)}
                            sx={{ fontWeight: 'bold', borderWidth: 2, '&:hover': { borderWidth: 2 } }}
                        >
                            {hasPaid ? 'Place Your Bid' : 'Pay to Place Bid'}
                        </Button>
                    )}
                </Grid>
            </Grid>
        </Container>
    );
};

export default TenderDetails;


