import { API_BASE_URL } from '../../config/api';
import React, { useState, useEffect } from 'react';
import { useAuth } from '../auth/AuthContext';
import { useNavigate } from 'react-router-dom';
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
  DialogContentText,
  DialogActions,
  TextField,
  useTheme,
  CircularProgress,
  Stack,
  Tooltip,
  Divider,
  InputAdornment
} from '@mui/material';
import {
  Description as DescriptionIcon,
  CheckCircle as CheckCircleIcon,
  Schedule as ScheduleIcon,
  Cancel as CancelIcon,
  Refresh as RefreshIcon,
  FilterList as FilterListIcon,
  Event as EventIcon,
  AttachMoney as AttachMoneyIcon,
  PlayArrow as PlayArrowIcon,
  Stop as StopIcon,
  Warning as WarningIcon,
  Close as CloseIcon,
  Block as BlockIcon,
  Drafts as DraftsIcon,
  Public as PublicIcon,
  Delete as DeleteIcon,
  Edit as EditIcon,
  CompareArrows as CompareArrowsIcon
} from '@mui/icons-material';

const ManageTenders = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const theme = useTheme();
  const [tenders, setTenders] = useState([]);
  const [filter, setFilter] = useState('all');
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [tenderToCancel, setTenderToCancel] = useState(null);
  const [showExtendModal, setShowExtendModal] = useState(false);
  const [tenderToExtend, setTenderToExtend] = useState(null);
  const [newEndDate, setNewEndDate] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTenders();
  }, []);

  const parseJsonSafe = async (res) => {
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      try {
        return await res.json();
      } catch (e) {
        return { success: false, message: 'Invalid JSON response' };
      }
    }
    const text = await res.text();
    return { success: false, message: text?.slice(0, 200) || res.statusText };
  };

  const updateTenderStatus = async (tenderId, targetStatus) => {
    const token = sessionStorage.getItem('token');
    const headers = {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` })
    };

    const explicitEndpoint = targetStatus === 'closed' ?
      `${API_BASE_URL}/api/tenders/${tenderId}/close` :
      `${API_BASE_URL}/api/tenders/${tenderId}/open`;
    let res = await fetch(explicitEndpoint, { method: 'POST', headers });
    if (res.status !== 404) return parseJsonSafe(res);

    res = await fetch(`${API_BASE_URL}/api/tenders/${tenderId}/status`, {
      method: 'PATCH', headers, body: JSON.stringify({ status: targetStatus })
    });
    if (res.status !== 404) return parseJsonSafe(res);

    res = await fetch(`${API_BASE_URL}/api/tenders/${tenderId}`, {
      method: 'PATCH', headers, body: JSON.stringify({ status: targetStatus })
    });
    return parseJsonSafe(res);
  };

  const fetchTenders = async () => {
    setLoading(true);
    try {
      const token = sessionStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/api/tenders`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      const data = await parseJsonSafe(response);
      if (data.success) {
        setTenders(data.data);
      }
    } catch (error) {
      console.error('Error fetching tenders:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenTender = async (tenderId) => {
    try {
      const result = await updateTenderStatus(tenderId, 'open');
      if (result && result.success === false) throw new Error(result.message || 'Failed to open tender');
      alert(`✅ Tender ${tenderId} has been opened for bidding`);
      fetchTenders();
    } catch (error) {
      alert(error.message || 'Failed to open tender');
    }
  };

  const handleCloseTender = async (tenderId) => {
    try {
      const result = await updateTenderStatus(tenderId, 'closed');
      if (result.success === false) throw new Error(result.message || 'Failed to close tender');
      alert(`✅ Tender ${tenderId} has been closed`);
      fetchTenders();
    } catch (error) {
      alert(error.message || 'Failed to close tender');
    }
  };

  const handleExtendTenderClick = (tenderId) => {
    const tender = tenders.find(t => t._id === tenderId);
    setTenderToExtend(tender);
    setNewEndDate(tender.closingDate ? tender.closingDate.split('T')[0] : '');
    setShowExtendModal(true);
  };

  const handleExtendTender = async () => {
    if (tenderToExtend && newEndDate) {
      try {
        const token = sessionStorage.getItem('token');
        const res = await fetch(`${API_BASE_URL}/api/tenders/${tenderToExtend._id}/extend`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token && { Authorization: `Bearer ${token}` })
          },
          body: JSON.stringify({ newClosingDate: newEndDate })
        });
        const result = await parseJsonSafe(res);
        if (!res.ok || result.success === false) throw new Error(result.message || 'Failed to extend tender');
        alert(`✅ Tender deadline extended to ${newEndDate}`);
        setShowExtendModal(false);
        setTenderToExtend(null);
        setNewEndDate('');
        fetchTenders();
      } catch (error) {
        alert(error.message || 'Failed to extend tender');
      }
    }
  };

  const handleCancelTenderClick = (tenderId) => {
    const tender = tenders.find(t => t._id === tenderId);
    setTenderToCancel(tender);
    setShowCancelModal(true);
  };

  const handleCancelTender = async () => {
    if (tenderToCancel) {
      try {
        const token = sessionStorage.getItem('token');
        const res = await fetch(`${API_BASE_URL}/api/tenders/${tenderToCancel._id}/cancel`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token && { Authorization: `Bearer ${token}` })
          },
          body: JSON.stringify({ reason: 'Cancelled by purchasing officer' })
        });
        const result = await parseJsonSafe(res);
        if (!res.ok || result.success === false) throw new Error(result.message || 'Failed to cancel tender');
        alert(`✅ Tender has been cancelled`);
        setShowCancelModal(false);
        setTenderToCancel(null);
        fetchTenders();
      } catch (error) {
        alert(error.message || 'Failed to cancel tender');
      }
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'open': return 'success';
      case 'closed': return 'error';
      case 'upcoming': return 'info';
      case 'published': return 'success';
      case 'draft': return 'secondary';
      case 'cancelled': return 'default';
      default: return 'default';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'open': return <CheckCircleIcon fontSize="small" />;
      case 'closed': return <BlockIcon fontSize="small" />;
      case 'upcoming': return <ScheduleIcon fontSize="small" />;
      case 'published': return <PublicIcon fontSize="small" />;
      case 'draft': return <DraftsIcon fontSize="small" />;
      case 'cancelled': return <CancelIcon fontSize="small" />;
      default: return <DescriptionIcon fontSize="small" />;
    }
  };

  const filteredTenders = tenders.filter(tender =>
    filter === 'all' || tender.status === filter
  );

  const stats = {
    total: tenders.length,
    published: tenders.filter(t => t.status === 'published').length,
    open: tenders.filter(t => t.status === 'open').length,
    closed: tenders.filter(t => t.status === 'closed').length
  };

  return (
    <Box sx={{
      minHeight: '100vh',
      bgcolor: '#f8fafc',
      backgroundImage: `radial-gradient(${theme.palette.divider} 1px, transparent 1px)`,
      backgroundSize: '30px 30px',
      py: 4
    }}>
      <Container maxWidth="xl">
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
          {/* Decorative Cultural Strip */}
          <Box
            sx={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              right: 0,
              height: '8px',
              background: 'linear-gradient(to right, #C41E3A, #FFD700, #1A1A1A, #C41E3A, #FFD700)',
              zIndex: 2
            }}
          />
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
          <Box sx={{ position: 'relative', zIndex: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 3 }}>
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
                <DescriptionIcon fontSize="large" />
              </Box>
              <Box>
                <Typography variant="h4" fontWeight="bold" gutterBottom>
                  Manage Tenders
                </Typography>
                <Typography variant="body1" sx={{ opacity: 0.9 }}>
                  Control your tender lifecycle with powerful tools
                </Typography>
              </Box>
            </Box>
            <Button
              variant="contained"
              onClick={fetchTenders}
              startIcon={<RefreshIcon />}
              sx={{
                bgcolor: 'rgba(255, 255, 255, 0.2)',
                backdropFilter: 'blur(10px)',
                border: '1px solid rgba(255, 255, 255, 0.3)',
                color: 'white',
                '&:hover': { bgcolor: 'rgba(255, 255, 255, 0.3)' }
              }}
            >
              Refresh
            </Button>
          </Box>
        </Paper>

        {/* Statistics Cards */}
        <Grid container spacing={3} sx={{ mb: 4 }}>
          {[
            { label: 'Total Tenders', value: stats.total, icon: <DescriptionIcon />, color: theme.palette.primary.main },
            { label: 'Open', value: stats.open, icon: <CheckCircleIcon />, color: theme.palette.warning.main },
            { label: 'Closed', value: stats.closed, icon: <BlockIcon />, color: theme.palette.error.main }
          ].map((stat, index) => (
            <Grid item xs={12} sm={6} md={3} key={index}>
              <Card
                component={motion.div}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: index * 0.1 }}
                elevation={0}
                sx={{
                  borderRadius: 4,
                  border: '1px solid',
                  borderColor: 'divider',
                  height: '100%',
                  position: 'relative',
                  overflow: 'hidden'
                }}
              >
                <Box sx={{ position: 'absolute', right: -20, top: -20, opacity: 0.1, transform: 'rotate(15deg)' }}>
                  {React.cloneElement(stat.icon, { sx: { fontSize: 100, color: stat.color } })}
                </Box>
                <CardContent sx={{ position: 'relative', zIndex: 1 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
                    <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: `${stat.color}22`, color: stat.color }}>
                      {stat.icon}
                    </Box>
                    <Typography variant="subtitle2" color="text.secondary" fontWeight="bold">
                      {stat.label}
                    </Typography>
                  </Box>
                  <Typography variant="h3" fontWeight="800" color={stat.color}>
                    {stat.value}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>

        {/* Filters */}
        <Paper elevation={0} sx={{ p: 2, mb: 4, borderRadius: 4, border: '1px solid', borderColor: 'divider' }}>
          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
            <FilterListIcon color="action" sx={{ mr: 1 }} />
            {['all', 'open', 'closed', 'cancelled'].map((status) => (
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
        <Box>
          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
              <CircularProgress />
            </Box>
          ) : filteredTenders.length === 0 ? (
            <Paper elevation={0} sx={{ p: 8, textAlign: 'center', borderRadius: 4, border: '1px dashed', borderColor: 'divider' }}>
              <Typography variant="h1" sx={{ mb: 2 }}>📭</Typography>
              <Typography variant="h5" fontWeight="bold" gutterBottom>No Tenders Found</Typography>
              <Typography color="text.secondary">Get started by creating your first tender</Typography>
            </Paper>
          ) : (
            <Stack spacing={2}>
              <AnimatePresence>
                {filteredTenders.map((tender, index) => (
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
                      transition: 'all 0.2s',
                      '&:hover': {
                        boxShadow: theme.shadows[4],
                        borderColor: 'primary.main'
                      }
                    }}
                  >
                    <CardContent>
                      <Grid container spacing={2} alignItems="center">
                        <Grid item xs={12} md={8}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
                            <Typography variant="h6" fontWeight="bold">
                              {tender.title}
                            </Typography>
                            <Chip
                              icon={getStatusIcon(tender.status)}
                              label={tender.status}
                              color={getStatusColor(tender.status)}
                              size="small"
                              sx={{ textTransform: 'uppercase', fontWeight: 'bold' }}
                            />
                          </Box>
                          <Typography variant="body2" color="text.secondary" sx={{ mb: 2, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                            {tender.description}
                          </Typography>
                          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={3} color="text.secondary">
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                              <EventIcon fontSize="small" />
                              <Typography variant="caption">Opened: {tender.openingDate ? new Date(tender.openingDate).toLocaleDateString() : 'N/A'}</Typography>
                            </Box>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                              <ScheduleIcon fontSize="small" />
                              <Typography variant="caption">Closes: {tender.closingDate ? new Date(tender.closingDate).toLocaleDateString() : 'N/A'}</Typography>
                            </Box>

                          </Stack>
                        </Grid>
                        <Grid item xs={12} md={4} sx={{ display: 'flex', justifyContent: { xs: 'flex-start', md: 'flex-end' }, gap: 1 }}>
                          {(tender.status === 'upcoming' || tender.status === 'draft') && (
                            <Button
                              variant="contained"
                              color="success"
                              startIcon={<PlayArrowIcon />}
                              onClick={() => handleOpenTender(tender._id)}
                              size="small"
                            >
                              Open
                            </Button>
                          )}
                          {tender.status === 'open' && (
                            <>
                              <Button
                                variant="contained"
                                color="error"
                                startIcon={<StopIcon />}
                                onClick={() => handleCloseTender(tender._id)}
                                size="small"
                              >
                                Close
                              </Button>
                              <Button
                                variant="outlined"
                                color="warning"
                                startIcon={<ScheduleIcon />}
                                onClick={() => handleExtendTenderClick(tender._id)}
                                size="small"
                              >
                                Extend
                              </Button>
                            </>
                          )}
                          {tender.status === 'closed' && (
                            <Button
                              variant="contained"
                              color="secondary"
                              startIcon={<CompareArrowsIcon />}
                              onClick={() => navigate('/dashboard/bid-comparison')}
                              size="small"
                              sx={{ fontWeight: 'bold' }}
                            >
                              Compare Bids
                            </Button>
                          )}
                          {tender.status !== 'closed' && tender.status !== 'cancelled' && (
                            <Button
                              variant="outlined"
                              color="error"
                              startIcon={<DeleteIcon />}
                              onClick={() => handleCancelTenderClick(tender._id)}
                              size="small"
                            >
                              Cancel
                            </Button>
                          )}
                          <Button
                            variant="outlined"
                            color="primary"
                            startIcon={<EditIcon />}
                            onClick={() => navigate(`/dashboard/edit-tender/${tender._id}`)}
                            size="small"
                          >
                            Edit
                          </Button>
                        </Grid>
                      </Grid>
                    </CardContent>
                  </Card>
                ))}
              </AnimatePresence>
            </Stack>
          )}
        </Box>

        {/* Cancel Dialog */}
        <Dialog open={showCancelModal} onClose={() => setShowCancelModal(false)}>
          <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <WarningIcon color="warning" /> Confirm Cancellation
          </DialogTitle>
          <DialogContent>
            <DialogContentText>
              Are you sure you want to cancel <strong>"{tenderToCancel?.title}"</strong>? This action cannot be undone.
            </DialogContentText>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setShowCancelModal(false)}>Back</Button>
            <Button onClick={handleCancelTender} color="error" variant="contained" autoFocus>
              Confirm Cancellation
            </Button>
          </DialogActions>
        </Dialog>

        {/* Extend Dialog */}
        <Dialog open={showExtendModal} onClose={() => setShowExtendModal(false)}>
          <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <ScheduleIcon color="primary" /> Extend Tender Deadline
          </DialogTitle>
          <DialogContent>
            <DialogContentText sx={{ mb: 2 }}>
              Extend deadline for: <strong>"{tenderToExtend?.title}"</strong>
            </DialogContentText>
            <TextField
              autoFocus
              margin="dense"
              label="New Closing Date"
              type="date"
              fullWidth
              variant="outlined"
              value={newEndDate}
              onChange={(e) => setNewEndDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setShowExtendModal(false)}>Cancel</Button>
            <Button onClick={handleExtendTender} color="primary" variant="contained" disabled={!newEndDate}>
              Extend Deadline
            </Button>
          </DialogActions>
        </Dialog>
      </Container>
    </Box>
  );
};

export default ManageTenders;


