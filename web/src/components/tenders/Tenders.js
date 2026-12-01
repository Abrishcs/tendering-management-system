import { API_BASE_URL } from '../../config/api';
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Box,
  Container,
  Grid,
  Card,
  CardContent,
  Typography,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Button,
  Chip,
  IconButton,
  InputAdornment,
  Paper,
  useTheme,
  Avatar,
  Stack,
  Tooltip,
  CircularProgress
} from '@mui/material';
import {
  Search as SearchIcon,
  FilterList as FilterListIcon,
  GridView as GridViewIcon,
  ViewList as ViewListIcon,
  Description as DescriptionIcon,
  CalendarToday as CalendarTodayIcon,
  AttachMoney as AttachMoneyIcon,
  Category as CategoryIcon,
  Download as DownloadIcon,
  ArrowForward as ArrowForwardIcon,
  Warning as WarningIcon,
  CheckCircle as CheckCircleIcon,
  Schedule as ScheduleIcon,
  Block as BlockIcon
} from '@mui/icons-material';

const Tenders = () => {
  const { user } = useAuth();
  const theme = useTheme();
  const [tenders, setTenders] = useState([]);
  const [filteredTenders, setFilteredTenders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [viewMode, setViewMode] = useState('grid');
  const [sortBy, setSortBy] = useState('latest');

  useEffect(() => {
    // Use full URL to bypass proxy issues
    fetch(`${API_BASE_URL}/api/tenders`)
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setTenders(data.data);
          setFilteredTenders(data.data);
        } else {
          setTenders([]);
          setFilteredTenders([]);
        }
        setLoading(false);
      })
      .catch(() => {
        setTenders([]);
        setFilteredTenders([]);
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    let filtered = tenders;

    // Apply search filter
    if (searchTerm) {
      filtered = filtered.filter(tender =>
        tender.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        tender.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        tender.referenceNumber?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Apply status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(tender => tender.status === statusFilter);
    }

    // Apply category filter
    if (categoryFilter !== 'all') {
      filtered = filtered.filter(tender => tender.category === categoryFilter);
    }

    // Apply sorting
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'latest':
          return new Date(b.createdAt || b.publishedAt) - new Date(a.createdAt || a.publishedAt);
        case 'budget':
          return (b.budget || 0) - (a.budget || 0);
        case 'closing':
          return new Date(a.closingDate) - new Date(b.closingDate);
        default:
          return 0;
      }
    });

    setFilteredTenders(filtered);
  }, [searchTerm, statusFilter, categoryFilter, sortBy, tenders]);

  const getStatusColor = (status) => {
    switch (status) {
      case 'open': return 'success';
      case 'closed': return 'default';
      case 'under_evaluation': return 'warning';
      case 'draft': return 'info';
      default: return 'default';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'open': return <CheckCircleIcon fontSize="small" />;
      case 'closed': return <BlockIcon fontSize="small" />;
      case 'under_evaluation': return <ScheduleIcon fontSize="small" />;
      case 'draft': return <DescriptionIcon fontSize="small" />;
      default: return <DescriptionIcon fontSize="small" />;
    }
  };

  const getDaysRemaining = (closingDate) => {
    const today = new Date();
    const closing = new Date(closingDate);
    const diffTime = closing - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const downloadDocument = (doc) => {
    const url = (typeof doc === 'string') ? null : (doc.url || doc.fileUrl || doc.path || doc.secure_url || null);
    if (url) {
      const a = document.createElement('a');
      a.href = url;
      try { a.download = doc.name || '' } catch (e) { }
      a.target = '_blank';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } else if (typeof doc === 'string') {
      alert(`No URL for document: ${doc}`);
    } else {
      alert('Document URL not available');
    }
  };

  const getCategories = () => {
    const categories = [...new Set(tenders.map(tender => tender.category).filter(Boolean))];
    return categories;
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.08
      }
    }
  };

  const cardVariants = {
    hidden: { opacity: 0, y: 30, scale: 0.95 },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: {
        duration: 0.5,
        ease: "easeOut"
      }
    },
    hover: {
      y: -10,
      transition: {
        duration: 0.3
      }
    }
  };

  const stats = {
    total: tenders.length,
    open: tenders.filter(t => t.status === 'open').length,
    evaluating: tenders.filter(t => t.status === 'under_evaluation').length,
    closed: tenders.filter(t => t.status === 'closed').length
  };

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      {/* Enhanced Header */}
      <Paper
        component={motion.div}
        initial={{ y: -50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        elevation={0}
        sx={{
          p: 5,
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
            width: 500,
            height: 500,
            background: 'radial-gradient(circle, rgba(255,255,255,0.1) 0%, transparent 70%)',
            borderRadius: '50%'
          }}
        />
        <Box sx={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', gap: 3 }}>
          <Avatar
            variant="rounded"
            sx={{
              width: 80,
              height: 80,
              bgcolor: 'rgba(255, 255, 255, 0.2)',
              backdropFilter: 'blur(10px)',
              border: '1px solid rgba(255, 255, 255, 0.3)',
              fontSize: '2.5rem'
            }}
          >
            📋
          </Avatar>
          <Box>
            <Typography variant="h3" fontWeight="800" letterSpacing="-0.5px" gutterBottom>
              Available Tenders
            </Typography>
            <Typography variant="h6" fontWeight="300" sx={{ opacity: 0.9 }}>
              Browse and apply for available tenders at Wolaita Sodo University
            </Typography>
          </Box>
        </Box>
      </Paper>

      {/* Statistics Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }} component={motion.div} variants={containerVariants} initial="hidden" animate="visible">
        {[
          { label: 'Total Tenders', value: stats.total, icon: '📋', color1: theme.palette.primary.light, color2: theme.palette.primary.main },
          { label: 'Open Tenders', value: stats.open, icon: '🟢', color1: theme.palette.success.light, color2: theme.palette.success.main },
          { label: 'Under Evaluation', value: stats.evaluating, icon: '⏳', color1: theme.palette.warning.light, color2: theme.palette.warning.main },
          { label: 'Closed Tenders', value: stats.closed, icon: '⚫', color1: theme.palette.grey[500], color2: theme.palette.grey[700] }
        ].map((stat, index) => (
          <Grid item xs={12} sm={6} md={3} key={index}>
            <Card
              component={motion.div}
              variants={cardVariants}
              whileHover="hover"
              elevation={0}
              sx={{
                background: `linear-gradient(135deg, ${stat.color1} 0%, ${stat.color2} 100%)`,
                color: 'white',
                borderRadius: 4,
                position: 'relative',
                overflow: 'hidden',
                height: '100%'
              }}
            >
              <Box sx={{ position: 'absolute', top: -20, right: -20, width: 100, height: 100, bgcolor: 'rgba(255,255,255,0.1)', borderRadius: '50%' }} />
              <CardContent sx={{ position: 'relative', zIndex: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Box>
                  <Typography variant="h3" fontWeight="800" gutterBottom>{stat.value}</Typography>
                  <Typography variant="subtitle1" fontWeight="500" sx={{ opacity: 0.9 }}>{stat.label}</Typography>
                </Box>
                <Typography variant="h2" sx={{ opacity: 0.3 }}>{stat.icon}</Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Advanced Filters */}
      <Paper
        component={motion.div}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        elevation={0}
        sx={{ p: 3, mb: 4, borderRadius: 4, border: '1px solid', borderColor: 'divider' }}
      >
        <Grid container spacing={3} alignItems="center">
          <Grid item xs={12} md={4}>
            <TextField
              fullWidth
              placeholder="Search by title, description, or reference..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon color="action" />
                  </InputAdornment>
                ),
              }}
              sx={{ bgcolor: 'background.paper' }}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={2}>
            <FormControl fullWidth>
              <InputLabel>Status</InputLabel>
              <Select
                value={statusFilter}
                label="Status"
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <MenuItem value="all">All Status</MenuItem>
                <MenuItem value="open">Open</MenuItem>
                <MenuItem value="closed">Closed</MenuItem>
                <MenuItem value="under_evaluation">Under Evaluation</MenuItem>
                <MenuItem value="draft">Draft</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} sm={6} md={2}>
            <FormControl fullWidth>
              <InputLabel>Category</InputLabel>
              <Select
                value={categoryFilter}
                label="Category"
                onChange={(e) => setCategoryFilter(e.target.value)}
              >
                <MenuItem value="all">All Categories</MenuItem>
                {getCategories().map(category => (
                  <MenuItem key={category} value={category}>{category}</MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} sm={6} md={2}>
            <FormControl fullWidth>
              <InputLabel>Sort By</InputLabel>
              <Select
                value={sortBy}
                label="Sort By"
                onChange={(e) => setSortBy(e.target.value)}
              >
                <MenuItem value="latest">Latest First</MenuItem>
                <MenuItem value="budget">Highest Budget</MenuItem>
                <MenuItem value="closing">Closing Soon</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} sm={6} md={2} sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1 }}>
            <Tooltip title="Grid View">
              <IconButton
                onClick={() => setViewMode('grid')}
                color={viewMode === 'grid' ? 'primary' : 'default'}
                sx={{ bgcolor: viewMode === 'grid' ? 'primary.lighter' : 'transparent' }}
              >
                <GridViewIcon />
              </IconButton>
            </Tooltip>
            <Tooltip title="List View">
              <IconButton
                onClick={() => setViewMode('list')}
                color={viewMode === 'list' ? 'primary' : 'default'}
                sx={{ bgcolor: viewMode === 'list' ? 'primary.lighter' : 'transparent' }}
              >
                <ViewListIcon />
              </IconButton>
            </Tooltip>
          </Grid>
        </Grid>
      </Paper>

      {/* Tenders List/Grid */}
      <Paper
        elevation={0}
        sx={{ p: 4, borderRadius: 4, border: '1px solid', borderColor: 'divider', minHeight: 400 }}
      >
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
          <Typography variant="h5" fontWeight="800">
            📋 Tender List
          </Typography>
          <Typography variant="body2" color="text.secondary" fontWeight="500">
            Showing {filteredTenders.length} of {tenders.length}
          </Typography>
        </Box>

        {loading ? (
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', py: 10 }}>
            <CircularProgress size={60} thickness={4} sx={{ mb: 2 }} />
            <Typography variant="h6" color="text.secondary">Loading tenders...</Typography>
          </Box>
        ) : filteredTenders.length === 0 ? (
          <Box
            component={motion.div}
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            sx={{ textAlign: 'center', py: 10 }}
          >
            <Typography variant="h1" sx={{ mb: 2 }}>🔍</Typography>
            <Typography variant="h5" fontWeight="bold" gutterBottom>No Tenders Found</Typography>
            <Typography color="text.secondary">Try adjusting your search criteria or filters.</Typography>
          </Box>
        ) : (
          <Box
            component={motion.div}
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            sx={{
              display: 'grid',
              gridTemplateColumns: viewMode === 'grid' ? 'repeat(auto-fill, minmax(350px, 1fr))' : '1fr',
              gap: 3
            }}
          >
            <AnimatePresence>
              {filteredTenders.map(tender => {
                const daysRemaining = getDaysRemaining(tender.closingDate);
                const isUrgent = daysRemaining > 0 && daysRemaining <= 7;

                return (
                  <Card
                    key={tender._id}
                    component={motion.div}
                    variants={cardVariants}
                    whileHover="hover"
                    layout
                    elevation={0}
                    sx={{
                      borderRadius: 4,
                      border: '1px solid',
                      borderColor: isUrgent && tender.status === 'open' ? 'warning.main' : 'divider',
                      position: 'relative',
                      overflow: 'visible',
                      transition: 'all 0.3s ease',
                      '&:hover': {
                        boxShadow: theme.shadows[4],
                        borderColor: 'primary.main'
                      }
                    }}
                  >
                    {isUrgent && tender.status === 'open' && (
                      <Chip
                        label="URGENT"
                        color="warning"
                        size="small"
                        sx={{
                          position: 'absolute',
                          top: -10,
                          right: 20,
                          fontWeight: 'bold',
                          boxShadow: 2
                        }}
                      />
                    )}

                    <CardContent sx={{ p: 3 }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                        <Chip
                          icon={getStatusIcon(tender.status)}
                          label={tender.status.replace('_', ' ')}
                          color={getStatusColor(tender.status)}
                          size="small"
                          sx={{ fontWeight: 'bold', textTransform: 'uppercase' }}
                        />
                      </Box>

                      <Typography variant="h6" fontWeight="bold" gutterBottom sx={{ minHeight: 64, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                        {tender.title}
                      </Typography>

                      <Typography variant="body2" color="text.secondary" sx={{ mb: 3, minHeight: 40, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                        {tender.description}
                      </Typography>

                      <Stack spacing={2} sx={{ mb: 3, p: 2, bgcolor: 'background.default', borderRadius: 2 }}>
                        {tender.referenceNumber && (
                          <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                            <Typography variant="caption" color="text.secondary" fontWeight="bold">REFERENCE</Typography>
                            <Typography variant="caption" fontWeight="600">{tender.referenceNumber}</Typography>
                          </Box>
                        )}
                        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                          <Typography variant="caption" color="text.secondary" fontWeight="bold">BUDGET</Typography>
                          <Typography variant="body2" fontWeight="700" color="success.main">
                            ETB {tender.budget?.toLocaleString() || 'N/A'}
                          </Typography>
                        </Box>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                          <Typography variant="caption" color="text.secondary" fontWeight="bold">CLOSING</Typography>
                          <Typography variant="body2" fontWeight="700" color={isUrgent ? 'warning.main' : 'text.primary'}>
                            {new Date(tender.closingDate).toLocaleDateString()}
                          </Typography>
                        </Box>
                      </Stack>


                      {/* Documents section removed - bidders must use Document Download page with payment */}

                      <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1, mt: 2 }}>
                        {user && user.role === 'bidder' && tender.status === 'open' ? (
                          <Button
                            component={Link}
                            to={`/dashboard/place-bid/${tender._id}`}
                            variant="contained"
                            color="success"
                            endIcon={<ArrowForwardIcon />}
                            fullWidth
                            sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600 }}
                          >
                            Place Bid
                          </Button>
                        ) : (
                          <Button
                            component={Link}
                            to={`/dashboard/tenders/${tender._id}`}
                            variant="outlined"
                            endIcon={<ArrowForwardIcon />}
                            fullWidth
                            disabled={true} // Disable for now as detail page might not be ready or relevant for this flow
                            sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600 }}
                          >
                            View Details
                          </Button>
                        )}
                      </Box>
                    </CardContent>
                  </Card>
                );
              })}
            </AnimatePresence>
          </Box>
        )}
      </Paper>
    </Container>
  );
};

export default Tenders;

