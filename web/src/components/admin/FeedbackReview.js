import React, { useState, useEffect } from 'react';
import {
    Box,
    Container,
    Paper,
    Typography,
    Grid,
    Card,
    CardContent,
    Rating,
    Chip,
    Avatar,
    CircularProgress,
    Divider,
    useTheme
} from '@mui/material';
import {
    Feedback as FeedbackIcon,
    Person as PersonIcon,
    AccessTime as AccessTimeIcon,
    Star as StarIcon
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import { API_BASE_URL } from '../../config/api';

const FeedbackReview = () => {
    const theme = useTheme();
    const [feedbacks, setFeedbacks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState({
        averageRating: 0,
        totalFeedback: 0,
        ratingDistribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }
    });

    useEffect(() => {
        fetchFeedback();
    }, []);

    const fetchFeedback = async () => {
        try {
            const token = sessionStorage.getItem('token');
            const response = await fetch(`${API_BASE_URL}/api/feedback`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            const data = await response.json();

            if (data.success) {
                setFeedbacks(data.data);
                calculateStats(data.data);
            }
        } catch (error) {
            console.error('Error fetching feedback:', error);
        } finally {
            setLoading(false);
        }
    };

    const calculateStats = (data) => {
        if (!data.length) return;

        const total = data.length;
        const sum = data.reduce((acc, curr) => acc + curr.rating, 0);
        const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };

        data.forEach(f => {
            if (distribution[f.rating] !== undefined) {
                distribution[f.rating]++;
            }
        });

        setStats({
            averageRating: (sum / total).toFixed(1),
            totalFeedback: total,
            ratingDistribution: distribution
        });
    };

    if (loading) {
        return (
            <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
                <CircularProgress />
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
                    background: `linear-gradient(135deg, ${theme.palette.secondary.main} 0%, ${theme.palette.secondary.dark} 100%)`,
                    color: 'white',
                    position: 'relative',
                    overflow: 'hidden',
                    boxShadow: '0 10px 40px rgba(0,0,0,0.1)'
                }}
            >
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
                        <FeedbackIcon fontSize="large" />
                    </Box>
                    <Box>
                        <Typography variant="h4" fontWeight="bold" gutterBottom>
                            User Feedback Review
                        </Typography>
                        <Typography variant="body1" sx={{ opacity: 0.9 }}>
                            Monitor user satisfaction and review feedback from bidders
                        </Typography>
                    </Box>
                </Box>
            </Paper>

            <Grid container spacing={3}>
                {/* Stats Section */}
                <Grid item xs={12} md={4}>
                    <Paper elevation={0} sx={{ p: 3, borderRadius: 4, border: '1px solid', borderColor: 'divider', height: '100%' }}>
                        <Typography variant="h6" fontWeight="bold" gutterBottom>
                            Overview
                        </Typography>

                        <Box sx={{ textAlign: 'center', my: 4 }}>
                            <Typography variant="h2" fontWeight="800" color="primary">
                                {stats.averageRating}
                            </Typography>
                            <Rating value={parseFloat(stats.averageRating)} precision={0.5} readOnly size="large" sx={{ my: 1 }} />
                            <Typography color="text.secondary">
                                Based on {stats.totalFeedback} reviews
                            </Typography>
                        </Box>

                        <Divider sx={{ my: 3 }} />

                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                            {[5, 4, 3, 2, 1].map(star => (
                                <Box key={star} sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                                    <Box sx={{ display: 'flex', alignItems: 'center', minWidth: 40 }}>
                                        <Typography variant="body2" fontWeight="bold">{star}</Typography>
                                        <StarIcon fontSize="small" sx={{ color: '#faaf00', ml: 0.5 }} />
                                    </Box>
                                    <Box sx={{ flex: 1, height: 8, bgcolor: 'grey.100', borderRadius: 4, overflow: 'hidden' }}>
                                        <Box
                                            sx={{
                                                width: `${stats.totalFeedback ? (stats.ratingDistribution[star] / stats.totalFeedback) * 100 : 0}%`,
                                                height: '100%',
                                                bgcolor: star >= 4 ? 'success.main' : star === 3 ? 'warning.main' : 'error.main'
                                            }}
                                        />
                                    </Box>
                                    <Typography variant="body2" color="text.secondary" sx={{ minWidth: 30, textAlign: 'right' }}>
                                        {stats.ratingDistribution[star]}
                                    </Typography>
                                </Box>
                            ))}
                        </Box>
                    </Paper>
                </Grid>

                {/* Feedback List */}
                <Grid item xs={12} md={8}>
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                        {feedbacks.length === 0 ? (
                            <Paper sx={{ p: 4, textAlign: 'center', borderRadius: 4 }}>
                                <Typography color="text.secondary">No feedback received yet.</Typography>
                            </Paper>
                        ) : (
                            feedbacks.map((feedback, index) => (
                                <Card
                                    key={feedback._id}
                                    component={motion.div}
                                    initial={{ opacity: 0, x: 20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: index * 0.05 }}
                                    elevation={0}
                                    sx={{
                                        borderRadius: 3,
                                        border: '1px solid',
                                        borderColor: 'divider',
                                        transition: 'all 0.2s',
                                        '&:hover': {
                                            boxShadow: theme.shadows[2],
                                            borderColor: 'primary.main'
                                        }
                                    }}
                                >
                                    <CardContent>
                                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                                                <Avatar sx={{ bgcolor: theme.palette.primary.main }}>
                                                    {feedback.user?.profile?.fullName?.charAt(0) || <PersonIcon />}
                                                </Avatar>
                                                <Box>
                                                    <Typography variant="subtitle1" fontWeight="bold">
                                                        {feedback.user?.profile?.fullName || feedback.user?.username || 'Anonymous User'}
                                                    </Typography>
                                                    <Typography variant="caption" color="text.secondary">
                                                        {feedback.user?.email}
                                                    </Typography>
                                                </Box>
                                            </Box>
                                            <Chip
                                                icon={<AccessTimeIcon fontSize="small" />}
                                                label={new Date(feedback.createdAt).toLocaleDateString()}
                                                size="small"
                                                variant="outlined"
                                            />
                                        </Box>

                                        <Rating value={feedback.rating} readOnly size="small" sx={{ mb: 1 }} />

                                        <Typography variant="body1" color="text.primary" sx={{ bgcolor: 'grey.50', p: 2, borderRadius: 2 }}>
                                            {feedback.comment || "No comment provided."}
                                        </Typography>
                                    </CardContent>
                                </Card>
                            ))
                        )}
                    </Box>
                </Grid>
            </Grid>
        </Container>
    );
};

export default FeedbackReview;

