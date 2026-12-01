import { API_BASE_URL } from '../../config/api';
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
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
  Chip,
  CircularProgress,
  Stack,
  useTheme,
  Divider,
  LinearProgress
} from '@mui/material';
import {
  Work as WorkIcon,
  EmojiEvents as EmojiEventsIcon,
  AccessTime as AccessTimeIcon,
  CheckCircle as CheckCircleIcon,
  Cancel as CancelIcon,
  Description as DescriptionIcon,
  TrendingUp as TrendingUpIcon,
  ArrowForward as ArrowForwardIcon,
  AttachMoney as AttachMoneyIcon,
  CalendarToday as CalendarTodayIcon,
  Fingerprint as FingerprintIcon,
  Edit as EditIcon
} from '@mui/icons-material';

const MyBids = () => {
  const { user } = useAuth();
  const theme = useTheme();
  const [myBids, setMyBids] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchBids = async () => {
      try {
        const token = sessionStorage.getItem('token');
        // Use full URL to bypass proxy issues
        const response = await fetch(`${API_BASE_URL}/api/bids/my-bids`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        const result = await response.json();
        if (result.success) {
          setMyBids(result.data || []);
        } else {
          setMyBids([]);
        }
      } catch (error) {
        console.error('Error fetching my bids:', error);
        setMyBids([]);
      }
      setLoading(false);
    };
    fetchBids();
  }, [user]);

  const stats = {
    total: myBids.length,
    awarded: myBids.filter(bid => bid.status === 'awarded').length,
    underEvaluation: myBids.filter(bid => bid.status === 'under_evaluation').length,
    submitted: myBids.filter(bid => bid.status === 'submitted').length,
    rejected: myBids.filter(bid => bid.status === 'rejected').length
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'awarded': return 'success';
      case 'under_evaluation': return 'warning';
      case 'rejected': return 'error';
      case 'submitted': return 'primary';
      default: return 'default';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'awarded': return <EmojiEventsIcon fontSize="small" />;
      case 'under_evaluation': return <AccessTimeIcon fontSize="small" />;
      case 'rejected': return <CancelIcon fontSize="small" />;
      case 'submitted': return <DescriptionIcon fontSize="small" />;
      default: return <WorkIcon fontSize="small" />;
    }
  };

  const handleAwardResponse = async (bidId, response) => {
    if (!window.confirm(`Are you sure you want to ${response.toUpperCase()} this award? This action cannot be undone.`)) return;

    try {
      const token = sessionStorage.getItem('token');
      // Use full URL to bypass proxy issues
      const res = await fetch(`${API_BASE_URL}/api/bids/${bidId}/respond-award`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ response })
      });
      const data = await res.json();
      if (data.success) {
        alert(data.message);
        // Refresh bids locally to reflect change immediately
        setMyBids(prev => prev.map(b => {
          if (b._id === bidId) {
            return {
              ...b,
              awardStatus: response === 'accept' ? 'accepted' : 'declined',
              status: response === 'accept' ? 'awarded' : 'rejected'
            };
          }
          return b;
        }));
      } else {
        alert('Error: ' + data.message);
      }
    } catch (err) {
      console.error(err);
      alert('Error responding to award');
    }
  };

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
            <WorkIcon fontSize="large" />
          </Box>
          <Box>
            <Typography variant="h4" fontWeight="bold" gutterBottom>
              My Bids
            </Typography>
            <Typography variant="body1" sx={{ opacity: 0.9 }}>
              Track all your submitted bids and their current status
            </Typography>
          </Box>
        </Box>
      </Paper>

      {/* Stats Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        {[
          { label: 'Total Bids', value: stats.total, color: 'primary.main', icon: <WorkIcon /> },
          { label: 'Awarded', value: stats.awarded, color: 'success.main', icon: <EmojiEventsIcon /> },
          { label: 'Under Review', value: stats.underEvaluation, color: 'warning.main', icon: <AccessTimeIcon /> },
          { label: 'Submitted', value: stats.submitted, color: 'info.main', icon: <DescriptionIcon /> }
        ].map((stat, index) => (
          <Grid item xs={12} sm={6} md={3} key={index}>
            <Card
              component={motion.div}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: index * 0.1 }}
              elevation={0}
              sx={{
                borderRadius: 3,
                border: '1px solid',
                borderColor: 'divider',
                height: '100%',
                transition: 'transform 0.2s',
                '&:hover': { transform: 'translateY(-4px)' }
              }}
            >
              <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <Box
                  sx={{
                    width: 56,
                    height: 56,
                    borderRadius: 3,
                    bgcolor: `${stat.color}15`, // 15% opacity
                    color: stat.color,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  {stat.icon}
                </Box>
                <Box>
                  <Typography variant="h4" fontWeight="bold" sx={{ color: stat.color }}>
                    {stat.value}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {stat.label}
                  </Typography>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Bids List */}
      <AnimatePresence>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
            <CircularProgress />
          </Box>
        ) : myBids.length === 0 ? (
          <Paper
            component={motion.div}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            elevation={0}
            sx={{
              p: 8,
              textAlign: 'center',
              borderRadius: 4,
              border: '1px solid',
              borderColor: 'divider'
            }}
          >
            <Typography variant="h1" sx={{ mb: 2 }}>💼</Typography>
            <Typography variant="h5" fontWeight="bold" gutterBottom>
              No Bids Submitted Yet
            </Typography>
            <Typography color="text.secondary" sx={{ mb: 4 }}>
              Start by browsing available tenders and submitting your first bid
            </Typography>
            <Button
              component={Link}
              to="/dashboard/tenders"
              variant="contained"
              size="large"
              endIcon={<ArrowForwardIcon />}
              sx={{ px: 4, py: 1.5, borderRadius: 2 }}
            >
              Browse Available Tenders
            </Button>
          </Paper>
        ) : (
          <Stack spacing={3}>
            {myBids.map((bid, index) => (
              <Card
                key={bid._id}
                component={motion.div}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                elevation={0}
                sx={{
                  borderRadius: 3,
                  border: '1px solid',
                  borderColor: 'divider',
                  transition: 'all 0.2s',
                  '&:hover': {
                    boxShadow: theme.shadows[4],
                    borderColor: 'primary.main'
                  }
                }}
              >
                <CardContent sx={{ p: 3 }}>
                  <Grid container spacing={3}>
                    <Grid item xs={12} md={8}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
                        <Typography variant="h6" fontWeight="bold">
                          {bid.tender?.title || 'Unknown Tender'}
                        </Typography>
                        <Chip
                          icon={getStatusIcon(bid.status)}
                          label={(bid.status || 'submitted').replace('_', ' ')}
                          color={getStatusColor(bid.status)}
                          size="small"
                          sx={{ textTransform: 'uppercase', fontWeight: 'bold' }}
                        />
                      </Box>

                      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={3} sx={{ mb: 2 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, color: 'text.secondary' }}>
                          <AttachMoneyIcon color="success" />
                          <Box>
                            <Typography variant="caption" display="block">Bid Amount</Typography>
                            <Typography variant="subtitle1" fontWeight="bold" color="success.main">
                              ETB {(bid.proposedAmount || 0).toLocaleString()}
                            </Typography>
                          </Box>
                        </Box>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, color: 'text.secondary' }}>
                          <CalendarTodayIcon />
                          <Box>
                            <Typography variant="caption" display="block">Submitted On</Typography>
                            <Typography variant="body2" fontWeight="500">
                              {bid.createdAt ? new Date(bid.createdAt).toLocaleDateString() : 'N/A'}
                            </Typography>
                          </Box>
                        </Box>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, color: 'text.secondary' }}>
                          <FingerprintIcon />
                          <Box>
                            <Typography variant="caption" display="block">Bid ID</Typography>
                            <Typography variant="body2" fontFamily="monospace">
                              {bid._id?.substring(0, 8)}...
                            </Typography>
                          </Box>
                        </Box>
                      </Stack>
                    </Grid>

                    <Grid item xs={12} md={4} sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                      {/* Action Buttons */}
                      {(!bid.tender?.status || bid.tender?.status === 'published' || bid.tender?.status === 'open') && (
                        <Button
                          component={Link}
                          to={`/dashboard/edit-bid/${bid._id}`}
                          variant="outlined"
                          color="secondary"
                          startIcon={<EditIcon />}
                          fullWidth
                          sx={{ borderRadius: 2 }}
                        >
                          Edit Bid Submission
                        </Button>
                      )}

                      {bid.overallScore && (
                        <Paper
                          variant="outlined"
                          sx={{
                            p: 2,
                            bgcolor: 'grey.50',
                            borderRadius: 2,
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 1
                          }}
                        >
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <Typography variant="subtitle2" color="text.secondary">Evaluation Score</Typography>
                            <Chip
                              label={bid.overallScore >= 70 ? 'Excellent' : 'Review Required'}
                              color={bid.overallScore >= 70 ? 'success' : 'warning'}
                              size="small"
                              variant="outlined"
                            />
                          </Box>
                          <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: 1 }}>
                            <Typography variant="h4" fontWeight="bold" color={bid.overallScore >= 70 ? 'success.main' : 'warning.main'}>
                              {bid.overallScore}
                            </Typography>
                            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>/ 100</Typography>
                          </Box>
                          <LinearProgress
                            variant="determinate"
                            value={bid.overallScore}
                            color={bid.overallScore >= 70 ? 'success' : 'warning'}
                            sx={{ height: 8, borderRadius: 4 }}
                          />
                        </Paper>
                      )}
                    </Grid>

                    {/* Technical Evaluation Results */}
                    {(bid.technicalScore > 0 || bid.technicalComments || bid.technicalStatus !== 'pending' || (bid.technicalEvaluationDetails && bid.technicalEvaluationDetails.length > 0)) && (
                      <Grid item xs={12}>
                        <Paper
                          variant="outlined"
                          sx={{
                            p: 3,
                            bgcolor: bid.technicalStatus === 'technical_pass' ? '#f0fdf4' : '#fef2f2',
                            borderColor: bid.technicalStatus === 'technical_pass' ? '#bbf7d0' : '#fecaca',
                            borderRadius: 3,
                            position: 'relative',
                            overflow: 'hidden',
                            mb: 2
                          }}
                        >
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                            <Box>
                              <Typography variant="subtitle2" color="text.secondary" sx={{ textTransform: 'uppercase', letterSpacing: 1, fontWeight: 'bold', mb: 1 }}>
                                Technical Evaluation Result
                              </Typography>
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                {bid.technicalStatus === 'technical_pass' ? (
                                  <CheckCircleIcon color="success" />
                                ) : (
                                  <CancelIcon color="error" />
                                )}
                                <Typography variant="h6" fontWeight="bold" color={bid.technicalStatus === 'technical_pass' ? 'success.main' : 'error.main'}>
                                  {bid.technicalStatus === 'technical_pass' ? 'PASSED' : 'FAILED'}
                                </Typography>
                              </Box>
                            </Box>
                            <Box sx={{ textAlign: 'right' }}>
                              <Typography variant="caption" color="text.secondary" display="block">Technical Score</Typography>
                              <Typography variant="h4" fontWeight="bold" color="primary.main">
                                {bid.technicalScore}<Typography component="span" variant="body2" color="text.secondary">/100</Typography>
                              </Typography>
                            </Box>
                          </Box>

                          {bid.technicalEvaluationDetails && bid.technicalEvaluationDetails.length > 0 && (
                            <Box sx={{ mt: 2 }}>
                              <Typography variant="subtitle2" fontWeight="bold" sx={{ mb: 1, color: 'text.secondary', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                                Detailed Requirement Feedback
                              </Typography>
                              <Stack spacing={1}>
                                {bid.technicalEvaluationDetails.map((detail, dIdx) => (
                                  <Box key={dIdx} sx={{ p: 1.5, bgcolor: 'white', borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
                                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
                                      <Typography variant="body2" fontWeight="bold">{detail.requirement}</Typography>
                                      <Chip
                                        label={detail.status?.toUpperCase()}
                                        size="small"
                                        color={detail.status === 'pass' ? 'success' : detail.status === 'fail' ? 'error' : 'warning'}
                                        sx={{ height: 20, fontSize: '0.65rem', fontWeight: 'bold' }}
                                      />
                                    </Box>
                                    {detail.comments && (
                                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', fontStyle: 'italic' }}>
                                        "{detail.comments}"
                                      </Typography>
                                    )}
                                  </Box>
                                ))}
                              </Stack>
                            </Box>
                          )}

                          {(bid.technicalComments || bid.financialComments || bid.comments) ? (
                            <Box sx={{ mt: 2, p: 2, bgcolor: 'rgba(255,255,255,0.5)', borderRadius: 2, border: '1px dashed rgba(0,0,0,0.1)' }}>
                              <Typography variant="subtitle2" fontWeight="bold" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                <DescriptionIcon fontSize="small" /> Overall Evaluator Comments:
                              </Typography>
                              {bid.technicalComments && (
                                <Typography variant="body2" sx={{ fontStyle: 'italic', color: 'text.primary', whiteSpace: 'pre-wrap', mb: bid.financialComments ? 1 : 0 }}>
                                  <strong>Technical:</strong> "{bid.technicalComments}"
                                </Typography>
                              )}
                              {bid.financialComments && (
                                <Typography variant="body2" sx={{ fontStyle: 'italic', color: 'text.primary', whiteSpace: 'pre-wrap', mb: bid.comments ? 1 : 0 }}>
                                  <strong>Financial:</strong> "{bid.financialComments}"
                                </Typography>
                              )}
                              {bid.comments && !bid.technicalComments && !bid.financialComments && (
                                <Typography variant="body2" sx={{ fontStyle: 'italic', color: 'text.primary', whiteSpace: 'pre-wrap' }}>
                                  "{bid.comments}"
                                </Typography>
                              )}
                            </Box>
                          ) : (
                            <Box sx={{ mt: 2, p: 2, bgcolor: 'rgba(0,0,0,0.02)', borderRadius: 2, border: '1px solid rgba(0,0,0,0.05)' }}>
                              <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
                                No summary comment provided by the evaluator.
                              </Typography>
                            </Box>
                          )}
                        </Paper>
                      </Grid>
                    )}

                    {/* Financial Evaluation Results */}
                    {(bid.financialScore > 0 || bid.financialComments || bid.status === 'under_review' || bid.status === 'financially_approved') && (
                      <Grid item xs={12}>
                        <Paper
                          variant="outlined"
                          sx={{
                            p: 3,
                            bgcolor: '#f0f9ff',
                            borderColor: '#bae6fd',
                            borderRadius: 3,
                            mb: 2
                          }}
                        >
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                            <Box>
                              <Typography variant="subtitle2" color="text.secondary" sx={{ textTransform: 'uppercase', letterSpacing: 1, fontWeight: 'bold', mb: 1 }}>
                                Financial Evaluation Result
                              </Typography>
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                <AttachMoneyIcon color="primary" />
                                <Typography variant="h6" fontWeight="bold" color="primary.main">
                                  {bid.financialScore > 0 ? 'FINANCIAL REVIEW COMPLETED' : 'FINANCIAL REVIEW IN PROGRESS'}
                                </Typography>
                              </Box>
                            </Box>
                            <Box sx={{ textAlign: 'right' }}>
                              <Typography variant="caption" color="text.secondary" display="block">Financial Score</Typography>
                              <Typography variant="h4" fontWeight="bold" color="primary.main">
                                {bid.financialScore > 0 ? bid.financialScore : '---'}<Typography component="span" variant="body2" color="text.secondary">/100</Typography>
                              </Typography>
                            </Box>
                          </Box>

                          <Grid container spacing={2} sx={{ mb: 2 }}>
                            <Grid item xs={12} md={4}>
                              <Box sx={{ p: 1.5, bgcolor: 'white', borderRadius: 2, border: '1px solid #e0f2fe' }}>
                                <Typography variant="caption" color="text.secondary" display="block">Budget Compliance</Typography>
                                <Typography variant="subtitle1" fontWeight="bold">
                                  {bid.budgetScore > 0 ? `${bid.budgetScore} pts` : (bid.financialScore > 0 ? '0 pts' : 'Pending')}
                                </Typography>
                              </Box>
                            </Grid>
                            <Grid item xs={12} md={4}>
                              <Box sx={{ p: 1.5, bgcolor: 'white', borderRadius: 2, border: '1px solid #e0f2fe' }}>
                                <Typography variant="caption" color="text.secondary" display="block">Tax Compliance</Typography>
                                <Typography variant="subtitle1" fontWeight="bold">
                                  {bid.taxScore > 0 ? `${bid.taxScore} pts` : (bid.financialScore > 0 ? '0 pts' : 'Pending')}
                                </Typography>
                              </Box>
                            </Grid>
                            <Grid item xs={12} md={4}>
                              <Box sx={{ p: 1.5, bgcolor: 'white', borderRadius: 2, border: '1px solid #e0f2fe' }}>
                                <Typography variant="caption" color="text.secondary" display="block">Financial Strength</Typography>
                                <Typography variant="subtitle1" fontWeight="bold">
                                  {bid.strengthScore > 0 ? `${bid.strengthScore} pts` : (bid.financialScore > 0 ? '0 pts' : 'Pending')}
                                </Typography>
                              </Box>
                            </Grid>
                          </Grid>

                          {bid.financialComments && (
                            <Box sx={{ p: 2, bgcolor: 'rgba(255,255,255,0.5)', borderRadius: 2, border: '1px dashed rgba(0,0,0,0.1)' }}>
                              <Typography variant="subtitle2" fontWeight="bold" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                <DescriptionIcon fontSize="small" /> Financial Evaluator Comments:
                              </Typography>
                              <Typography variant="body2" sx={{ fontStyle: 'italic', color: 'text.primary', whiteSpace: 'pre-wrap' }}>
                                "{bid.financialComments}"
                              </Typography>
                            </Box>
                          )}
                        </Paper>
                      </Grid>
                    )}

                    {/* Award Acceptance Section */}
                    {bid.awardStatus === 'pending_acceptance' && (
                      <Grid item xs={12}>
                        <Paper sx={{ p: 2, bgcolor: '#fff7ed', border: '1px solid #fdba74', borderRadius: 2 }}>
                          <Typography variant="h6" color="warning.main" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            ⚠️ Action Required: Award Provisional Acceptance
                          </Typography>
                          <Typography variant="body2" paragraph>
                            Congratulations! You have been provisionally awarded this tender.
                            You must accept this award by <strong>{bid.acceptanceDeadline ? new Date(bid.acceptanceDeadline).toLocaleString() : '24 hours'}</strong>,
                            otherwise it will be revoked.
                          </Typography>
                          <Stack direction="row" spacing={2}>
                            <Button
                              variant="contained"
                              color="success"
                              onClick={() => handleAwardResponse(bid._id, 'accept')}
                            >
                              Accept Award
                            </Button>
                            <Button
                              variant="outlined"
                              color="error"
                              onClick={() => handleAwardResponse(bid._id, 'decline')}
                            >
                              Decline
                            </Button>
                          </Stack>
                        </Paper>
                      </Grid>
                    )}
                  </Grid>
                </CardContent>
              </Card>
            ))}
          </Stack>
        )}
      </AnimatePresence>
    </Container>
  );
};

export default MyBids;


