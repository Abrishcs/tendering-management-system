import React, { useState, useEffect } from 'react';
import {
    Box,
    Paper,
    Typography,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Chip,
    Button,
    Container,
    CircularProgress
} from '@mui/material';
import { Refresh, CheckCircle } from '@mui/icons-material';
import { API_BASE_URL } from '../../config/api';

const TelebirrMerchantPortal = () => {
    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(true);

    const fetchTransactions = async () => {
        setLoading(true);
        try {
            const token = sessionStorage.getItem('token');
            const res = await fetch(`${API_BASE_URL}/api/mock-telebirr/statement`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            if (data.success) {
                setTransactions(data.data);
            }
        } catch (error) {
            console.error('Error fetching statement:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchTransactions();
    }, []);

    return (
        <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
            <Paper sx={{ p: 3, mb: 3, bgcolor: '#f8f9fa', borderLeft: '6px solid #00A651' }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Box>
                        <Typography variant="h4" sx={{ color: '#00A651', fontWeight: 'bold', display: 'flex', alignItems: 'center' }}>
                            telebirr <Typography component="span" variant="h6" sx={{ ml: 1, color: '#555' }}>Merchant Portal</Typography>
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                            External Payment Gateway - Transaction Statement
                        </Typography>
                    </Box>
                    <Button startIcon={<Refresh />} onClick={fetchTransactions} variant="outlined" color="success">
                        Refresh Statement
                    </Button>
                </Box>
            </Paper>

            <TableContainer component={Paper} elevation={2}>
                <Table>
                    <TableHead sx={{ bgcolor: '#e8f5e9' }}>
                        <TableRow>
                            <TableCell><strong>Transaction ID</strong></TableCell>
                            <TableCell><strong>Date</strong></TableCell>
                            <TableCell><strong>Sender</strong></TableCell>
                            <TableCell><strong>Amount</strong></TableCell>
                            <TableCell><strong>Purpose</strong></TableCell>
                            <TableCell><strong>Status</strong></TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {loading ? (
                            <TableRow>
                                <TableCell colSpan={6} align="center" sx={{ py: 5 }}>
                                    <CircularProgress color="success" />
                                </TableCell>
                            </TableRow>
                        ) : transactions.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={6} align="center" sx={{ py: 3 }}>
                                    No transactions found
                                </TableCell>
                            </TableRow>
                        ) : (
                            transactions.map((tx) => (
                                <TableRow key={tx._id} hover>
                                    <TableCell sx={{ fontFamily: 'monospace' }}>{tx.transactionId}</TableCell>
                                    <TableCell>{new Date(tx.timestamp).toLocaleString()}</TableCell>
                                    <TableCell>
                                        <Typography variant="body2" fontWeight="bold">{tx.senderPhone}</Typography>
                                        <Typography variant="caption" color="text.secondary" display="block">
                                            {tx.bidderId?.profile?.fullName || 'Unknown'}
                                        </Typography>
                                        <Typography variant="caption" color="text.secondary">
                                            {tx.bidderId?.email || ''}
                                        </Typography>
                                    </TableCell>
                                    <TableCell sx={{ color: 'success.main', fontWeight: 'bold' }}>
                                        ETB {tx.amount.toFixed(2)}
                                    </TableCell>
                                    <TableCell>{tx.purpose}</TableCell>
                                    <TableCell>
                                        <Chip
                                            icon={<CheckCircle />}
                                            label={tx.status.toUpperCase()}
                                            color="success"
                                            size="small"
                                            variant="outlined"
                                        />
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </TableContainer>
        </Container>
    );
};

export default TelebirrMerchantPortal;


