import React, { useState, useEffect } from 'react';
import {
    Box,
    Container,
    Typography,
    Paper,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Chip,
    IconButton,
    Tooltip,
    CircularProgress,
    TextField,
    InputAdornment,
    useTheme,
    alpha
} from '@mui/material';
import {
    History as HistoryIcon,
    Search as SearchIcon,
    FilterList as FilterListIcon,
    Info as InfoIcon,
    Person as PersonIcon,
    Gavel as GavelIcon,
    Payment as PaymentIcon,
    Description as DescriptionIcon
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import axios from 'axios';
import { format } from 'date-fns';
import { API_BASE_URL } from '../../config/api';

const AuditTrail = () => {
    const theme = useTheme();
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        fetchLogs();
    }, []);

    const fetchLogs = async () => {
        try {
            const token = sessionStorage.getItem('token');
            const response = await axios.get(`${API_BASE_URL}/api/audit-logs`, {
                withCredentials: true,
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            if (response.data.success) {
                setLogs(response.data.data);
            }
        } catch (error) {
            console.error('Error fetching audit logs:', error);
        } finally {
            setLoading(false);
        }
    };

    const getActionColor = (action) => {
        if (action.includes('create')) return theme.palette.success.main;
        if (action.includes('approve') || action.includes('accept')) return theme.palette.info.main;
        if (action.includes('reject') || action.includes('cancel')) return theme.palette.error.main;
        if (action.includes('update')) return theme.palette.warning.main;
        return theme.palette.primary.main;
    };

    const getEntityIcon = (type) => {
        switch (type) {
            case 'Tender': return <GavelIcon />;
            case 'Bid': return <DescriptionIcon />;
            case 'Payment': return <PaymentIcon />;
            case 'User': return <PersonIcon />;
            default: return <HistoryIcon />;
        }
    };

    const filteredLogs = logs.filter(log =>
        log.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (log.actorId?.username || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        log.entityType.toLowerCase().includes(searchTerm.toLowerCase())
    );

    if (loading) {
        return (
            <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '80vh' }}>
                <CircularProgress />
            </Box>
        );
    }

    return (
        <Container maxWidth="xl" sx={{ py: 4 }}>
            <Box sx={{ mb: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Box>
                    <Typography variant="h4" fontWeight="800" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                        <HistoryIcon sx={{ fontSize: 40, color: theme.palette.primary.main }} />
                        System Audit Trail
                    </Typography>
                    <Typography variant="body1" color="text.secondary">
                        Transparent history of all critical system actions and administrative decisions.
                    </Typography>
                </Box>
            </Box>

            <Paper sx={{ p: 3, borderRadius: 4, mb: 4, border: '1px solid', borderColor: 'divider' }}>
                <TextField
                    fullWidth
                    variant="outlined"
                    placeholder="Search by action, actor, or entity type..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    InputProps={{
                        startAdornment: (
                            <InputAdornment position="start">
                                <SearchIcon color="action" />
                            </InputAdornment>
                        ),
                        sx: { borderRadius: 3 }
                    }}
                />
            </Paper>

            <TableContainer component={Paper} sx={{ borderRadius: 4, border: '1px solid', borderColor: 'divider', overflow: 'hidden' }}>
                <Table sx={{ minWidth: 650 }}>
                    <TableHead sx={{ bgcolor: alpha(theme.palette.primary.main, 0.05) }}>
                        <TableRow>
                            <TableCell fontWeight="bold">Timestamp</TableCell>
                            <TableCell fontWeight="bold">Actor</TableCell>
                            <TableCell fontWeight="bold">Action</TableCell>
                            <TableCell fontWeight="bold">Entity</TableCell>
                            <TableCell fontWeight="bold">Details</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {filteredLogs.map((log) => (
                            <TableRow
                                key={log._id}
                                component={motion.tr}
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                sx={{ '&:hover': { bgcolor: alpha(theme.palette.primary.main, 0.02) } }}
                            >
                                <TableCell>
                                    <Typography variant="body2" fontWeight="500">
                                        {format(new Date(log.createdAt), 'MMM dd, yyyy')}
                                    </Typography>
                                    <Typography variant="caption" color="text.secondary">
                                        {format(new Date(log.createdAt), 'HH:mm:ss')}
                                    </Typography>
                                </TableCell>
                                <TableCell>
                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                                        <Chip
                                            icon={<PersonIcon sx={{ fontSize: '1rem !important' }} />}
                                            label={log.actorId?.profile?.fullName || log.actorId?.username || 'System'}
                                            size="small"
                                            variant="outlined"
                                        />
                                        <Typography variant="caption" color="text.secondary" sx={{ textTransform: 'uppercase' }}>
                                            {log.actorRole}
                                        </Typography>
                                    </Box>
                                </TableCell>
                                <TableCell>
                                    <Chip
                                        label={log.action.replace('.', ' ').toUpperCase()}
                                        size="small"
                                        sx={{
                                            bgcolor: alpha(getActionColor(log.action), 0.1),
                                            color: getActionColor(log.action),
                                            fontWeight: 'bold',
                                            border: `1px solid ${alpha(getActionColor(log.action), 0.2)}`
                                        }}
                                    />
                                </TableCell>
                                <TableCell>
                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                        {getEntityIcon(log.entityType)}
                                        <Typography variant="body2">{log.entityType}</Typography>
                                    </Box>
                                </TableCell>
                                <TableCell>
                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                        <Typography variant="body2" color="text.secondary">
                                            {log.metadata?.title || log.metadata?.name || log.entityId}
                                        </Typography>
                                        <Tooltip title={JSON.stringify(log.metadata || {}, null, 2)}>
                                            <IconButton size="small">
                                                <InfoIcon fontSize="small" />
                                            </IconButton>
                                        </Tooltip>
                                    </Box>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </TableContainer>
        </Container>
    );
};

export default AuditTrail;

