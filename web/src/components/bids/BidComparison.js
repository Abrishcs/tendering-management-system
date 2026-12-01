import { API_BASE_URL } from '../../config/api';
import React, { useState, useEffect } from 'react';
import { useAuth } from '../auth/AuthContext';
import {
  Box,
  Typography,
  Card,
  Grid,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Button,
  Chip,
  Avatar,
  CircularProgress,
  IconButton,
  Tooltip,
  Alert,
  Fade,
  Divider
} from '@mui/material';
import {
  CompareArrows as CompareArrowsIcon,
  EmojiEvents as EmojiEventsIcon,
  CheckCircle as CheckCircleIcon,
  Cancel as CancelIcon,
  Info as InfoIcon,
  TrendingUp as TrendingUpIcon,
  AttachMoney as AttachMoneyIcon,
  AssignmentTurnedIn as AssignmentTurnedInIcon,
  ArrowBack as ArrowBackIcon
} from '@mui/icons-material';

const BidComparison = () => {
  const { user } = useAuth();
  const [tenders, setTenders] = useState([]);
  const [selectedTender, setSelectedTender] = useState(null);
  const [bids, setBids] = useState([]);
  const [loading, setLoading] = useState(false);
  const [tendersLoading, setTendersLoading] = useState(true);

  const API_BASE =
    (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_BASE_URL) ||
    process.env?.REACT_APP_API_BASE_URL ||
    API_BASE_URL;

  // Fetch real tenders from backend
  useEffect(() => {
    setTendersLoading(true);
    const token = sessionStorage.getItem('token');
    fetch(`${API_BASE}/api/tenders`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    })
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          // Only show closed tenders (ready for award decision)
          const closedTenders = data.data.filter(t => t.status === 'closed' || t.status === 'evaluating' || t.status === 'financially_approved');
          setTenders(closedTenders);
        }
      })
      .catch(err => console.error('Error fetching tenders:', err))
      .finally(() => setTendersLoading(false));
  }, [API_BASE]);

  const loadBidsForComparison = async (tender) => {
    setLoading(true);
    setSelectedTender(tender);

    try {
      const token = sessionStorage.getItem('token');
      const res = await fetch(`${API_BASE}/api/bids`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await res.json();

      if (data.success) {
        // Filter bids for this tender
        const tenderBids = data.data.filter(bid => {
          const tId = bid.tender?._id || bid.tender;
          return tId === tender._id;
        });

        // Sort by total score
        const sortedBids = tenderBids.map(bid => {
          // Calculate total score if not present (40% Tech, 60% Finance)
          const tech = bid.technicalScore || 0;
          const fin = bid.financialScore || 0;
          const total = bid.totalScore || Math.round((tech * 0.4) + (fin * 0.6));

          return {
            ...bid,
            totalScore: total
          };
        }).sort((a, b) => b.totalScore - a.totalScore);

        setBids(sortedBids);
      }
    } catch (err) {
      console.error('Error loading bids:', err);
    } finally {
      setLoading(false);
    }
  };

  const awardBid = async (bidId, bidderName) => {
    if (!window.confirm(`Recommend ${bidderName} as the winner to the Purchasing Office?`)) return;

    try {
      const token = sessionStorage.getItem('token');
      const res = await fetch(`${API_BASE}/api/bids/${bidId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          status: 'evaluated',
          notes: 'Recommended as Winner by Tender Committee'
        })
      });

      const result = await res.json();

      if (result.success) {
        alert(`✅ Recommendation sent for ${bidderName}! Purchasing Officer will be notified.`);
        loadBidsForComparison(selectedTender);
      } else {
        alert(`❌ Error: ${result.message}`);
      }
    } catch (err) {
      console.error('Error recommending bid:', err);
      alert('❌ Failed to recommend bid');
    }
  };

  const getScoreColor = (score) => {
    if (score >= 80) return '#10b981'; // Green
    if (score >= 60) return '#f59e0b'; // Amber
    return '#ef4444'; // Red
  };

  if (tendersLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ p: { xs: 2, md: 4 }, maxWidth: '1600px', margin: '0 auto' }}>
      {/* Header Section */}
      <Box sx={{
        mb: 4,
        p: 4,
        borderRadius: 4,
        background: 'linear-gradient(135deg, #1e293b 0%, #334155 100%)',
        color: 'white',
        boxShadow: '0 10px 25px -5px rgba(0,0,0,0.1), 0 8px 10px -6px rgba(0,0,0,0.1)'
      }}>
        <Grid container alignItems="center" spacing={2}>
          <Grid item>
            <Avatar sx={{ bgcolor: 'primary.main', width: 60, height: 60 }}>
              <CompareArrowsIcon fontSize="large" />
            </Avatar>
          </Grid>
          <Grid item xs>
            <Typography variant="h4" fontWeight="800" sx={{ letterSpacing: '-0.025em' }}>
              Bid Comparison Matrix
            </Typography>
            <Typography variant="subtitle1" sx={{ opacity: 0.8 }}>
              Strategic evaluation and winner recommendation for Wolaita Sodo University
            </Typography>
          </Grid>
          {selectedTender && (
            <Grid item>
              <Button
                variant="outlined"
                color="inherit"
                startIcon={<ArrowBackIcon />}
                onClick={() => setSelectedTender(null)}
                sx={{ borderRadius: 2, borderColor: 'rgba(255,255,255,0.3)' }}
              >
                Change Tender
              </Button>
            </Grid>
          )}
        </Grid>
      </Box>

      {!selectedTender ? (
        <Fade in={true}>
          <Box>
            <Typography variant="h5" fontWeight="700" sx={{ mb: 3, color: '#1e293b' }}>
              Select a Closed Tender to Evaluate
            </Typography>
            {tenders.length === 0 ? (
              <Paper sx={{ p: 8, textAlign: 'center', borderRadius: 4, bgcolor: '#f8fafc', border: '2px dashed #e2e8f0' }}>
                <AssignmentTurnedInIcon sx={{ fontSize: 80, color: '#94a3b8', mb: 2 }} />
                <Typography variant="h6" color="text.secondary">No tenders ready for evaluation</Typography>
                <Typography variant="body2" color="text.secondary">Tenders must be closed before they can be compared.</Typography>
              </Paper>
            ) : (
              <Grid container spacing={3}>
                {tenders.map((tender) => (
                  <Grid item xs={12} sm={6} lg={4} key={tender._id}>
                    <Card
                      onClick={() => loadBidsForComparison(tender)}
                      sx={{
                        p: 3,
                        height: '100%',
                        cursor: 'pointer',
                        borderRadius: 3,
                        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                        border: '1px solid #e2e8f0',
                        '&:hover': {
                          transform: 'translateY(-8px)',
                          boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)',
                          borderColor: 'primary.main'
                        }
                      }}
                    >
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
                        <Chip
                          label={tender.category || 'General'}
                          size="small"
                          sx={{ fontWeight: 600, bgcolor: '#eff6ff', color: '#2563eb' }}
                        />
                        <Typography variant="caption" fontWeight="700" color="text.secondary">
                          ID: {tender._id.slice(-6).toUpperCase()}
                        </Typography>
                      </Box>
                      <Typography variant="h6" fontWeight="700" gutterBottom noWrap>
                        {tender.title}
                      </Typography>
                      <Typography variant="body2" color="text.secondary" sx={{
                        mb: 3,
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                        height: '3em'
                      }}>
                        {tender.description}
                      </Typography>
                      <Divider sx={{ mb: 2 }} />
                      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <Box>
                          <Typography variant="caption" color="text.secondary" display="block">Budget</Typography>
                          <Typography variant="subtitle2" fontWeight="700" color="success.main">
                            ETB {(tender.budget || 0).toLocaleString()}
                          </Typography>
                        </Box>
                        <Button variant="contained" size="small" sx={{ borderRadius: 2 }}>
                          Compare Bids
                        </Button>
                      </Box>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            )}
          </Box>
        </Fade>
      ) : (
        <Fade in={true}>
          <Box>
            {/* Tender Info Bar */}
            <Paper sx={{ p: 3, mb: 4, borderRadius: 3, border: '1px solid #e2e8f0', bgcolor: '#f8fafc' }}>
              <Grid container spacing={3} alignItems="center">
                <Grid item xs={12} md={6}>
                  <Typography variant="overline" color="primary" fontWeight="800">Currently Evaluating</Typography>
                  <Typography variant="h5" fontWeight="800">{selectedTender.title}</Typography>
                </Grid>
                <Grid item xs={6} md={3}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <AttachMoneyIcon color="success" />
                    <Box>
                      <Typography variant="caption" color="text.secondary" display="block">Total Budget</Typography>
                      <Typography variant="subtitle1" fontWeight="700">ETB {selectedTender.budget?.toLocaleString()}</Typography>
                    </Box>
                  </Box>
                </Grid>
                <Grid item xs={6} md={3}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <TrendingUpIcon color="primary" />
                    <Box>
                      <Typography variant="caption" color="text.secondary" display="block">Bids Received</Typography>
                      <Typography variant="subtitle1" fontWeight="700">{bids.length} Submissions</Typography>
                    </Box>
                  </Box>
                </Grid>
              </Grid>
            </Paper>

            {loading ? (
              <Box sx={{ textAlign: 'center', py: 8 }}>
                <CircularProgress size={60} />
                <Typography sx={{ mt: 2 }} color="text.secondary">Analyzing bid data...</Typography>
              </Box>
            ) : bids.length === 0 ? (
              <Alert severity="info" sx={{ borderRadius: 3 }}>
                No evaluated bids found for this tender. Please ensure technical and financial evaluations are completed first.
              </Alert>
            ) : (
              <Grid container spacing={4}>
                {/* Main Comparison Table */}
                <Grid item xs={12}>
                  <TableContainer component={Paper} sx={{ borderRadius: 4, boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)', border: '1px solid #e2e8f0' }}>
                    <Table sx={{ minWidth: 800 }}>
                      <TableHead>
                        <TableRow sx={{ bgcolor: '#f1f5f9' }}>
                          <TableCell sx={{ fontWeight: 800, color: '#475569' }}>Rank</TableCell>
                          <TableCell sx={{ fontWeight: 800, color: '#475569' }}>Bidder Name</TableCell>
                          <TableCell align="right" sx={{ fontWeight: 800, color: '#475569' }}>Financial Offer (ETB)</TableCell>
                          <TableCell align="center" sx={{ fontWeight: 800, color: '#475569' }}>Technical Score (40%)</TableCell>
                          <TableCell align="center" sx={{ fontWeight: 800, color: '#475569' }}>Financial Score (60%)</TableCell>
                          <TableCell align="center" sx={{ fontWeight: 800, color: '#475569' }}>Total Score</TableCell>
                          <TableCell align="center" sx={{ fontWeight: 800, color: '#475569' }}>Action</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {bids.map((bid, index) => (
                          <TableRow
                            key={bid._id}
                            sx={{
                              '&:hover': { bgcolor: '#f8fafc' },
                              bgcolor: index === 0 ? 'rgba(16, 185, 129, 0.05)' : 'inherit'
                            }}
                          >
                            <TableCell>
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                <Typography variant="h6" fontWeight="900" color={index === 0 ? 'success.main' : 'text.secondary'}>
                                  #{index + 1}
                                </Typography>
                                {index === 0 && <EmojiEventsIcon sx={{ color: '#fbbf24' }} />}
                              </Box>
                            </TableCell>
                            <TableCell>
                              <Typography fontWeight="700">{bid.bidderName}</Typography>
                              <Typography variant="caption" color="text.secondary">ID: {bid._id.slice(-6)}</Typography>
                            </TableCell>
                            <TableCell align="right">
                              <Typography fontWeight="800" color="success.main">
                                {bid.proposedAmount?.toLocaleString()}
                              </Typography>
                            </TableCell>
                            <TableCell align="center">
                              <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                                <Typography fontWeight="700" color={getScoreColor(bid.technicalScore)}>
                                  {bid.technicalScore}%
                                </Typography>
                                <Box sx={{ width: '60px', height: '4px', bgcolor: '#e2e8f0', borderRadius: 2, mt: 0.5 }}>
                                  <Box sx={{ width: `${bid.technicalScore}%`, height: '100%', bgcolor: getScoreColor(bid.technicalScore), borderRadius: 2 }} />
                                </Box>
                              </Box>
                            </TableCell>
                            <TableCell align="center">
                              <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                                <Typography fontWeight="700" color={getScoreColor(bid.financialScore)}>
                                  {bid.financialScore}%
                                </Typography>
                                <Box sx={{ width: '60px', height: '4px', bgcolor: '#e2e8f0', borderRadius: 2, mt: 0.5 }}>
                                  <Box sx={{ width: `${bid.financialScore}%`, height: '100%', bgcolor: getScoreColor(bid.financialScore), borderRadius: 2 }} />
                                </Box>
                              </Box>
                            </TableCell>
                            <TableCell align="center">
                              <Chip
                                label={`${bid.totalScore}%`}
                                sx={{
                                  fontWeight: 900,
                                  fontSize: '1rem',
                                  height: '36px',
                                  bgcolor: index === 0 ? 'success.main' : 'primary.main',
                                  color: 'white',
                                  px: 1
                                }}
                              />
                            </TableCell>
                            <TableCell align="center">
                              {bid.status === 'awarded' ? (
                                <Chip icon={<CheckCircleIcon />} label="Awarded" color="success" variant="outlined" sx={{ fontWeight: 700 }} />
                              ) : (
                                <Button
                                  variant="contained"
                                  color={index === 0 ? "success" : "primary"}
                                  size="small"
                                  onClick={() => awardBid(bid._id, bid.bidderName)}
                                  sx={{ borderRadius: 2, fontWeight: 700, textTransform: 'none' }}
                                >
                                  Recommend
                                </Button>
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </Grid>

                {/* Winner Spotlight Card */}
                <Grid item xs={12} md={5}>
                  <Card sx={{
                    p: 4,
                    borderRadius: 4,
                    background: 'linear-gradient(135deg, #059669 0%, #10b981 100%)',
                    color: 'white',
                    position: 'relative',
                    overflow: 'hidden'
                  }}>
                    <EmojiEventsIcon sx={{
                      position: 'absolute',
                      right: -20,
                      bottom: -20,
                      fontSize: 200,
                      opacity: 0.1,
                      transform: 'rotate(-15deg)'
                    }} />
                    <Typography variant="h6" fontWeight="800" gutterBottom>🏆 Recommended Winner</Typography>
                    <Box sx={{ my: 3 }}>
                      <Typography variant="h4" fontWeight="900">{bids[0]?.bidderName}</Typography>
                      <Typography variant="subtitle1" sx={{ opacity: 0.9 }}>Highest Aggregate Score: {bids[0]?.totalScore}%</Typography>
                    </Box>
                    <Divider sx={{ bgcolor: 'rgba(255,255,255,0.2)', my: 2 }} />
                    <Typography variant="body2" sx={{ opacity: 0.8, fontStyle: 'italic' }}>
                      "Based on the combined technical expertise and financial competitiveness, {bids[0]?.bidderName} is the most advantageous candidate for this project."
                    </Typography>
                  </Card>
                </Grid>

                {/* Score Distribution Info */}
                <Grid item xs={12} md={7}>
                  <Paper sx={{ p: 4, borderRadius: 4, border: '1px solid #e2e8f0', height: '100%' }}>
                    <Typography variant="h6" fontWeight="800" gutterBottom>📊 Evaluation Logic</Typography>
                    <Typography variant="body2" color="text.secondary" paragraph>
                      The final score is calculated using a weighted average of technical and financial performance:
                    </Typography>
                    <Grid container spacing={2}>
                      <Grid item xs={6}>
                        <Box sx={{ p: 2, bgcolor: '#f8fafc', borderRadius: 2, borderLeft: '4px solid #3b82f6' }}>
                          <Typography variant="subtitle2" fontWeight="800" color="primary">Technical (40%)</Typography>
                          <Typography variant="caption" color="text.secondary">Quality, Experience, Compliance</Typography>
                        </Box>
                      </Grid>
                      <Grid item xs={6}>
                        <Box sx={{ p: 2, bgcolor: '#f8fafc', borderRadius: 2, borderLeft: '4px solid #10b981' }}>
                          <Typography variant="subtitle2" fontWeight="800" color="success.main">Financial (60%)</Typography>
                          <Typography variant="caption" color="text.secondary">Price Competitiveness, Terms</Typography>
                        </Box>
                      </Grid>
                    </Grid>
                    <Box sx={{ mt: 3, p: 2, bgcolor: '#fff7ed', borderRadius: 2, display: 'flex', gap: 2, alignItems: 'center' }}>
                      <InfoIcon sx={{ color: '#f97316' }} />
                      <Typography variant="caption" color="#9a3412" fontWeight="600">
                        The Tender Committee reviews these rankings before sending a final recommendation to the Purchasing Office for official awarding.
                      </Typography>
                    </Box>
                  </Paper>
                </Grid>
              </Grid>
            )}
          </Box>
        </Fade>
      )}
    </Box>
  );
};

export default BidComparison;

