import { API_BASE_URL } from '../../config/api';
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Box,
  Container,
  Grid,
  Card,
  CardContent,
  Typography,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
  Avatar,
  IconButton,
  Tooltip,
  CircularProgress,
  useTheme,
  Divider,
  LinearProgress
} from '@mui/material';
import {
  Assignment as AssignmentIcon,
  CheckCircle as CheckCircleIcon,
  Cancel as CancelIcon,
  AccessTime as AccessTimeIcon,
  Visibility as VisibilityIcon,
  TrendingUp as TrendingUpIcon,
  Assessment as AssessmentIcon,
  Engineering as EngineeringIcon,
  Rule as RuleIcon,
  FactCheck as FactCheckIcon,
  ArrowForward as ArrowForwardIcon,
  Science as ScienceIcon,
  Construction as ConstructionIcon
} from '@mui/icons-material';

const StatCard = ({ title, value, icon, color, description, delay }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.5, delay }}
  >
    <Card sx={{ height: '100%', borderRadius: 4, boxShadow: '0 4px 20px rgba(0,0,0,0.05)', position: 'relative', overflow: 'hidden' }}>
      <Box sx={{
        position: 'absolute',
        top: 0,
        right: 0,
        width: '100px',
        height: '100px',
        background: `linear-gradient(135deg, transparent 50%, ${color}15 50%)`,
        borderRadius: '0 0 0 100%'
      }} />
      <CardContent sx={{ p: 3 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
          <Avatar sx={{ bgcolor: `${color}15`, color: color, width: 56, height: 56, borderRadius: 3 }}>
            {icon}
          </Avatar>
          {description && (
            <Chip label={description} size="small" sx={{ bgcolor: `${color}10`, color: color, fontWeight: 600 }} />
          )}
        </Box>
        <Typography variant="h3" fontWeight="800" sx={{ color: '#1e293b', mb: 1 }}>
          {value}
        </Typography>
        <Typography variant="body2" color="text.secondary" fontWeight="600">
          {title}
        </Typography>
      </CardContent>
    </Card>
  </motion.div>
);

const TechnicalDashboard = () => {
  const theme = useTheme();
  const [systemStats, setSystemStats] = useState({});
  const [recentInspections, setRecentInspections] = useState([]);
  const [pendingTasks, setPendingTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const token = sessionStorage.getItem('token');
        const headers = {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        };

        const [bidsRes, tendersRes] = await Promise.all([
          fetch(`${API_BASE_URL}/api/bids`, { headers }),
          fetch(`${API_BASE_URL}/api/tenders`, { headers })
        ]);

        const bidsJson = await bidsRes.json();
        const tendersJson = await tendersRes.json();

        if (bidsJson.success && tendersJson.success) {
          const bids = bidsJson.data || [];
          const tenders = tendersJson.data || [];

          // Calculate statistics
          const pendingEvaluations = bids.filter(bid =>
            bid.status === 'submitted' || bid.status === 'under_review'
          ).length;

          const completedEvaluations = bids.filter(bid =>
            bid.status === 'evaluated' && bid.technicalScore > 0
          ).length;

          const totalBids = bids.length;
          const averageTechnicalScore = completedEvaluations > 0
            ? Math.round(
              bids
                .filter(bid => bid.technicalScore > 0)
                .reduce((sum, bid) => sum + (bid.technicalScore || 0), 0) / completedEvaluations
            )
            : 0;

          setSystemStats({
            pendingEvaluations,
            completedEvaluations,
            totalBids,
            averageTechnicalScore
          });

          // Recent inspections
          const recentBids = bids
            .filter(bid => bid.technicalScore > 0 && (bid.status === 'evaluated' || bid.technicalStatus === 'technical_pass' || bid.technicalStatus === 'technical_fail'))
            .sort((a, b) => new Date(b.evaluatedAt || b.submittedAt || 0) - new Date(a.evaluatedAt || a.submittedAt || 0))
            .slice(0, 5)
            .map(bid => {
              const tender = tenders.find(t => t._id === (bid.tender?._id || bid.tender));
              const technicalScore = bid.technicalScore || 0;

              let overallCompliance = "non_compliant";
              if (bid.technicalStatus === 'technical_pass') {
                overallCompliance = "compliant";
              } else if (bid.technicalStatus === 'technical_fail') {
                overallCompliance = "non_compliant";
              } else {
                overallCompliance = technicalScore >= 70 ? "compliant" : technicalScore >= 50 ? "conditional" : "non_compliant";
              }

              return {
                id: bid._id,
                tenderTitle: tender?.title || 'Unknown Tender',
                bidderName: bid.bidderName || 'Unknown Bidder',
                inspectionDate: bid.evaluatedAt
                  ? new Date(bid.evaluatedAt).toLocaleDateString()
                  : new Date(bid.submittedAt || Date.now()).toLocaleDateString(),
                complianceRate: technicalScore,
                status: "completed",
                overallCompliance: overallCompliance
              };
            });

          setRecentInspections(recentBids);

          // Pending tasks
          const pendingBids = bids
            .filter(bid => bid.status === 'submitted' || bid.status === 'under_review')
            .map(bid => {
              const tender = tenders.find(t => t._id === (bid.tender?._id || bid.tender));
              return {
                id: bid._id,
                tenderTitle: tender?.title || 'Unknown Tender',
                tenderId: tender?._id || bid.tender,
                bidderName: bid.bidderName || 'Unknown Bidder',
                proposedAmount: bid.proposedAmount || 0,
                currency: bid.currency || 'ETB',
                submittedDate: bid.submittedAt
                  ? new Date(bid.submittedAt).toLocaleDateString()
                  : 'N/A',
                status: bid.status
              };
            })
            .sort((a, b) => {
              const dateA = new Date(a.submittedDate === 'N/A' ? 0 : a.submittedDate);
              const dateB = new Date(b.submittedDate === 'N/A' ? 0 : b.submittedDate);
              return dateB - dateA;
            })
            .slice(0, 10);

          setPendingTasks(pendingBids);
        }
      } catch (error) {
        console.error('Error fetching technical evaluation data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const getStatusColor = (status) => {
    switch (status) {
      case 'submitted': return 'info';
      case 'under_review': return 'warning';
      case 'evaluated': return 'success';
      case 'technical_pass': return 'success';
      case 'technical_fail': return 'error';
      default: return 'default';
    }
  };

  return (
    <Box sx={{ p: { xs: 2, md: 4 }, maxWidth: '1600px', margin: '0 auto', minHeight: '100vh', bgcolor: '#f8fafc' }}>
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
        <Box sx={{
          mb: 5,
          p: 4,
          borderRadius: 4,
          background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
          color: 'white',
          boxShadow: '0 10px 30px -10px rgba(0,0,0,0.3)',
          display: 'flex',
          alignItems: 'center',
          gap: 3
        }}>
          <Avatar sx={{ width: 80, height: 80, bgcolor: 'primary.main', boxShadow: '0 0 20px rgba(59, 130, 246, 0.5)' }}>
            <EngineeringIcon sx={{ fontSize: 40 }} />
          </Avatar>
          <Box>
            <Typography variant="h3" fontWeight="800" sx={{ letterSpacing: '-1px', mb: 1 }}>
              Technical Dashboard
            </Typography>
            <Typography variant="h6" sx={{ opacity: 0.8, fontWeight: 400 }}>
              Overview of technical evaluations, inspections, and compliance reports
            </Typography>
          </Box>
        </Box>
      </motion.div>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '400px' }}>
          <CircularProgress size={60} thickness={4} />
        </Box>
      ) : (
        <>
          {/* Stats Grid */}
          <Grid container spacing={3} sx={{ mb: 5 }}>
            <Grid item xs={12} sm={6} lg={3}>
              <StatCard
                title="Pending Evaluations"
                value={systemStats.pendingEvaluations || 0}
                icon={<AssignmentIcon />}
                color="#f59e0b"
                description="Needs Review"
                delay={0.1}
              />
            </Grid>
            <Grid item xs={12} sm={6} lg={3}>
              <StatCard
                title="Completed Evaluations"
                value={systemStats.completedEvaluations || 0}
                icon={<CheckCircleIcon />}
                color="#10b981"
                description="This Month"
                delay={0.2}
              />
            </Grid>
            <Grid item xs={12} sm={6} lg={3}>
              <StatCard
                title="Average Score"
                value={`${systemStats.averageTechnicalScore || 0}%`}
                icon={<AssessmentIcon />}
                color="#8b5cf6"
                description="Technical Quality"
                delay={0.3}
              />
            </Grid>
            <Grid item xs={12} sm={6} lg={3}>
              <StatCard
                title="Total Bids"
                value={systemStats.totalBids || 0}
                icon={<FactCheckIcon />}
                color="#3b82f6"
                description="All Time"
                delay={0.4}
              />
            </Grid>
          </Grid>

          <Grid container spacing={4}>
            {/* Main Content Area */}
            <Grid item xs={12} lg={8}>
              {/* Pending Tasks Table */}
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.2 }}>
                <Paper sx={{ borderRadius: 4, overflow: 'hidden', boxShadow: '0 4px 20px rgba(0,0,0,0.05)', border: '1px solid #e2e8f0', mb: 4 }}>
                  <Box sx={{ p: 3, borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', bgcolor: 'white' }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                      <Avatar sx={{ bgcolor: '#eff6ff', color: '#3b82f6' }}><AccessTimeIcon /></Avatar>
                      <Typography variant="h6" fontWeight="700" color="#1e293b">
                        Pending Evaluations
                      </Typography>
                    </Box>
                    <Chip label={`${pendingTasks.length} Tasks`} color="primary" size="small" sx={{ fontWeight: 700 }} />
                  </Box>

                  {pendingTasks.length === 0 ? (
                    <Box sx={{ p: 6, textAlign: 'center' }}>
                      <CheckCircleIcon sx={{ fontSize: 60, color: '#cbd5e1', mb: 2 }} />
                      <Typography variant="h6" color="text.secondary">All caught up!</Typography>
                      <Typography variant="body2" color="text.secondary">No pending evaluations at the moment.</Typography>
                    </Box>
                  ) : (
                    <TableContainer>
                      <Table>
                        <TableHead sx={{ bgcolor: '#f8fafc' }}>
                          <TableRow>
                            <TableCell sx={{ fontWeight: 700, color: '#64748b' }}>Tender / Bidder</TableCell>
                            <TableCell sx={{ fontWeight: 700, color: '#64748b' }}>Submitted</TableCell>
                            <TableCell sx={{ fontWeight: 700, color: '#64748b' }}>Status</TableCell>
                            <TableCell align="right" sx={{ fontWeight: 700, color: '#64748b' }}>Action</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {pendingTasks.map((task) => (
                            <TableRow key={task.id} hover sx={{ '&:last-child td, &:last-child th': { border: 0 } }}>
                              <TableCell>
                                <Typography variant="subtitle2" fontWeight="700" color="#1e293b">
                                  {task.tenderTitle}
                                </Typography>
                                <Typography variant="caption" color="text.secondary">
                                  {task.bidderName} • {task.currency} {task.proposedAmount?.toLocaleString()}
                                </Typography>
                              </TableCell>
                              <TableCell>
                                <Typography variant="body2" color="#475569">
                                  {task.submittedDate}
                                </Typography>
                              </TableCell>
                              <TableCell>
                                <Chip
                                  label={task.status.replace('_', ' ')}
                                  size="small"
                                  color={getStatusColor(task.status)}
                                  variant="outlined"
                                  sx={{ fontWeight: 600, textTransform: 'capitalize' }}
                                />
                              </TableCell>
                              <TableCell align="right">
                                <Button
                                  component={Link}
                                  to={`/dashboard/technical-evaluation?bidId=${task.id}&tenderId=${task.tenderId}`}
                                  variant="contained"
                                  size="small"
                                  endIcon={<ArrowForwardIcon />}
                                  sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600, boxShadow: 'none' }}
                                >
                                  Evaluate
                                </Button>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  )}
                </Paper>
              </motion.div>

              {/* Recent History */}
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.3 }}>
                <Paper sx={{ borderRadius: 4, overflow: 'hidden', boxShadow: '0 4px 20px rgba(0,0,0,0.05)', border: '1px solid #e2e8f0' }}>
                  <Box sx={{ p: 3, borderBottom: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', gap: 2, bgcolor: 'white' }}>
                    <Avatar sx={{ bgcolor: '#f0fdf4', color: '#16a34a' }}><RuleIcon /></Avatar>
                    <Typography variant="h6" fontWeight="700" color="#1e293b">
                      Recent Evaluations
                    </Typography>
                  </Box>
                  <TableContainer>
                    <Table>
                      <TableHead sx={{ bgcolor: '#f8fafc' }}>
                        <TableRow>
                          <TableCell sx={{ fontWeight: 700, color: '#64748b' }}>Tender</TableCell>
                          <TableCell sx={{ fontWeight: 700, color: '#64748b' }}>Bidder</TableCell>
                          <TableCell sx={{ fontWeight: 700, color: '#64748b' }}>Score</TableCell>
                          <TableCell sx={{ fontWeight: 700, color: '#64748b' }}>Result</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {recentInspections.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={4} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                              No recent evaluations found.
                            </TableCell>
                          </TableRow>
                        ) : (
                          recentInspections.map((inspection) => (
                            <TableRow key={inspection.id} hover>
                              <TableCell>
                                <Typography variant="body2" fontWeight="600" color="#1e293b">
                                  {inspection.tenderTitle}
                                </Typography>
                              </TableCell>
                              <TableCell>
                                <Typography variant="body2" color="#475569">
                                  {inspection.bidderName}
                                </Typography>
                              </TableCell>
                              <TableCell>
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                  <LinearProgress
                                    variant="determinate"
                                    value={inspection.complianceRate}
                                    sx={{ width: 60, height: 6, borderRadius: 3, bgcolor: '#e2e8f0', '& .MuiLinearProgress-bar': { bgcolor: inspection.complianceRate >= 70 ? '#10b981' : '#ef4444' } }}
                                  />
                                  <Typography variant="caption" fontWeight="700">
                                    {inspection.complianceRate}%
                                  </Typography>
                                </Box>
                              </TableCell>
                              <TableCell>
                                <Chip
                                  label={inspection.overallCompliance === 'compliant' ? 'Passed' : 'Failed'}
                                  size="small"
                                  sx={{
                                    bgcolor: inspection.overallCompliance === 'compliant' ? '#dcfce7' : '#fee2e2',
                                    color: inspection.overallCompliance === 'compliant' ? '#166534' : '#991b1b',
                                    fontWeight: 700
                                  }}
                                />
                              </TableCell>
                            </TableRow>
                          ))
                        )}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </Paper>
              </motion.div>
            </Grid>

            {/* Sidebar */}
            <Grid item xs={12} lg={4}>
              <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5, delay: 0.4 }}>
                <Card sx={{ borderRadius: 4, boxShadow: '0 4px 20px rgba(0,0,0,0.05)', border: '1px solid #e2e8f0', mb: 3 }}>
                  <CardContent sx={{ p: 3 }}>
                    <Typography variant="h6" fontWeight="700" sx={{ mb: 3, display: 'flex', alignItems: 'center', gap: 1 }}>
                      ⚡ Quick Actions
                    </Typography>
                    <Grid container spacing={2}>
                      <Grid item xs={12}>
                        <Button
                          component={Link}
                          to="/dashboard/technical-evaluation"
                          fullWidth
                          variant="contained"
                          startIcon={<ScienceIcon />}
                          sx={{
                            py: 1.5,
                            bgcolor: '#0ea5e9',
                            '&:hover': { bgcolor: '#0284c7' },
                            borderRadius: 2,
                            justifyContent: 'flex-start',
                            fontWeight: 600
                          }}
                        >
                          Technical Evaluation
                        </Button>
                      </Grid>
                      <Grid item xs={12}>
                        <Button
                          component={Link}
                          to="/dashboard/manage-tenders"
                          fullWidth
                          variant="outlined"
                          startIcon={<VisibilityIcon />}
                          sx={{
                            py: 1.5,
                            borderRadius: 2,
                            justifyContent: 'flex-start',
                            fontWeight: 600,
                            borderColor: '#cbd5e1',
                            color: '#475569'
                          }}
                        >
                          View All Tenders
                        </Button>
                      </Grid>
                    </Grid>
                  </CardContent>
                </Card>

                {/* Guidelines Card */}
                <Card sx={{ borderRadius: 4, boxShadow: '0 4px 20px rgba(0,0,0,0.05)', border: '1px solid #e2e8f0', bgcolor: '#f0f9ff' }}>
                  <CardContent sx={{ p: 3 }}>
                    <Typography variant="h6" fontWeight="700" color="#0369a1" sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                      <FactCheckIcon /> Evaluation Guidelines
                    </Typography>
                    <Box component="ul" sx={{ pl: 2, m: 0, color: '#334155', typography: 'body2' }}>
                      <Box component="li" sx={{ mb: 1 }}>Technical Score must be ≥ 70% to pass.</Box>
                      <Box component="li" sx={{ mb: 1 }}>Provide detailed comments for every evaluation.</Box>
                      <Box component="li" sx={{ mb: 1 }}>Physical inspection is required for awarded bids.</Box>
                      <Box component="li">Submit the final report only when all bids are evaluated.</Box>
                    </Box>
                  </CardContent>
                </Card>
              </motion.div>
            </Grid>
          </Grid>
        </>
      )}
    </Box>
  );
};

export default TechnicalDashboard;

