import { API_BASE_URL } from '../../config/api';
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Box,
  Container,
  Paper,
  Typography,
  Grid,
  Card,
  CardContent,
  Button,
  IconButton,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  useTheme,
  CircularProgress,
  Stack,
  Tooltip,
  Divider,
  RadioGroup,
  FormControlLabel,
  Radio,
  Alert
} from '@mui/material';
import {
  Gavel as GavelIcon,
  FilterList as FilterListIcon,
  Search as SearchIcon,
  Assignment as AssignmentIcon,
  CheckCircle as CheckCircleIcon,
  Cancel as CancelIcon,
  Warning as WarningIcon,
  ExpandMore as ExpandMoreIcon,
  ExpandLess as ExpandLessIcon,
  Visibility as VisibilityIcon,
  Lock as LockIcon,
  Calculate as CalculateIcon,
  Description as DescriptionIcon,
  AttachMoney as AttachMoneyIcon,
  Event as EventIcon,
  Business as BusinessIcon,
  Folder as FolderIcon
} from '@mui/icons-material';

const CommitteeTenders = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const theme = useTheme();
  const [tenders, setTenders] = useState([]);
  const [bidsByTender, setBidsByTender] = useState({});
  const [loading, setLoading] = useState(true);
  const [selectedTender, setSelectedTender] = useState(null);
  const [showEvaluationModal, setShowEvaluationModal] = useState(false);
  const [selectedBid, setSelectedBid] = useState(null);
  const [evaluationData, setEvaluationData] = useState({
    technicalScore: 0,
    financialScore: 0,
    complianceScore: 0,
    qualityScore: 0,
    deliveryScore: 0,
    overallScore: 0,
    comments: '',
    technicalDecision: 'technical_fail', // technical_pass | technical_fail
    recommendation: 'pending',
    strengths: '',
    weaknesses: '',
    risks: ''
  });
  const [filter, setFilter] = useState('all'); // all, open, closed, evaluating
  const [sortBy, setSortBy] = useState('submissionDate'); // submissionDate, amount, score
  const [searchTerm, setSearchTerm] = useState('');

  const [fetchedDocuments, setFetchedDocuments] = useState([]);

  // Fetch all tenders and all bids, then group bids by tender
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const token = sessionStorage.getItem('token');
        const [tenderRes, bidsRes] = await Promise.all([
          fetch(`${API_BASE_URL}/api/tenders`),
          fetch(`${API_BASE_URL}/api/bids`, { headers: token ? { Authorization: `Bearer ${token}` } : {} }),
        ]);
        const tendersJson = await tenderRes.json();
        const bidsJson = await bidsRes.json();

        if (tendersJson.success && bidsJson.success) {
          setTenders(tendersJson.data);
          // Group bids by tender _id
          const bidsMap = {};
          bidsJson.data.forEach(bid => {
            const tId = bid.tender?._id || bid.tender;
            if (!bidsMap[tId]) bidsMap[tId] = [];
            bidsMap[tId].push(bid);
          });
          setBidsByTender(bidsMap);
        } else {
          setTenders([]);
          setBidsByTender({});
        }
      } catch (error) {
        console.error('Error fetching data:', error);
        setTenders([]);
        setBidsByTender({});
      }
      setLoading(false);
    };
    fetchData();
  }, []);

  // Fetch legacy documents when a bid is selected
  useEffect(() => {
    if (selectedBid && selectedTender) {
      const token = sessionStorage.getItem('token');
      fetch(`${API_BASE_URL}/api/tenders/${selectedTender._id}/documents`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      })
        .then(res => res.json())
        .then(data => {
          if (data.success) {
            // Filter documents for this bidder
            const bidderDocs = data.data.filter(doc => {
              const docBidderId = doc.bidderId;
              const bidBidderId = selectedBid.bidder?._id || selectedBid.bidder || selectedBid.bidderId;
              return docBidderId === bidBidderId;
            });
            setFetchedDocuments(bidderDocs);
          }
        })
        .catch(err => console.error("Error fetching documents:", err));
    } else {
      setFetchedDocuments([]);
    }
  }, [selectedBid, selectedTender]);

  const handleTenderSelect = (tender) => {
    setSelectedTender(tender);
  };

  const handleBidEvaluation = (bid) => {
    setSelectedBid(bid);
    setEvaluationData({
      technicalScore: bid.technicalScore || 0,
      financialScore: bid.financialScore || 0,
      complianceScore: bid.complianceScore || 0,
      qualityScore: bid.qualityScore || 0,
      deliveryScore: bid.deliveryScore || 0,
      overallScore: bid.totalScore || 0,
      comments: bid.financialComments || bid.comments || '',
      technicalDecision: (bid.technicalStatus === 'technical_pass') ? 'technical_pass' : 'technical_fail',
      recommendation: bid.recommendation || 'pending',
      strengths: bid.strengths || '',
      weaknesses: bid.weaknesses || '',
      risks: bid.risks || ''
    });
    setShowEvaluationModal(true);
  };

  const handleEvaluationChange = (field, value) => {
    setEvaluationData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const calculateOverallScore = () => {
    const { technicalScore, financialScore, complianceScore, qualityScore, deliveryScore } = evaluationData;
    // Weighted average as per the formula shown in UI
    const score = (
      (technicalScore || 0) * 0.25 +
      (financialScore || 0) * 0.25 +
      (complianceScore || 0) * 0.20 +
      (qualityScore || 0) * 0.15 +
      (deliveryScore || 0) * 0.15
    );
    return Math.round(score);
  };

  const submitEvaluation = async () => {
    if (!selectedBid) return;

    const overallScore = calculateOverallScore();
    const updatedEvaluation = {
      ...evaluationData,
      overallScore,
      evaluatedBy: user?.profile?.fullName || user?.username || 'Committee Member',
      evaluatedAt: new Date().toISOString()
    };

    try {
      // Get token from sessionStorage
      const token = sessionStorage.getItem('token');

      if (!token) {
        alert('❌ Authentication required. Please log in again.');
        return;
      }

      // Save evaluation to database
      const response = await fetch(`${API_BASE_URL}/api/evaluations/${selectedBid._id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          technicalScore: updatedEvaluation.technicalScore,
          financialScore: updatedEvaluation.financialScore,
          complianceScore: updatedEvaluation.complianceScore,
          qualityScore: updatedEvaluation.qualityScore,
          deliveryScore: updatedEvaluation.deliveryScore,
          overallScore: updatedEvaluation.overallScore,
          comments: updatedEvaluation.comments,
          recommendation: updatedEvaluation.recommendation,
          strengths: updatedEvaluation.strengths,
          weaknesses: updatedEvaluation.weaknesses,
          risks: updatedEvaluation.risks,
          technicalStatus: updatedEvaluation.technicalDecision === 'technical_pass' ? 'technical_pass' : 'technical_fail',
          status: 'evaluated'
        })
      });

      const result = await response.json();

      if (result.success) {
        // Update local state with the saved data
        setBidsByTender(prev => {
          const updated = { ...prev };
          const tenderId = selectedBid.tender?._id || selectedBid.tender;
          if (updated[tenderId]) {
            updated[tenderId] = updated[tenderId].map(bid =>
              bid._id === selectedBid._id
                ? { ...bid, ...result.data }
                : bid
            );
          }
          return updated;
        });

        setShowEvaluationModal(false);
        setSelectedBid(null);
        setEvaluationData({});
        alert(`✅ Technical evaluation saved for ${selectedBid.bidderName}\nDecision: ${updatedEvaluation.technicalDecision.replace('_', ' ').toUpperCase()}\nScore: ${updatedEvaluation.technicalScore}/100`);
      } else {
        alert(`❌ Failed to save evaluation: ${result.message}`);
      }
    } catch (error) {
      console.error('Error saving evaluation:', error);
      alert('❌ Failed to save evaluation. Please try again.');
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'open': return 'success';
      case 'closed': return 'default';
      case 'evaluating': return 'warning';
      case 'awarded': return 'info';
      case 'cancelled': return 'error';
      default: return 'default';
    }
  };

  const getBidStatusColor = (status) => {
    switch (status) {
      case 'submitted': return 'default';
      case 'under_review': return 'warning';
      case 'evaluated': return 'info';
      case 'accepted': return 'success';
      case 'rejected': return 'error';
      default: return 'default';
    }
  };

  const filteredTenders = tenders.filter(tender => {
    if (filter === 'all') return true;
    return tender.status === filter;
  });

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <CircularProgress />
        <Typography sx={{ ml: 2 }}>Loading committee dashboard...</Typography>
      </Box>
    );
  }

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      {/* Header */}
      <Paper
        component={motion.div}
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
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
              width: 60,
              height: 60,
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
            <GavelIcon fontSize="large" />
          </Box>
          <Box>
            <Typography variant="h4" fontWeight="bold" gutterBottom>
              Tender Committee Dashboard
            </Typography>
            <Typography variant="body1" sx={{ opacity: 0.9 }}>
              Comprehensive tender evaluation and bid assessment for committee members
            </Typography>
          </Box>
        </Box>
      </Paper>

      {/* Filter Tabs */}
      <Paper elevation={0} sx={{ p: 2, mb: 4, borderRadius: 4, border: '1px solid', borderColor: 'divider' }}>
        <Stack direction="row" spacing={1} alignItems="center">
          <FilterListIcon color="action" sx={{ mr: 1 }} />
          <Typography variant="subtitle2" sx={{ mr: 2 }}>Filter by Status:</Typography>
          {['all', 'open', 'closed', 'evaluating'].map((status) => (
            <Chip
              key={status}
              label={status === 'all' ? 'All Tenders' : status.charAt(0).toUpperCase() + status.slice(1)}
              onClick={() => setFilter(status)}
              color={filter === status ? 'primary' : 'default'}
              variant={filter === status ? 'filled' : 'outlined'}
              sx={{ textTransform: 'capitalize', fontWeight: 500 }}
            />
          ))}
        </Stack>
      </Paper>

      {/* Tenders List */}
      {filteredTenders.length === 0 ? (
        <Paper elevation={0} sx={{ p: 8, textAlign: 'center', borderRadius: 4, border: '1px dashed', borderColor: 'divider' }}>
          <Typography variant="h1" sx={{ mb: 2 }}>📋</Typography>
          <Typography variant="h5" fontWeight="bold" gutterBottom>No Tenders Found</Typography>
          <Typography color="text.secondary">No tenders match the current filter criteria.</Typography>
        </Paper>
      ) : (
        <Stack spacing={3}>
          {filteredTenders.map((tender, index) => {
            const tenderBids = bidsByTender[tender._id] || [];
            const totalBids = tenderBids.length;
            const evaluatedBids = tenderBids.filter(bid => bid.status === 'evaluated' || bid.technicalStatus).length;

            // Dynamic Technical Stats
            const techPassed = tenderBids.filter(b => b.technicalStatus === 'technical_pass').length;
            const techFailed = tenderBids.filter(b => b.technicalStatus === 'technical_fail').length;
            const techTotal = techPassed + techFailed;
            const techPassRate = techTotal > 0 ? (techPassed / techTotal) * 100 : 0;
            const techAvgScore = techTotal > 0 ? tenderBids.reduce((sum, b) => sum + (b.technicalScore || 0), 0) / techTotal : 0;

            // Dynamic Financial Stats
            const finBids = tenderBids.filter(b => b.proposedAmount > 0);
            const finTotal = finBids.length;
            const avgAmount = finTotal > 0 ? finBids.reduce((sum, b) => sum + (b.proposedAmount || 0), 0) / finTotal : 0;
            const lowestBid = finTotal > 0 ? Math.min(...finBids.map(b => b.proposedAmount)) : 0;
            const budgetVariance = tender.budget && lowestBid > 0 ? ((tender.budget - lowestBid) / tender.budget) * 100 : 0;

            return (
              <Card
                key={tender._id}
                component={motion.div}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                elevation={0}
                sx={{
                  borderRadius: 3,
                  border: '1px solid',
                  borderColor: 'divider',
                  overflow: 'hidden'
                }}
              >
                {/* Tender Header */}
                <Box sx={{ p: 3, borderBottom: '1px solid', borderColor: 'divider', bgcolor: 'background.default' }}>
                  <Grid container spacing={2} alignItems="flex-start">
                    <Grid item xs={12} md={8}>
                      <Typography variant="h5" fontWeight="bold" gutterBottom>
                        {tender.title}
                      </Typography>
                      <Typography variant="body1" color="text.secondary" paragraph>
                        {tender.description}
                      </Typography>
                      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={3} color="text.secondary">
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <BusinessIcon fontSize="small" />
                          <Typography variant="body2">Category: {tender.category}</Typography>
                        </Box>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <AttachMoneyIcon fontSize="small" />
                          <Typography variant="body2">Budget: ETB {(tender.budget || 0).toLocaleString()}</Typography>
                        </Box>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <EventIcon fontSize="small" />
                          <Typography variant="body2">Closing: {tender.closingDate ? new Date(tender.closingDate).toLocaleDateString() : 'N/A'}</Typography>
                        </Box>
                      </Stack>
                    </Grid>
                    <Grid item xs={12} md={4} sx={{ display: 'flex', flexDirection: 'column', alignItems: { xs: 'flex-start', md: 'flex-end' }, gap: 1 }}>
                      <Chip
                        label={tender.status || 'unknown'}
                        color={getStatusColor(tender.status)}
                        sx={{ textTransform: 'uppercase', fontWeight: 'bold' }}
                      />
                      <Typography variant="body2" color="text.secondary">
                        {totalBids} bid{totalBids !== 1 ? 's' : ''} • {evaluatedBids} evaluated
                      </Typography>
                    </Grid>
                  </Grid>
                </Box>

                {/* Financial Report Section */}
                {tender.financialReport && tender.financialReport.status === 'submitted' && (
                  <Paper elevation={0} sx={{ p: 3, mb: 3, bgcolor: 'info.lighter', border: '2px solid', borderColor: 'info.main', borderRadius: 2 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                      <AssignmentIcon color="info" />
                      <Typography variant="h6" fontWeight="bold" color="info.dark">
                        📊 Financial Report Available
                      </Typography>
                    </Box>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                      Submitted by <strong>{tender.financialReport.submittedBy}</strong> on {new Date(tender.financialReport.submittedAt).toLocaleString()}
                    </Typography>
                    <Grid container spacing={2}>
                      {tender.financialReport.summary && (
                        <>
                          <Grid item xs={6} md={3}>
                            <Paper variant="outlined" sx={{ p: 2, textAlign: 'center', bgcolor: 'background.paper' }}>
                              <Typography variant="caption" color="text.secondary">Total Bids</Typography>
                              <Typography variant="h5" fontWeight="bold" color="primary.main">{finTotal || tender.financialReport.summary.totalBids || 0}</Typography>
                            </Paper>
                          </Grid>
                          <Grid item xs={6} md={3}>
                            <Paper variant="outlined" sx={{ p: 2, textAlign: 'center', bgcolor: 'background.paper' }}>
                              <Typography variant="caption" color="text.secondary">Avg Bid Amount</Typography>
                              <Typography variant="h5" fontWeight="bold" color="primary.main">
                                ETB {(avgAmount || tender.financialReport.summary.averageBidAmount || 0).toLocaleString()}
                              </Typography>
                            </Paper>
                          </Grid>
                          <Grid item xs={6} md={3}>
                            <Paper variant="outlined" sx={{ p: 2, textAlign: 'center', bgcolor: 'background.paper' }}>
                              <Typography variant="caption" color="text.secondary">Budget Variance</Typography>
                              <Typography variant="h5" fontWeight="bold" color={(budgetVariance || tender.financialReport.summary.budgetVariancePercent || 0) >= 0 ? 'success.main' : 'error.main'}>
                                {(budgetVariance || tender.financialReport.summary.budgetVariancePercent || 0).toFixed(1)}%
                              </Typography>
                            </Paper>
                          </Grid>
                          <Grid item xs={6} md={3}>
                            <Paper variant="outlined" sx={{ p: 2, textAlign: 'center', bgcolor: 'background.paper' }}>
                              <Typography variant="caption" color="text.secondary">Lowest Bid</Typography>
                              <Typography variant="h5" fontWeight="bold" color="success.main">
                                ETB {(lowestBid || tender.financialReport.summary.lowestBid || 0).toLocaleString()}
                              </Typography>
                            </Paper>
                          </Grid>
                        </>
                      )}
                    </Grid>
                  </Paper>
                )}

                {/* Technical Report Section */}
                {tender.technicalReport && tender.technicalReport.status === 'submitted' && (
                  <Paper elevation={0} sx={{ p: 3, mb: 3, bgcolor: 'success.lighter', border: '2px solid', borderColor: 'success.main', borderRadius: 2 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                      <AssignmentIcon color="success" />
                      <Typography variant="h6" fontWeight="bold" color="success.dark">
                        🔧 Technical Evaluation Report Available
                      </Typography>
                    </Box>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                      Submitted by <strong>{tender.technicalReport.submittedBy}</strong> on {new Date(tender.technicalReport.submittedAt).toLocaleString()}
                    </Typography>
                    <Grid container spacing={2}>
                      {tender.technicalReport.summary && (
                        <>
                          <Grid item xs={6} md={3}>
                            <Paper variant="outlined" sx={{ p: 2, textAlign: 'center', bgcolor: 'background.paper' }}>
                              <Typography variant="caption" color="text.secondary">Total Evaluated</Typography>
                              <Typography variant="h5" fontWeight="bold" color="success.main">
                                {techTotal || tender.technicalReport.summary.totalEvaluated || 0}
                              </Typography>
                            </Paper>
                          </Grid>
                          <Grid item xs={6} md={3}>
                            <Paper variant="outlined" sx={{ p: 2, textAlign: 'center', bgcolor: 'background.paper' }}>
                              <Typography variant="caption" color="text.secondary">Technical Pass Rate</Typography>
                              <Typography variant="h5" fontWeight="bold" color={(techPassRate || tender.technicalReport.summary.passRate || 0) >= 70 ? 'success.main' : 'warning.main'}>
                                {(techPassRate || tender.technicalReport.summary.passRate || 0).toFixed(1)}%
                              </Typography>
                            </Paper>
                          </Grid>
                          <Grid item xs={6} md={3}>
                            <Paper variant="outlined" sx={{ p: 2, textAlign: 'center', bgcolor: 'background.paper' }}>
                              <Typography variant="caption" color="text.secondary">Avg Technical Score</Typography>
                              <Typography variant="h5" fontWeight="bold" color="primary.main">
                                {(techAvgScore || tender.technicalReport.summary.avgTechnicalScore || 0).toFixed(1)}/100
                              </Typography>
                            </Paper>
                          </Grid>
                          <Grid item xs={6} md={3}>
                            <Paper variant="outlined" sx={{ p: 2, textAlign: 'center', bgcolor: 'background.paper' }}>
                              <Typography variant="caption" color="text.secondary">Failed Bids</Typography>
                              <Typography variant="h5" fontWeight="bold" color="error.main">
                                {techFailed || tender.technicalReport.summary.failedBids || 0}
                              </Typography>
                            </Paper>
                          </Grid>
                        </>
                      )}
                    </Grid>
                  </Paper>
                )}

                {/* Bids Section */}
                <CardContent sx={{ p: 3 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                    <Typography variant="h6" fontWeight="bold" color="primary.main">
                      Submitted Bids ({totalBids})
                    </Typography>
                    {totalBids > 0 && (
                      <Box>
                        <Tooltip title={tender.status !== 'closed' ? "Documents are only visible after tender closing" : "View all bidder documents"}>
                          <span>
                            <Button
                              variant="outlined"
                              onClick={() => navigate(`/dashboard/tender-documents/${tender._id}`)}
                              startIcon={<FolderIcon />}
                              size="small"
                              disabled={tender.status !== 'closed'}
                              sx={{ mr: 1 }}
                            >
                              View Documents
                            </Button>
                          </span>
                        </Tooltip>
                        <Button
                          variant="contained"
                          onClick={() => handleTenderSelect(tender)}
                          disabled={tender.status !== 'closed'}
                          startIcon={tender.status !== 'closed' ? <LockIcon /> : <AssignmentIcon />}
                          size="small"
                          sx={{ mr: 1 }}
                        >
                          {tender.status !== 'closed' ? 'Available after closing' : 'View Detailed Analysis'}
                        </Button>
                        <Button
                          variant="contained"
                          color="secondary"
                          onClick={() => navigate('/dashboard/bid-comparison')}
                          disabled={tender.status !== 'closed'}
                          size="small"
                        >
                          Compare Bids
                        </Button>
                      </Box>
                    )}
                  </Box>

                  {totalBids > 0 ? (
                    <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 2 }}>
                      <Table size="small">
                        <TableHead sx={{ bgcolor: 'grey.50' }}>
                          <TableRow>
                            <TableCell>Bidder</TableCell>
                            <TableCell>Amount (ETB)</TableCell>
                            <TableCell>Status</TableCell>
                            <TableCell>Tech Score</TableCell>
                            <TableCell>Finance</TableCell>
                            <TableCell>Submitted</TableCell>
                            <TableCell align="center">Actions</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {tenderBids.map((bid) => (
                            <TableRow key={bid._id} hover>
                              <TableCell sx={{ fontWeight: 500 }}>{bid.bidderName || 'Unknown'}</TableCell>
                              <TableCell sx={{ color: 'success.main', fontWeight: 600 }}>
                                {bid.proposedAmount ? bid.proposedAmount.toLocaleString() : 'N/A'}
                              </TableCell>
                              <TableCell>
                                <Chip
                                  label={(bid.status || 'submitted').replace('_', ' ')}
                                  color={getBidStatusColor(bid.status)}
                                  size="small"
                                  sx={{ textTransform: 'capitalize' }}
                                />
                              </TableCell>
                              <TableCell>
                                {bid.technicalScore ? (
                                  <Typography
                                    variant="body2"
                                    fontWeight="bold"
                                    color={bid.technicalScore >= 80 ? 'success.main' : bid.technicalScore >= 60 ? 'warning.main' : 'error.main'}
                                  >
                                    {bid.technicalScore}/100
                                  </Typography>
                                ) : (
                                  <Typography variant="body2" color="text.secondary">Not evaluated</Typography>
                                )}
                              </TableCell>
                              <TableCell>
                                {bid.financialScore > 0 ? (
                                  <Box>
                                    <Typography variant="body2" fontWeight="bold" color="success.dark">
                                      Score: {bid.financialScore}/100
                                    </Typography>
                                    <Typography variant="caption" display="block" color="text.secondary">
                                      B:{bid.budgetScore} T:{bid.taxScore} S:{bid.strengthScore}
                                    </Typography>
                                    {bid.financialComments && (
                                      <Tooltip title={bid.financialComments}>
                                        <Typography variant="caption" color="primary" sx={{ cursor: 'help', textDecoration: 'underline' }}>
                                          View Comment
                                        </Typography>
                                      </Tooltip>
                                    )}
                                  </Box>
                                ) : (
                                  <Typography variant="body2" color="text.secondary">No review</Typography>
                                )}
                              </TableCell>
                              <TableCell sx={{ color: 'text.secondary' }}>
                                {bid.createdAt ? new Date(bid.createdAt).toLocaleDateString() : 'N/A'}
                              </TableCell>
                              <TableCell align="center">
                                <Button
                                  variant="contained"
                                  size="small"
                                  onClick={() => handleBidEvaluation(bid)}
                                  disabled={bid.status === 'evaluated' || tender.status !== 'closed'}
                                  color={bid.status === 'evaluated' ? 'success' : 'primary'}
                                  startIcon={bid.status === 'evaluated' ? <CheckCircleIcon /> : <AssignmentIcon />}
                                >
                                  {(tender.status !== 'closed') ? 'Locked' : (bid.status === 'evaluated' ? 'Evaluated' : 'Evaluate')}
                                </Button>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  ) : (
                    <Box sx={{ textAlign: 'center', py: 4, bgcolor: 'grey.50', borderRadius: 2, border: '1px dashed', borderColor: 'divider' }}>
                      <Typography variant="h4" sx={{ mb: 1 }}>📝</Typography>
                      <Typography color="text.secondary">No bids submitted for this tender yet.</Typography>
                    </Box>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </Stack>
      )}

      {/* Evaluation Modal */}
      <Dialog
        open={showEvaluationModal}
        onClose={() => setShowEvaluationModal(false)}
        maxWidth="md"
        fullWidth
        scroll="paper"
      >
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1, bgcolor: 'primary.main', color: 'white' }}>
          <CalculateIcon /> Comprehensive Bid Evaluation
        </DialogTitle>
        <DialogContent dividers>
          {selectedBid && (
            <Stack spacing={3}>
              <Box sx={{ mb: 2 }}>
                <Typography variant="subtitle1" color="text.secondary">
                  Evaluating bid from <strong>{selectedBid.bidderName}</strong> for <strong>{selectedTender?.title}</strong>
                </Typography>
              </Box>

              {/* Bid Summary */}
              <Paper variant="outlined" sx={{ p: 2, bgcolor: 'grey.50' }}>
                <Typography variant="subtitle2" fontWeight="bold" gutterBottom>Bid Summary</Typography>
                <Grid container spacing={2}>
                  <Grid item xs={6}><Typography variant="body2"><strong>Bidder:</strong> {selectedBid.bidderName}</Typography></Grid>
                  <Grid item xs={6}><Typography variant="body2"><strong>Amount:</strong> ETB {(selectedBid.proposedAmount || 0).toLocaleString()}</Typography></Grid>
                  <Grid item xs={6}><Typography variant="body2"><strong>Delivery Time:</strong> {selectedBid.deliveryTime ? `${selectedBid.deliveryTime} days` : 'N/A'}</Typography></Grid>
                  <Grid item xs={6}><Typography variant="body2"><strong>Warranty:</strong> {selectedBid.warranty ? `${selectedBid.warranty} months` : 'N/A'}</Typography></Grid>
                  <Grid item xs={6}><Typography variant="body2"><strong>Payment Terms:</strong> {selectedBid.paymentTerms ? selectedBid.paymentTerms.replace('_', ' ') : 'N/A'}</Typography></Grid>
                  <Grid item xs={6}><Typography variant="body2"><strong>Submitted:</strong> {selectedBid.createdAt ? new Date(selectedBid.createdAt).toLocaleDateString() : 'N/A'}</Typography></Grid>
                  <Grid item xs={12}>
                    <Typography variant="subtitle2" sx={{ mt: 1, mb: 1 }}>Submitted Documents:</Typography>

                    {/* 1. New Bids: Documents array on the Bid object */}
                    {selectedBid.documents && selectedBid.documents.length > 0 && (
                      <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mb: 1 }}>
                        {selectedBid.documents.map((doc, idx) => (
                          <Button
                            key={`bid-doc-${idx}`}
                            variant="outlined"
                            size="small"
                            startIcon={<DescriptionIcon />}
                            href={doc.url.startsWith('http') ? doc.url : `${API_BASE_URL}${doc.url.startsWith('/') ? '' : '/'}${doc.url}`}
                            target="_blank"
                            sx={{ mb: 1 }}
                          >
                            {doc.name || 'Document'}
                          </Button>
                        ))}
                      </Stack>
                    )}

                    {/* 2. Legacy Bids: Documents attached to the Tender object by this bidder */}
                    {(() => {
                      const legacyDocs = selectedTender?.documents?.filter(
                        doc => (doc.bidderId && (doc.bidderId === selectedBid.bidder || doc.bidderId === selectedBid.bidder?._id)) ||
                          (doc.uploadedBy && doc.uploadedBy === selectedBid.bidderName)
                      ) || [];

                      if (legacyDocs.length > 0) {
                        return (
                          <Box sx={{ mt: 1 }}>
                            <Typography variant="caption" color="text.secondary" display="block" gutterBottom>
                              Additional Documents (Legacy):
                            </Typography>
                            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                              {legacyDocs.map((doc, idx) => (
                                <Button
                                  key={`legacy-doc-${idx}`}
                                  variant="outlined"
                                  size="small"
                                  color="secondary"
                                  startIcon={<DescriptionIcon />}
                                  href={(doc.url || doc.fileUrl).startsWith('http') ? (doc.url || doc.fileUrl) : `${API_BASE_URL}${(doc.url || doc.fileUrl).startsWith('/') ? '' : '/'}${(doc.url || doc.fileUrl)}`}
                                  target="_blank"
                                  sx={{ mb: 1 }}
                                >
                                  {doc.name || 'Legacy Document'}
                                </Button>
                              ))}
                            </Stack>
                          </Box>
                        );
                      }
                      return null;
                    })()}

                    {/* 3. Fallback: Proposal Document field */}
                    {(!selectedBid.documents || selectedBid.documents.length === 0) &&
                      (!selectedTender?.documents?.some(doc => doc.bidderId === selectedBid.bidder)) &&
                      selectedBid.proposalDocument && (
                        <Button
                          variant="outlined"
                          startIcon={<DescriptionIcon />}
                          href={selectedBid.proposalDocument}
                          target="_blank"
                          sx={{ mt: 1 }}
                        >
                          Download Proposal
                        </Button>
                      )}

                    {/* 4. No documents found */}
                    {(!selectedBid.documents || selectedBid.documents.length === 0) &&
                      (!selectedTender?.documents?.some(doc => doc.bidderId === selectedBid.bidder)) &&
                      !selectedBid.proposalDocument && (
                        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                          No documents found for this bid.
                        </Typography>
                      )}
                  </Grid>
                </Grid>
              </Paper>

              {/* Evaluation Criteria */}
              <Typography variant="h6" fontWeight="bold">Evaluation Criteria</Typography>
              <Grid container spacing={3}>
                {[
                  { id: 'complianceScore', label: 'Compliance & Requirements', desc: 'Meeting specifications, documentation' },
                  { id: 'qualityScore', label: 'Quality Assurance', desc: 'Quality standards, certifications' },
                  { id: 'deliveryScore', label: 'Delivery & Timeline', desc: 'Delivery timeline, project management' }
                ].map((criterion) => (
                  <Grid item xs={12} sm={6} key={criterion.id}>
                    <TextField
                      fullWidth
                      type="number"
                      label={`${criterion.label} (0-100)`}
                      value={evaluationData[criterion.id]}
                      onChange={(e) => handleEvaluationChange(criterion.id, parseInt(e.target.value) || 0)}
                      helperText={criterion.desc}
                      InputProps={{ inputProps: { min: 0, max: 100 } }}
                    />
                  </Grid>
                ))}
                <Grid item xs={12} sm={6}>
                  <FormControl fullWidth>
                    <InputLabel>Committee Recommendation</InputLabel>
                    <Select
                      value={evaluationData.recommendation}
                      label="Committee Recommendation"
                      onChange={(e) => handleEvaluationChange('recommendation', e.target.value)}
                    >
                      <MenuItem value="pending">Pending Review</MenuItem>
                      <MenuItem value="accept">Accept Bid</MenuItem>
                      <MenuItem value="conditional">Accept with Conditions</MenuItem>
                      <MenuItem value="reject">Reject Bid</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
              </Grid>

              {/* Detailed Analysis */}
              <Typography variant="h6" fontWeight="bold">Detailed Analysis</Typography>

              {/* Read-only Technical Results */}
              <Paper variant="outlined" sx={{ p: 2, mb: 2, bgcolor: 'grey.50' }}>
                <Typography variant="subtitle2" fontWeight="bold" gutterBottom>Technical Review (Preliminary)</Typography>
                {selectedBid.technicalStatus !== 'pending' ? (
                  <Box>
                    <Chip
                      label={selectedBid.technicalStatus.replace('_', ' ').toUpperCase()}
                      color={selectedBid.technicalStatus === 'technical_pass' ? 'success' : 'error'}
                      size="small"
                      sx={{ mb: 1 }}
                    />
                    {selectedBid.technicalComments && (
                      <Typography variant="body2"><strong>Comments:</strong> {selectedBid.technicalComments}</Typography>
                    )}
                  </Box>
                ) : (
                  <Typography variant="body2" color="text.secondary">No preliminary technical review.</Typography>
                )}
              </Paper>

              {/* Read-only Finance Results */}
              <Paper variant="outlined" sx={{ p: 2, bgcolor: 'grey.50' }}>
                <Typography variant="subtitle2" fontWeight="bold" gutterBottom>Finance Review (read-only)</Typography>
                {selectedBid.financialScore > 0 ? (
                  <Box>
                    <Typography variant="body2"><strong>Financial Score:</strong> {selectedBid.financialScore}/100</Typography>
                    <Typography variant="body2"><strong>Budget Compliance:</strong> {(selectedBid.budgetCompliance || '').replace('_', ' ') || 'N/A'}</Typography>
                    <Typography variant="body2"><strong>Tax Compliance:</strong> {(selectedBid.taxCompliance || '').replace('_', ' ') || 'N/A'}</Typography>
                    <Typography variant="body2"><strong>Financial Strength:</strong> {selectedBid.financialStrength || 'N/A'}</Typography>
                    {selectedBid.verifiedDocs && Object.keys(selectedBid.verifiedDocs).length > 0 && (
                      <Box sx={{ mt: 1, p: 1, bgcolor: 'background.paper', borderRadius: 1, border: '1px solid', borderColor: 'divider' }}>
                        <Typography variant="caption" fontWeight="bold" display="block" gutterBottom>Verified Documents:</Typography>
                        {Object.entries(selectedBid.verifiedDocs).map(([doc, verified]) => (
                          <Box key={doc} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Typography variant="caption" color={verified ? 'success.main' : 'text.secondary'}>
                              {verified ? '✅' : '❌'} {doc}
                            </Typography>
                          </Box>
                        ))}
                      </Box>
                    )}
                    {selectedBid.financialComments && (
                      <Typography variant="body2" sx={{ mt: 1 }}><strong>Finance Comments:</strong> {selectedBid.financialComments}</Typography>
                    )}
                  </Box>
                ) : (
                  <Typography variant="body2" color="text.secondary">No financial review submitted for this bid yet.</Typography>
                )}
              </Paper>

              <Grid container spacing={2}>
                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    multiline
                    rows={3}
                    label="Bid Strengths"
                    placeholder="List key strengths..."
                    value={evaluationData.strengths}
                    onChange={(e) => handleEvaluationChange('strengths', e.target.value)}
                  />
                </Grid>
                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    multiline
                    rows={3}
                    label="Identified Weaknesses"
                    placeholder="List areas of concern..."
                    value={evaluationData.weaknesses}
                    onChange={(e) => handleEvaluationChange('weaknesses', e.target.value)}
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    multiline
                    rows={3}
                    label="Risk Assessment"
                    placeholder="Identify potential risks and mitigation strategies..."
                    value={evaluationData.risks}
                    onChange={(e) => handleEvaluationChange('risks', e.target.value)}
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    multiline
                    rows={4}
                    label="Committee Evaluation Comments"
                    placeholder="Enter comprehensive evaluation comments..."
                    value={evaluationData.comments}
                    onChange={(e) => handleEvaluationChange('comments', e.target.value)}
                  />
                </Grid>
              </Grid>

              {/* Overall Score */}
              <Paper
                elevation={0}
                sx={{
                  p: 3,
                  bgcolor: 'primary.lighter',
                  border: '2px solid',
                  borderColor: 'primary.main',
                  borderRadius: 2
                }}
              >
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                  <Typography variant="h6" color="primary.dark" fontWeight="bold">Calculated Overall Score:</Typography>
                  <Typography
                    variant="h3"
                    fontWeight="800"
                    color={calculateOverallScore() >= 80 ? 'success.main' : calculateOverallScore() >= 60 ? 'warning.main' : 'error.main'}
                  >
                    {calculateOverallScore()}/100
                  </Typography>
                </Box>
                <Typography variant="caption" display="block" color="primary.dark">
                  Formula: (Technical × 0.25) + (Financial × 0.25) + (Compliance × 0.20) + (Quality × 0.15) + (Delivery × 0.15)
                </Typography>
              </Paper>

              {/* Technical Decision */}
              <Paper variant="outlined" sx={{ p: 2 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Typography variant="subtitle1" fontWeight="bold">Technical Decision</Typography>
                  <RadioGroup
                    row
                    name="technicalDecision"
                    value={evaluationData.technicalDecision}
                    onChange={(e) => handleEvaluationChange('technicalDecision', e.target.value)}
                  >
                    <FormControlLabel
                      value="technical_pass"
                      control={<Radio color="success" />}
                      label={<Typography color="success.main" fontWeight="bold">Pass</Typography>}
                    />
                    <FormControlLabel
                      value="technical_fail"
                      control={<Radio color="error" />}
                      label={<Typography color="error.main" fontWeight="bold">Fail</Typography>}
                    />
                  </RadioGroup>
                </Box>
                <Typography variant="caption" color="text.secondary">
                  Note: Only bids marked as "Pass" proceed to Finance for review.
                </Typography>
              </Paper>
            </Stack>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setShowEvaluationModal(false)} color="inherit">Cancel</Button>
          <Button
            onClick={submitEvaluation}
            variant="contained"
            color="primary"
            disabled={!evaluationData.complianceScore || !evaluationData.qualityScore || !evaluationData.deliveryScore}
          >
            Submit Committee Evaluation
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default CommitteeTenders;


