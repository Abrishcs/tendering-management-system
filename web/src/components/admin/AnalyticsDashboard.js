import React, { useState, useEffect } from 'react';
import {
    Box,
    Container,
    Typography,
    Grid,
    Paper,
    CircularProgress,
    useTheme,
    alpha,
    Card,
    CardContent,
    Button
} from '@mui/material';
import {
    TrendingUp as TrendingUpIcon,
    PieChart as PieChartIcon,
    BarChart as BarChartIcon,
    AccountBalance as AccountBalanceIcon,
    Groups as GroupsIcon,
    AssignmentTurnedIn as AssignmentTurnedInIcon
} from '@mui/icons-material';
import {
    PieChart, Pie, Cell,
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
    LineChart, Line
} from 'recharts';
import { motion } from 'framer-motion';
import axios from 'axios';
import { API_BASE_URL } from '../../config/api';

const AnalyticsDashboard = () => {
    const theme = useTheme();
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        fetchAnalytics();
    }, []);

    const fetchAnalytics = async () => {
        try {
            setLoading(true);
            setError(null);
            const token = sessionStorage.getItem('token');
            const response = await axios.get(`${API_BASE_URL}/api/analytics/dashboard`, {
                withCredentials: true,
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            if (response.data.success) {
                setData(response.data.data);
            } else {
                setError(response.data.message || 'Failed to load analytics data');
            }
        } catch (error) {
            console.error('Error fetching analytics:', error);
            setError('Connection error. Please ensure the backend server is running.');
        } finally {
            setLoading(false);
        }
    };

    const COLORS = [theme.palette.primary.main, theme.palette.success.main, theme.palette.warning.main, theme.palette.error.main, theme.palette.info.main];

    if (loading) {
        return (
            <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '80vh' }}>
                <CircularProgress />
            </Box>
        );
    }

    if (error || !data) {
        return (
            <Box sx={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', height: '80vh', gap: 2 }}>
                <Typography variant="h6" color="error">{error || 'No data available'}</Typography>
                <Button variant="contained" onClick={fetchAnalytics}>Retry</Button>
            </Box>
        );
    }

    return (
        <Container maxWidth="xl" sx={{ py: 4 }}>
            <Box sx={{ mb: 5 }}>
                <Typography variant="h4" fontWeight="900" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <TrendingUpIcon sx={{ fontSize: 40, color: theme.palette.primary.main }} />
                    Advanced Analytics Dashboard
                </Typography>
                <Typography variant="body1" color="text.secondary">
                    Comprehensive insights into university tendering performance, budget utilization, and bidder success rates.
                </Typography>
            </Box>

            {/* Summary Cards */}
            <Grid container spacing={3} sx={{ mb: 5 }}>
                <Grid item xs={12} sm={6} md={4}>
                    <Card sx={{ borderRadius: 5, bgcolor: alpha(theme.palette.primary.main, 0.05), border: '1px solid', borderColor: alpha(theme.palette.primary.main, 0.1) }}>
                        <CardContent>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
                                <AccountBalanceIcon color="primary" sx={{ fontSize: 40 }} />
                                <Typography variant="h4" fontWeight="800">ETB {((data?.summary?.totalBudget || 0) / 1000000).toFixed(1)}M</Typography>
                            </Box>
                            <Typography variant="subtitle2" color="text.secondary" fontWeight="bold">TOTAL ALLOCATED BUDGET</Typography>
                        </CardContent>
                    </Card>
                </Grid>
                <Grid item xs={12} sm={6} md={4}>
                    <Card sx={{ borderRadius: 5, bgcolor: alpha(theme.palette.success.main, 0.05), border: '1px solid', borderColor: alpha(theme.palette.success.main, 0.1) }}>
                        <CardContent>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
                                <AssignmentTurnedInIcon color="success" sx={{ fontSize: 40 }} />
                                <Typography variant="h4" fontWeight="800">ETB {((data?.summary?.totalSpent || 0) / 1000000).toFixed(1)}M</Typography>
                            </Box>
                            <Typography variant="subtitle2" color="text.secondary" fontWeight="bold">TOTAL SPENT BUDGET</Typography>
                        </CardContent>
                    </Card>
                </Grid>
                <Grid item xs={12} sm={6} md={4}>
                    <Card sx={{ borderRadius: 5, bgcolor: alpha(theme.palette.warning.main, 0.05), border: '1px solid', borderColor: alpha(theme.palette.warning.main, 0.1) }}>
                        <CardContent>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
                                <GroupsIcon color="warning" sx={{ fontSize: 40 }} />
                                <Typography variant="h4" fontWeight="800">{(data?.categories || []).reduce((a, b) => a + (b.value || 0), 0)}</Typography>
                            </Box>
                            <Typography variant="subtitle2" color="text.secondary" fontWeight="bold">TOTAL ACTIVE TENDERS</Typography>
                        </CardContent>
                    </Card>
                </Grid>
            </Grid>

            <Grid container spacing={4}>
                {/* Budget Utilization Pie Chart */}
                <Grid item xs={12} md={6}>
                    <Paper sx={{ p: 4, borderRadius: 5, height: 450, border: '1px solid', borderColor: 'divider' }}>
                        <Typography variant="h6" fontWeight="800" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <PieChartIcon color="primary" /> Budget Utilization
                        </Typography>
                        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>Spent vs. Remaining Budget Allocation</Typography>
                        <ResponsiveContainer width="100%" height="80%">
                            <PieChart>
                                <Pie
                                    data={data?.budget || []}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={80}
                                    outerRadius={120}
                                    paddingAngle={5}
                                    dataKey="value"
                                >
                                    {(data?.budget || []).map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={index === 0 ? theme.palette.error.main : theme.palette.success.main} />
                                    ))}
                                </Pie>
                                <Tooltip />
                                <Legend verticalAlign="bottom" height={36} />
                            </PieChart>
                        </ResponsiveContainer>
                    </Paper>
                </Grid>

                {/* Bids per Category Bar Chart */}
                <Grid item xs={12} md={6}>
                    <Paper sx={{ p: 4, borderRadius: 5, height: 450, border: '1px solid', borderColor: 'divider' }}>
                        <Typography variant="h6" fontWeight="800" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <BarChartIcon color="primary" /> Tenders per Category
                        </Typography>
                        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>Distribution of tenders across different departments</Typography>
                        <ResponsiveContainer width="100%" height="80%">
                            <BarChart data={data?.categories || []}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                <XAxis dataKey="name" />
                                <YAxis />
                                <Tooltip />
                                <Bar dataKey="value" fill={theme.palette.primary.main} radius={[4, 4, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </Paper>
                </Grid>

                {/* Bidder Success Rate */}
                <Grid item xs={12}>
                    <Paper sx={{ p: 4, borderRadius: 5, border: '1px solid', borderColor: 'divider' }}>
                        <Typography variant="h6" fontWeight="800" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <TrendingUpIcon color="primary" /> Top Bidder Success Rates
                        </Typography>
                        <Typography variant="body2" color="text.secondary" sx={{ mb: 4 }}>Percentage of awarded bids relative to total submissions per bidder</Typography>
                        <Grid container spacing={3}>
                            {(data?.bidderSuccess || []).map((bidder, index) => (
                                <Grid item xs={12} sm={6} md={2.4} key={index}>
                                    <Box sx={{ textAlign: 'center', p: 3, borderRadius: 4, bgcolor: alpha(COLORS[index % COLORS.length], 0.05), border: '1px solid', borderColor: alpha(COLORS[index % COLORS.length], 0.1) }}>
                                        <Typography variant="h4" fontWeight="900" sx={{ color: COLORS[index % COLORS.length] }}>
                                            {(bidder?.rate || 0).toFixed(0)}%
                                        </Typography>
                                        <Typography variant="body2" fontWeight="bold" sx={{ mt: 1, mb: 0.5 }}>{bidder?.name || 'Unknown'}</Typography>
                                        <Typography variant="caption" color="text.secondary">{bidder?.won || 0} won / {bidder?.total || 0} total</Typography>
                                    </Box>
                                </Grid>
                            ))}
                        </Grid>
                    </Paper>
                </Grid>
            </Grid>
        </Container>
    );
};

export default AnalyticsDashboard;

