import { API_BASE_URL } from '../../config/api';
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
    Box,
    Container,
    Paper,
    Typography,
    Grid,
    Card,
    CardContent,
    Avatar,
    Button,
    Chip,
    IconButton,
    Divider,
    CircularProgress,
    useTheme,
    Stack,
    Alert
} from '@mui/material';
import {
    Description as DescriptionIcon,
    PictureAsPdf as PdfIcon,
    Image as ImageIcon,
    InsertDriveFile as FileIcon,
    CloudDownload as DownloadIcon,
    ArrowBack as ArrowBackIcon,
    Business as BusinessIcon,
    AttachFile as AttachFileIcon,
    Folder as FolderIcon,
    Lock as LockIcon
} from '@mui/icons-material';

const CommitteeDocumentView = () => {
    const { tenderId } = useParams();
    const navigate = useNavigate();
    const theme = useTheme();
    const [tender, setTender] = useState(null);
    const [bids, setBids] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [tenderRes, bidsRes] = await Promise.all([
                    fetch(`${API_BASE_URL}/api/tenders/${tenderId}`),
                    fetch(`${API_BASE_URL}/api/bids`)
                ]);

                const tenderData = await tenderRes.json();
                const bidsData = await bidsRes.json();

                if (tenderData.success) {
                    setTender(tenderData.data);
                }

                if (bidsData.success) {
                    // Filter bids for this tender
                    const tenderBids = bidsData.data.filter(bid =>
                        (bid.tender?._id === tenderId) || (bid.tender === tenderId)
                    );
                    setBids(tenderBids);
                }
            } catch (error) {
                console.error('Error fetching data:', error);
            } finally {
                setLoading(false);
            }
        };

        if (tenderId) {
            fetchData();
        }
    }, [tenderId]);

    const getFileIcon = (fileName) => {
        if (!fileName) return <FileIcon />;
        const ext = fileName.split('.').pop().toLowerCase();
        if (['pdf'].includes(ext)) return <PdfIcon color="error" />;
        if (['jpg', 'jpeg', 'png', 'gif'].includes(ext)) return <ImageIcon color="primary" />;
        if (['doc', 'docx'].includes(ext)) return <DescriptionIcon color="primary" />;
        return <FileIcon color="action" />;
    };

    const handleDownload = (url, name) => {
        // Create a temporary anchor tag to trigger download
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', name);
        link.setAttribute('target', '_blank');
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    if (loading) {
        return (
            <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '80vh' }}>
                <CircularProgress size={60} thickness={4} sx={{ color: theme.palette.secondary.main }} />
            </Box>
        );
    }

    if (!tender) {
        return (
            <Container maxWidth="md" sx={{ mt: 10, textAlign: 'center' }}>
                <Typography variant="h4" color="error">Tender not found</Typography>
                <Button startIcon={<ArrowBackIcon />} onClick={() => navigate(-1)} sx={{ mt: 2 }}>
                    Go Back
                </Button>
            </Container>
        );
    }

    // Security Check: Only allow viewing if tender is closed
    if (tender.status !== 'closed') {
        return (
            <Container maxWidth="md" sx={{ mt: 10 }}>
                <Paper elevation={3} sx={{ p: 5, textAlign: 'center', borderRadius: 4 }}>
                    <LockIcon sx={{ fontSize: 60, color: 'warning.main', mb: 2 }} />
                    <Typography variant="h4" gutterBottom fontWeight="bold">Access Restricted</Typography>
                    <Typography variant="body1" color="text.secondary" paragraph>
                        Tender documents are sealed and cannot be viewed until the tender is officially <strong>closed</strong>.
                    </Typography>
                    <Alert severity="info" sx={{ mb: 3, justifyContent: 'center' }}>
                        Current Status: <strong>{tender.status.toUpperCase()}</strong> — Closing Date: {new Date(tender.closingDate).toLocaleDateString()}
                    </Alert>
                    <Button variant="contained" startIcon={<ArrowBackIcon />} onClick={() => navigate(-1)}>
                        Return to Dashboard
                    </Button>
                </Paper>
            </Container>
        );
    }

    return (
        <Box sx={{
            minHeight: '100vh',
            bgcolor: '#f8f9fa',
            pb: 8,
            backgroundImage: `radial-gradient(circle at 10% 20%, rgba(255, 230, 240, 0.4) 0%, rgba(230, 240, 255, 0.4) 90%)`
        }}>
            {/* Hero Header */}
            <Box sx={{
                background: `linear-gradient(135deg, ${theme.palette.secondary.main} 0%, ${theme.palette.primary.main} 100%)`,
                pt: 8,
                pb: 12,
                px: 4,
                color: 'white',
                borderRadius: '0 0 50px 50px',
                mb: -6,
                boxShadow: '0 10px 30px rgba(0,0,0,0.1)'
            }}>
                <Container maxWidth="xl">
                    <Button
                        startIcon={<ArrowBackIcon />}
                        sx={{ color: 'rgba(255,255,255,0.8)', mb: 2, '&:hover': { color: 'white', bgcolor: 'rgba(255,255,255,0.1)' } }}
                        onClick={() => navigate(-1)}
                    >
                        Back to Dashboard
                    </Button>
                    <Typography variant="h3" fontWeight="800" sx={{ textShadow: '0 2px 10px rgba(0,0,0,0.1)' }}>
                        {tender.title}
                    </Typography>
                    <Typography variant="h6" sx={{ mt: 1, opacity: 0.9, maxWidth: '800px' }}>
                        Document Repository & Bidder Submissions
                    </Typography>

                    <Stack direction="row" spacing={2} sx={{ mt: 3 }}>
                        <Chip
                            icon={<FolderIcon sx={{ color: 'white !important' }} />}
                            label={`${bids.length} Bidders`}
                            sx={{ bgcolor: 'rgba(255,255,255,0.2)', color: 'white', backdropFilter: 'blur(10px)' }}
                        />
                        <Chip
                            icon={<BusinessIcon sx={{ color: 'white !important' }} />}
                            label={tender.category}
                            sx={{ bgcolor: 'rgba(255,255,255,0.2)', color: 'white', backdropFilter: 'blur(10px)' }}
                        />
                    </Stack>
                </Container>
            </Box>

            <Container maxWidth="xl">
                <Grid container spacing={4}>
                    {bids.length === 0 ? (
                        <Grid item xs={12}>
                            <Paper sx={{ p: 6, textAlign: 'center', borderRadius: 4, mt: 8 }}>
                                <Typography variant="h5" color="text.secondary">No bids submitted yet.</Typography>
                            </Paper>
                        </Grid>
                    ) : (
                        bids.map((bid, index) => (
                            <Grid item xs={12} md={6} lg={4} key={bid._id}>
                                <Card
                                    elevation={0}
                                    sx={{
                                        height: '100%',
                                        borderRadius: 4,
                                        border: '1px solid rgba(0,0,0,0.05)',
                                        transition: 'transform 0.2s, box-shadow 0.2s',
                                        '&:hover': {
                                            transform: 'translateY(-5px)',
                                            boxShadow: '0 20px 40px rgba(0,0,0,0.08)'
                                        },
                                        bgcolor: 'white',
                                        overflow: 'visible'
                                    }}
                                >
                                    <Box sx={{
                                        p: 3,
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: 2,
                                        borderBottom: '1px solid',
                                        borderColor: 'divider',
                                        background: 'linear-gradient(to right, #ffffff, #f8f9fa)'
                                    }}>
                                        <Avatar
                                            sx={{
                                                width: 56,
                                                height: 56,
                                                bgcolor: `hsl(${index * 137 % 360}, 70%, 80%)`,
                                                color: `hsl(${index * 137 % 360}, 80%, 30%)`,
                                                fontWeight: 'bold',
                                                fontSize: '1.5rem',
                                                boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                                            }}
                                        >
                                            {bid.bidderName.charAt(0).toUpperCase()}
                                        </Avatar>
                                        <Box>
                                            <Typography variant="h6" fontWeight="bold" noWrap sx={{ maxWidth: 200 }}>
                                                {bid.bidderName}
                                            </Typography>
                                            <Typography variant="body2" color="text.secondary">
                                                Submitted: {new Date(bid.createdAt).toLocaleDateString()}
                                            </Typography>
                                        </Box>
                                    </Box>

                                    <CardContent sx={{ p: 3 }}>
                                        <Typography variant="subtitle2" color="text.secondary" gutterBottom sx={{ textTransform: 'uppercase', letterSpacing: 1, fontSize: '0.75rem', fontWeight: 'bold' }}>
                                            Uploaded Documents
                                        </Typography>

                                        <Stack spacing={2} sx={{ mt: 2 }}>
                                            {/* Technical Proposal */}
                                            {bid.documents && bid.documents.map((doc, i) => (
                                                <Paper
                                                    key={i}
                                                    elevation={0}
                                                    sx={{
                                                        p: 2,
                                                        borderRadius: 3,
                                                        bgcolor: 'grey.50',
                                                        border: '1px solid',
                                                        borderColor: 'grey.100',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'space-between',
                                                        transition: 'background-color 0.2s',
                                                        '&:hover': { bgcolor: 'grey.100' }
                                                    }}
                                                >
                                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, overflow: 'hidden' }}>
                                                        <Box sx={{
                                                            p: 1,
                                                            borderRadius: 2,
                                                            bgcolor: 'white',
                                                            display: 'flex',
                                                            boxShadow: '0 2px 4px rgba(0,0,0,0.05)'
                                                        }}>
                                                            {getFileIcon(doc.name)}
                                                        </Box>
                                                        <Box sx={{ minWidth: 0 }}>
                                                            <Typography variant="body2" fontWeight="600" noWrap title={doc.name}>
                                                                {doc.name}
                                                            </Typography>
                                                            <Typography variant="caption" color="text.secondary" sx={{ textTransform: 'capitalize' }}>
                                                                {doc.type ? doc.type.replace('_', ' ') : 'Document'}
                                                            </Typography>
                                                        </Box>
                                                    </Box>
                                                    <IconButton
                                                        size="small"
                                                        color="primary"
                                                        onClick={() => handleDownload(doc.url, doc.name)}
                                                        sx={{
                                                            bgcolor: 'primary.lighter',
                                                            '&:hover': { bgcolor: 'primary.light', color: 'white' }
                                                        }}
                                                    >
                                                        <DownloadIcon fontSize="small" />
                                                    </IconButton>
                                                </Paper>
                                            ))}

                                            {(!bid.documents || bid.documents.length === 0) && (
                                                <Box sx={{ textAlign: 'center', py: 4, opacity: 0.5 }}>
                                                    <AttachFileIcon fontSize="large" color="disabled" />
                                                    <Typography variant="body2" color="text.secondary">No documents found</Typography>
                                                </Box>
                                            )}
                                        </Stack>
                                    </CardContent>

                                    <Divider />

                                    <Box sx={{ p: 2, bgcolor: 'grey.50', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <Chip
                                            size="small"
                                            label={`Bid: ETB ${bid.proposedAmount?.toLocaleString()}`}
                                            color="success"
                                            variant="outlined"
                                            sx={{ fontWeight: 'bold', bgcolor: 'white' }}
                                        />
                                        <Button size="small" endIcon={<DownloadIcon />} onClick={() => {
                                            bid.documents?.forEach(doc => handleDownload(doc.url, doc.name));
                                        }}>
                                            Download All
                                        </Button>
                                    </Box>
                                </Card>
                            </Grid>
                        ))
                    )}
                </Grid>
            </Container>
        </Box>
    );
};

export default CommitteeDocumentView;

