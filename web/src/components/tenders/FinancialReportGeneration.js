import { API_BASE_URL } from '../../config/api';
import React, { useState, useEffect } from 'react';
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
  Divider
} from '@mui/material';
import {
  Assessment as AssessmentIcon,
  GetApp as GetAppIcon,
  Close as CloseIcon,
  AttachMoney as AttachMoneyIcon,
  TrendingUp as TrendingUpIcon,
  TrendingDown as TrendingDownIcon,
  AccountBalance as AccountBalanceIcon,
  BarChart as BarChartIcon,
  PieChart as PieChartIcon,
  Description as DescriptionIcon,
  Event as EventIcon,
  Gavel as GavelIcon
} from '@mui/icons-material';

const FinancialReportGeneration = () => {
  const { user } = useAuth();
  const theme = useTheme();
  const [tenders, setTenders] = useState([]);
  const [bids, setBids] = useState([]);
  const [selectedTender, setSelectedTender] = useState(null);
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showReport, setShowReport] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const token = sessionStorage.getItem('token');
      const [tendersRes, bidsRes] = await Promise.all([
        fetch(`${API_BASE_URL}/api/tenders`),
        fetch(`${API_BASE_URL}/api/bids`, { headers: token ? { Authorization: `Bearer ${token}` } : {} })
      ]);

      const tendersJson = await tendersRes.json();
      const bidsJson = await bidsRes.json();

      if (tendersJson.success && bidsJson.success) {
        setTenders(tendersJson.data);
        setBids(bidsJson.data);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    }
    setLoading(false);
  };

  const generateFinancialReport = (tender) => {
    const tenderBids = bids.filter(bid =>
      (bid.tender?._id || bid.tender) === tender._id
    );

    const evaluatedBids = tenderBids.filter(bid => bid.status === 'evaluated');
    const pendingBids = tenderBids.filter(bid => bid.status !== 'evaluated');

    const totalBudget = tender.budget || 0;
    const totalBidAmount = tenderBids.reduce((sum, bid) => sum + (bid.proposedAmount || 0), 0);
    const averageBidAmount = tenderBids.length > 0 ? totalBidAmount / tenderBids.length : 0;
    const lowestBid = tenderBids.length > 0 ? Math.min(...tenderBids.map(bid => bid.proposedAmount || 0)) : 0;
    const highestBid = tenderBids.length > 0 ? Math.max(...tenderBids.map(bid => bid.proposedAmount || 0)) : 0;

    const budgetVariance = totalBudget - averageBidAmount;
    const budgetVariancePercent = totalBudget > 0 ? (budgetVariance / totalBudget) * 100 : 0;

    const report = {
      tender: tender,
      summary: {
        totalBids: tenderBids.length,
        evaluatedBids: evaluatedBids.length,
        pendingBids: pendingBids.length,
        totalBudget: totalBudget,
        totalBidAmount: totalBidAmount,
        averageBidAmount: averageBidAmount,
        lowestBid: lowestBid,
        highestBid: highestBid,
        budgetVariance: budgetVariance,
        budgetVariancePercent: budgetVariancePercent
      },
      bids: tenderBids.map(bid => {
        // Determine compliance based on scores if explicit status is missing
        const budgetStatus = bid.budgetCompliance || (bid.budgetScore >= 7 ? 'compliant' : bid.budgetScore >= 5 ? 'minor_issues' : 'non_compliant');
        const taxStatus = bid.taxCompliance || (bid.taxScore >= 7 ? 'compliant' : 'non_compliant');
        const strengthStatus = bid.financialStrength || (bid.strengthScore >= 8 ? 'excellent' : bid.strengthScore >= 6 ? 'strong' : bid.strengthScore >= 4 ? 'moderate' : 'weak');

        return {
          _id: bid._id,
          bidderName: bid.bidderName,
          proposedAmount: bid.proposedAmount || 0,
          createdAt: bid.createdAt,
          financialScore: bid.financialScore || 0,
          taxCompliance: taxStatus,
          financialStrength: strengthStatus,
          budgetCompliance: budgetStatus,
          varianceFromBudget: totalBudget - (bid.proposedAmount || 0),
          variancePercent: totalBudget > 0 ? ((totalBudget - (bid.proposedAmount || 0)) / totalBudget) * 100 : 0,
          overallScore: bid.totalScore || bid.financialScore || 0,
          status: bid.status || 'submitted'
        };
      }),
      generatedAt: new Date().toISOString(),
      generatedBy: user?.profile?.fullName || user?.username
    };

    setReportData(report);
    setShowReport(true);
  };

  const exportReport = () => {
    if (!reportData) return;

    const reportText = `
FINANCIAL REPORT - ${reportData.tender.title}
Generated on: ${new Date(reportData.generatedAt).toLocaleString()}
Generated by: ${reportData.generatedBy}

TENDER SUMMARY:
- Total Budget: ETB ${reportData.summary.totalBudget.toLocaleString()}
- Total Bids Received: ${reportData.summary.totalBids}
- Evaluated Bids: ${reportData.summary.evaluatedBids}
- Pending Evaluation: ${reportData.summary.pendingBids}

FINANCIAL ANALYSIS:
- Total Bid Amount: ETB ${reportData.summary.totalBidAmount.toLocaleString()}
- Average Bid Amount: ETB ${reportData.summary.averageBidAmount.toLocaleString()}
- Lowest Bid: ETB ${reportData.summary.lowestBid.toLocaleString()}
- Highest Bid: ETB ${reportData.summary.highestBid.toLocaleString()}
- Budget Variance: ETB ${reportData.summary.budgetVariance.toLocaleString()} (${reportData.summary.budgetVariancePercent.toFixed(2)}%)

BID DETAILS:
${reportData.bids.map((bid, index) => `
${index + 1}. ${bid.bidderName}
   - Proposed Amount: ETB ${bid.proposedAmount.toLocaleString()}
   - Financial Score: ${bid.financialScore}/100
   - Budget Compliance: ${bid.budgetCompliance}
   - Tax Compliance: ${bid.taxCompliance}
   - Financial Strength: ${bid.financialStrength}
   - Variance from Budget: ETB ${bid.varianceFromBudget.toLocaleString()} (${bid.variancePercent.toFixed(2)}%)
   - Status: ${bid.status}
   - Overall Score: ${bid.overallScore || 'N/A'}
`).join('')}
    `.trim();

    const blob = new Blob([reportText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `financial-report-${reportData.tender.title.replace(/\s+/g, '-')}-${new Date().toISOString().split('T')[0]}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const submitToCommittee = async () => {
    if (!reportData) return;

    try {
      const response = await fetch(`${API_BASE_URL}/api/tenders/${reportData.tender._id}/financial-report`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          summary: reportData.summary,
          bidsAnalysis: reportData.bids,
          submittedBy: user?.profile?.fullName || user?.username || 'Finance Officer'
        })
      });

      const result = await response.json();

      if (result.success) {
        alert('✅ Financial report submitted to Tender Committee successfully!');
        setShowReport(false);
      } else {
        throw new Error(result.message || 'Failed to submit report');
      }
    } catch (error) {
      console.error('Error submitting report:', error);
      alert(`❌ Error: ${error.message || 'Failed to submit report'}`);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'open': return 'success';
      case 'closed': return 'default';
      case 'cancelled': return 'error';
      case 'draft': return 'warning';
      default: return 'default';
    }
  };

  const getComplianceColor = (compliance) => {
    return compliance === 'Compliant' ? 'success' : 'error';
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
          mb: 3,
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
            <AssessmentIcon fontSize="large" />
          </Box>
          <Box>
            <Typography variant="h4" fontWeight="bold" gutterBottom>
              Financial Report Generation
            </Typography>
            <Typography variant="body1" sx={{ opacity: 0.9 }}>
              Generate detailed financial analysis and reports for tenders
            </Typography>
          </Box>
        </Box>
      </Paper>

      {/* Tenders List */}
      <Paper elevation={0} sx={{ p: 4, borderRadius: 4, border: '1px solid', borderColor: 'divider' }}>
        <Typography variant="h6" fontWeight="bold" gutterBottom sx={{ mb: 3 }}>
          Select Tender for Financial Report
        </Typography>

        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
            <CircularProgress />
          </Box>
        ) : tenders.length === 0 ? (
          <Box sx={{ textAlign: 'center', py: 8 }}>
            <Typography variant="h1" sx={{ mb: 2 }}>📋</Typography>
            <Typography variant="h5" color="text.secondary">No tenders found.</Typography>
          </Box>
        ) : (
          <Grid container spacing={3}>
            {tenders.map((tender, index) => {
              const tenderBids = bids.filter(bid =>
                (bid.tender?._id || bid.tender) === tender._id
              );

              return (
                <Grid item xs={12} md={6} lg={4} key={tender._id}>
                  <Card
                    component={motion.div}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    elevation={0}
                    sx={{
                      height: '100%',
                      borderRadius: 3,
                      border: '1px solid',
                      borderColor: 'divider',
                      transition: 'all 0.2s',
                      '&:hover': {
                        transform: 'translateY(-4px)',
                        boxShadow: theme.shadows[4],
                        borderColor: 'primary.main'
                      }
                    }}
                  >
                    <CardContent>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                        <Chip
                          label={tender.status}
                          color={getStatusColor(tender.status)}
                          size="small"
                          sx={{ textTransform: 'uppercase', fontWeight: 'bold' }}
                        />
                        <Tooltip title="Bids received">
                          <Chip
                            icon={<GavelIcon sx={{ fontSize: 16 }} />}
                            label={tenderBids.length}
                            variant="outlined"
                            size="small"
                          />
                        </Tooltip>
                      </Box>

                      <Typography variant="h6" fontWeight="bold" gutterBottom noWrap>
                        {tender.title}
                      </Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 2, height: 40, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
                        {tender.description}
                      </Typography>

                      <Stack spacing={1} sx={{ mb: 3 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, color: 'text.secondary' }}>
                          <AttachMoneyIcon fontSize="small" />
                          <Typography variant="caption">Budget: ETB {tender.budget?.toLocaleString()}</Typography>
                        </Box>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, color: 'text.secondary' }}>
                          <EventIcon fontSize="small" />
                          <Typography variant="caption">Closing: {new Date(tender.closingDate).toLocaleDateString()}</Typography>
                        </Box>
                      </Stack>

                      <Button
                        fullWidth
                        variant="contained"
                        onClick={() => generateFinancialReport(tender)}
                        disabled={tenderBids.length === 0}
                        startIcon={<BarChartIcon />}
                      >
                        Generate Report
                      </Button>
                    </CardContent>
                  </Card>
                </Grid>
              );
            })}
          </Grid>
        )}
      </Paper>

      {/* Financial Report Modal */}
      <Dialog
        open={showReport}
        onClose={() => setShowReport(false)}
        maxWidth="xl"
        fullWidth
        scroll="paper"
      >
        {reportData && (
          <>
            <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', bgcolor: 'primary.main', color: 'white' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <AssessmentIcon />
                <Typography variant="h6">Financial Report - {reportData.tender.title}</Typography>
              </Box>
              <IconButton onClick={() => setShowReport(false)} sx={{ color: 'white' }}>
                <CloseIcon />
              </IconButton>
            </DialogTitle>
            <DialogContent dividers>
              {/* Report Summary */}
              <Typography variant="h6" fontWeight="bold" gutterBottom sx={{ mt: 2 }}>
                Financial Summary
              </Typography>
              <Grid container spacing={3} sx={{ mb: 4 }}>
                {[
                  { label: 'Total Budget', value: `ETB ${reportData.summary.totalBudget.toLocaleString()}`, icon: <AccountBalanceIcon />, color: 'primary.main' },
                  { label: 'Total Bids', value: reportData.summary.totalBids, icon: <GavelIcon />, color: 'success.main' },
                  { label: 'Average Bid', value: `ETB ${reportData.summary.averageBidAmount.toLocaleString()}`, icon: <TrendingUpIcon />, color: 'warning.main' },
                  {
                    label: 'Budget Variance',
                    value: `${reportData.summary.budgetVariancePercent.toFixed(1)}%`,
                    icon: reportData.summary.budgetVariance >= 0 ? <TrendingUpIcon /> : <TrendingDownIcon />,
                    color: reportData.summary.budgetVariance >= 0 ? 'success.main' : 'error.main'
                  }
                ].map((stat, index) => (
                  <Grid item xs={12} sm={6} md={3} key={index}>
                    <Paper
                      variant="outlined"
                      sx={{
                        p: 3,
                        textAlign: 'center',
                        height: '100%',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        bgcolor: 'grey.50'
                      }}
                    >
                      <Box sx={{ color: stat.color, mb: 1 }}>{stat.icon}</Box>
                      <Typography variant="h5" fontWeight="bold" color={stat.color} gutterBottom>
                        {stat.value}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {stat.label}
                      </Typography>
                    </Paper>
                  </Grid>
                ))}
              </Grid>

              {/* Bids Analysis */}
              <Typography variant="h6" fontWeight="bold" gutterBottom>
                Bids Analysis
              </Typography>
              <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 2 }}>
                <Table>
                  <TableHead sx={{ bgcolor: 'grey.50' }}>
                    <TableRow>
                      <TableCell><strong>Bidder</strong></TableCell>
                      <TableCell align="right"><strong>Amount</strong></TableCell>
                      <TableCell align="center"><strong>Financial Score</strong></TableCell>
                      <TableCell align="center"><strong>Budget Compliance</strong></TableCell>
                      <TableCell align="center"><strong>Tax Compliance</strong></TableCell>
                      <TableCell align="center"><strong>Financial Strength</strong></TableCell>
                      <TableCell align="right"><strong>Variance</strong></TableCell>
                      <TableCell align="center"><strong>Status</strong></TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {reportData.bids.map((bid) => (
                      <TableRow key={bid._id} hover>
                        <TableCell fontWeight="bold">{bid.bidderName}</TableCell>
                        <TableCell align="right"><strong>ETB {bid.proposedAmount.toLocaleString()}</strong></TableCell>
                        <TableCell align="center">
                          {bid.financialScore > 0 ? (
                            <Chip
                              label={`${bid.financialScore}/100`}
                              color={bid.financialScore >= 70 ? 'success' : bid.financialScore >= 50 ? 'warning' : 'error'}
                              sx={{ fontWeight: 'bold', minWidth: 80 }}
                            />
                          ) : (
                            <Typography variant="body2" color="text.secondary">Not Reviewed</Typography>
                          )}
                        </TableCell>
                        <TableCell align="center">
                          <Chip
                            label={bid.budgetCompliance === 'compliant' ? 'Compliant' : bid.budgetCompliance === 'minor_issues' ? 'Minor Issues' : bid.budgetCompliance === 'non_compliant' ? 'Non-Compliant' : bid.budgetCompliance}
                            color={bid.budgetCompliance === 'compliant' ? 'success' : bid.budgetCompliance === 'minor_issues' ? 'warning' : 'error'}
                            size="small"
                            variant="outlined"
                          />
                        </TableCell>
                        <TableCell align="center">
                          <Chip
                            label={bid.taxCompliance === 'compliant' ? 'Compliant' : bid.taxCompliance === 'non_compliant' ? 'Non-Compliant' : bid.taxCompliance}
                            color={bid.taxCompliance === 'compliant' ? 'success' : bid.taxCompliance === 'non_compliant' ? 'error' : 'default'}
                            size="small"
                            variant="outlined"
                          />
                        </TableCell>
                        <TableCell align="center">
                          <Chip
                            label={bid.financialStrength === 'excellent' ? 'Excellent' : bid.financialStrength === 'strong' ? 'Strong' : bid.financialStrength === 'moderate' ? 'Moderate' : bid.financialStrength === 'weak' ? 'Weak' : bid.financialStrength}
                            color={bid.financialStrength === 'excellent' || bid.financialStrength === 'strong' ? 'success' : bid.financialStrength === 'moderate' ? 'warning' : bid.financialStrength === 'weak' ? 'error' : 'default'}
                            size="small"
                            variant="outlined"
                          />
                        </TableCell>
                        <TableCell align="right" sx={{ color: bid.varianceFromBudget >= 0 ? 'success.main' : 'error.main', fontWeight: 'bold' }}>
                          {bid.varianceFromBudget >= 0 ? '+' : ''}ETB {bid.varianceFromBudget.toLocaleString()}
                        </TableCell>
                        <TableCell align="center">
                          <Chip
                            label={bid.status}
                            color={bid.status === 'evaluated' ? 'success' : 'warning'}
                            size="small"
                            sx={{ textTransform: 'capitalize' }}
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </DialogContent>
            <DialogActions sx={{ p: 3 }}>
              <Button onClick={() => setShowReport(false)} color="inherit">Close</Button>
              <Button
                onClick={exportReport}
                variant="outlined"
                color="primary"
                startIcon={<GetAppIcon />}
              >
                Export Report
              </Button>
              <Button
                onClick={submitToCommittee}
                variant="contained"
                color="success"
                startIcon={<GetAppIcon />}
              >
                Submit to Committee
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </Container>
  );
};

export default FinancialReportGeneration;


