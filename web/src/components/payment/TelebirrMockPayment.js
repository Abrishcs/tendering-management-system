import React, { useState } from 'react';
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    TextField,
    Typography,
    Box,
    CircularProgress,
    Alert,
    Divider
} from '@mui/material';
import { PhoneAndroid, Lock } from '@mui/icons-material';
import { API_BASE_URL } from '../../config/api';

const TelebirrMockPayment = ({ open, onClose, onSuccess, amount, tenderId, initialPhone, inline = false }) => {
    const [loading, setLoading] = useState(false);
    const [step, setStep] = useState('login'); // login, confirm, processing, success
    const [formData, setFormData] = useState({
        phone: initialPhone || '',
        pin: ''
    });
    const [error, setError] = useState('');

    // Update phone if initialPhone changes
    React.useEffect(() => {
        if (initialPhone) {
            setFormData(prev => ({ ...prev, phone: initialPhone }));
        }
    }, [initialPhone, open]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        if (name === 'phone') {
            // Only allow digits
            const numericValue = value.replace(/\D/g, '');
            // Limit to 10 digits
            if (numericValue.length <= 10) {
                setFormData({ ...formData, [name]: numericValue });
            }
        } else {
            setFormData({ ...formData, [name]: value });
        }
    };

    const handleLogin = (e) => {
        e.preventDefault();
        const phoneRegex = /^(09|07)\d{8}$/;
        if (!phoneRegex.test(formData.phone)) {
            setError('Please enter a valid 10-digit phone number (starting with 09 or 07)');
            return;
        }
        if (!formData.pin || formData.pin.length < 4) {
            setError('Please enter your 4-digit PIN');
            return;
        }
        setError('');
        setStep('confirm');
    };

    const handlePay = async () => {
        setLoading(true);
        setError('');

        try {
            const token = sessionStorage.getItem('token');
            const res = await fetch(`${API_BASE_URL}/api/mock-telebirr/pay`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    amount: amount || 200,
                    senderPhone: formData.phone,
                    pin: formData.pin,
                    tenderId,
                    purpose: 'Document Download Fee'
                })
            });

            const data = await res.json();

            if (data.success) {
                setStep('success');
                setTimeout(() => {
                    onSuccess(data.data);
                    if (onClose) onClose();
                    // Reset for next time
                    setStep('login');
                    setFormData({ phone: initialPhone || '', pin: '' });
                }, 2000);
            } else {
                setError(data.message || 'Payment failed');
                setLoading(false);
            }
        } catch (err) {
            setError('Network error');
            setLoading(false);
        }
    };

    const content = (
        <Box sx={{ bgcolor: '#f5f5f5', p: 0, overflow: 'hidden', borderRadius: inline ? 4 : 0, border: inline ? '1px solid #e0e0e0' : 'none' }}>
            {/* Telebirr Header */}
            <Box sx={{ bgcolor: '#00A651', p: 2, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
                <Typography variant="h6" sx={{ color: 'white', fontWeight: 'bold', letterSpacing: 1 }}>
                    telebirr
                </Typography>
                {step !== 'login' && step !== 'success' && !loading && (
                    <Button
                        size="small"
                        onClick={() => setStep('login')}
                        sx={{ position: 'absolute', left: 8, color: 'white' }}
                    >
                        Back
                    </Button>
                )}
            </Box>

            <DialogContent sx={{ p: 3 }}>
                {step === 'login' && (
                    <Box component="form" onSubmit={handleLogin}>
                        <Box sx={{ textAlign: 'center', mb: 3 }}>
                            <Typography variant="h6" sx={{ fontWeight: 'bold', color: '#333' }}>
                                Login to Telebirr
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                Enter your credentials to pay ETB {amount || 200}.00
                            </Typography>
                        </Box>

                        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

                        <TextField
                            fullWidth
                            label="Phone Number"
                            name="phone"
                            type="tel"
                            value={formData.phone}
                            onChange={handleChange}
                            placeholder="09xxxxxxxx"
                            margin="normal"
                            InputProps={{
                                startAdornment: <PhoneAndroid sx={{ mr: 1, color: 'text.secondary' }} />,
                            }}
                            inputProps={{
                                maxLength: 10,
                                pattern: '[0-9]*'
                            }}
                            disabled={loading}
                        />
                        <TextField
                            fullWidth
                            label="PIN"
                            name="pin"
                            type="password"
                            value={formData.pin}
                            onChange={handleChange}
                            placeholder="****"
                            margin="normal"
                            InputProps={{
                                startAdornment: <Lock sx={{ mr: 1, color: 'text.secondary' }} />,
                            }}
                            disabled={loading}
                        />

                        <Button
                            fullWidth
                            variant="contained"
                            type="submit"
                            sx={{
                                mt: 3,
                                bgcolor: '#00A651',
                                '&:hover': { bgcolor: '#008f45' },
                                height: 48,
                                fontWeight: 'bold'
                            }}
                        >
                            Next
                        </Button>
                    </Box>
                )}

                {step === 'confirm' && (
                    <Box sx={{ textAlign: 'center' }}>
                        <Box sx={{ mb: 3 }}>
                            <Typography variant="h5" sx={{ fontWeight: 'bold', color: '#333' }}>
                                ETB {amount || 200}.00
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                WSU Tender Document Fee
                            </Typography>
                        </Box>

                        <Divider sx={{ my: 2 }} />

                        <Box sx={{ textAlign: 'left', mb: 3 }}>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                                <Typography variant="body2" color="text.secondary">From:</Typography>
                                <Typography variant="body2" fontWeight="bold">{formData.phone}</Typography>
                            </Box>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                                <Typography variant="body2" color="text.secondary">Merchant:</Typography>
                                <Typography variant="body2" fontWeight="bold">WSU Tendering System</Typography>
                            </Box>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                <Typography variant="body2" color="text.secondary">Amount:</Typography>
                                <Typography variant="body2" fontWeight="bold">ETB {amount}.00</Typography>
                            </Box>
                        </Box>

                        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

                        <Button
                            fullWidth
                            variant="contained"
                            onClick={handlePay}
                            disabled={loading}
                            sx={{
                                bgcolor: '#00A651',
                                '&:hover': { bgcolor: '#008f45' },
                                height: 48,
                                fontWeight: 'bold'
                            }}
                        >
                            {loading ? <CircularProgress size={24} color="inherit" /> : 'Pay Now'}
                        </Button>
                    </Box>
                )}

                {step === 'success' && (
                    <Box sx={{ textAlign: 'center', py: 3 }}>
                        <Box sx={{
                            width: 80, height: 80, borderRadius: '50%', bgcolor: '#e8f5e9',
                            color: '#00A651', display: 'flex', alignItems: 'center', justifyContent: 'center',
                            mx: 'auto', mb: 2, fontSize: 40
                        }}>
                            ✓
                        </Box>
                        <Typography variant="h5" sx={{ fontWeight: 'bold', color: '#00A651', mb: 1 }}>
                            Payment Successful!
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                            Your transaction has been completed.
                        </Typography>
                    </Box>
                )}
            </DialogContent>
        </Box>
    );

    if (inline) {
        return content;
    }

    return (
        <Dialog open={open} onClose={loading ? null : onClose} maxWidth="xs" fullWidth>
            {content}
        </Dialog>
    );
};

export default TelebirrMockPayment;


