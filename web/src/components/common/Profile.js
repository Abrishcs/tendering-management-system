import React, { useState, useEffect, useRef } from 'react';
import {
    Box,
    Paper,
    Typography,
    Grid,
    TextField,
    Button,
    Avatar,
    Divider,
    Alert,
    CircularProgress,
    IconButton
} from '@mui/material';
import { useAuth } from '../auth/AuthContext';
import { motion } from 'framer-motion';
import axios from 'axios';
import { API_BASE_URL } from '../../config/api';

const Profile = () => {
    const { user, updateUser } = useAuth();
    const [loading, setLoading] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [success, setSuccess] = useState('');
    const [error, setError] = useState('');
    const [formData, setFormData] = useState({
        fullName: '',
        email: '',
        phone: '',
        companyName: '',
        address: '',
        city: '',
        region: '',
        tinNumber: ''
    });
    const fileInputRef = useRef(null);

    useEffect(() => {
        if (user) {
            setFormData({
                fullName: user.profile?.fullName || '',
                email: user.email || '',
                phone: user.profile?.phone || '',
                companyName: user.profile?.companyName || '',
                address: user.profile?.address || '',
                city: user.profile?.city || '',
                region: user.profile?.region || '',
                tinNumber: user.profile?.tinNumber || ''
            });
        }
    }, [user]);

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    const handleImageClick = () => {
        fileInputRef.current.click();
    };

    const handleImageChange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        setUploading(true);
        setError('');
        setSuccess('');

        const formData = new FormData();
        formData.append('image', file);

        try {
            const token = sessionStorage.getItem('token');
            // robustly get userId
            const userId = user?._id || user?.userId || user?.id;

            console.log('Uploading image for user:', userId, 'User object:', user);

            if (!userId) {
                throw new Error('User ID is missing. Please try logging in again.');
            }

            // DEBUG: Use full URL to bypass proxy
            const uploadUrl = `${API_BASE_URL}/api/users/${userId}/profile-image`;
            console.log('Attempting upload to:', uploadUrl);

            const response = await axios.post(
                uploadUrl,
                formData,
                {
                    headers: {
                        'Content-Type': 'multipart/form-data',
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            if (response.data.success) {
                setSuccess('Profile image updated successfully!');
                // Update local user context
                if (updateUser) {
                    updateUser({
                        ...user,
                        profile: {
                            ...user.profile,
                            profileImage: response.data.data.profileImage
                        }
                    });
                }
            }
        } catch (err) {
            console.error('Image upload error:', err);
            const backendMessage = err.response?.data?.message || err.response?.data?.error;

            if (err.response?.status === 401) {
                setError('Your session has expired. Please log out and log back in.');
            } else if (backendMessage) {
                setError(`Upload failed: ${backendMessage}`);
            } else if (err.response?.status === 404) {
                const requestedUrl = `${API_BASE_URL}/api/users/${user?._id || user?.userId || user?.id}/profile-image`;
                setError(`Upload endpoint not found (${requestedUrl}). Please contact support.`);
            } else {
                setError(err.message || 'Failed to upload profile image.');
            }
        } finally {
            setUploading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setSuccess('');
        setError('');

        // 1. Basic Required Fields Validation
        if (!formData.fullName.trim()) {
            setError('Full Name is required');
            setLoading(false);
            return;
        }

        // 2. Phone Validation (Ethiopian format)
        if (formData.phone) {
            const phoneRegex = /^(?:\+251|0)[97]\d{8}$/;
            if (!phoneRegex.test(formData.phone.replace(/\s/g, ''))) {
                setError('Invalid Ethiopian phone number (e.g., 0912345678 or +251912345678)');
                setLoading(false);
                return;
            }
        }

        // 3. Bidder specific validation
        if (user?.role === 'bidder') {
            if (!formData.companyName.trim()) {
                setError('Company Name is required');
                setLoading(false);
                return;
            }
        }

        try {
            const token = sessionStorage.getItem('token');
            const response = await axios.put(
                `${API_BASE_URL}/api/users/profile`,
                formData,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            if (response.data.success) {
                if (updateUser) {
                    updateUser(response.data.data);
                    setSuccess('Profile updated successfully!');
                }
            }
        } catch (err) {
            console.error('Profile update error:', err);
            setError(err.response?.data?.message || 'An error occurred while updating profile.');
        } finally {
            setLoading(false);
        }
    };

    const [passwordData, setPasswordData] = useState({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
    });
    const [passwordError, setPasswordError] = useState('');
    const [passwordSuccess, setPasswordSuccess] = useState('');
    const [passwordLoading, setPasswordLoading] = useState(false);

    const handlePasswordChange = (e) => {
        setPasswordData({
            ...passwordData,
            [e.target.name]: e.target.value
        });
    };

    const submitPasswordChange = async (e) => {
        e.preventDefault();
        setPasswordError('');
        setPasswordSuccess('');
        setPasswordLoading(true);

        if (passwordData.newPassword !== passwordData.confirmPassword) {
            setPasswordError("New passwords don't match");
            setPasswordLoading(false);
            return;
        }

        if (passwordData.newPassword.length < 8) {
            setPasswordError("Password must be at least 8 characters");
            setPasswordLoading(false);
            return;
        }

        try {
            const token = sessionStorage.getItem('token');
            const response = await axios.put(
                `${API_BASE_URL}/api/users/change-password`,
                {
                    currentPassword: passwordData.currentPassword,
                    newPassword: passwordData.newPassword
                },
                {
                    headers: { Authorization: `Bearer ${token}` }
                }
            );

            if (response.data.success) {
                setPasswordSuccess('Password changed successfully');
                setPasswordData({
                    currentPassword: '',
                    newPassword: '',
                    confirmPassword: ''
                });
            }
        } catch (err) {
            setPasswordError(err.response?.data?.message || 'Failed to change password');
        } finally {
            setPasswordLoading(false);
        }
    };

    const getProfileImageUrl = (imageUrl) => {
        if (!imageUrl) return null;
        if (imageUrl.startsWith('http')) return imageUrl;
        // Prepend backend URL for relative paths
        return `${API_BASE_URL}${imageUrl}`;
    };

    return (
        <Box component={motion.div} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <Typography variant="h4" fontWeight="bold" gutterBottom sx={{ mb: 4 }}>
                My Profile
            </Typography>

            <Grid container spacing={3}>
                <Grid item xs={12} md={4}>
                    <Paper elevation={0} sx={{ p: 4, textAlign: 'center', borderRadius: 4, border: '1px solid', borderColor: 'divider' }}>
                        <Box sx={{ position: 'relative', display: 'inline-block' }}>
                            <Avatar
                                src={getProfileImageUrl(user?.profile?.profileImage)}
                                sx={{
                                    width: 120,
                                    height: 120,
                                    mx: 'auto',
                                    mb: 2,
                                    bgcolor: 'primary.main',
                                    fontSize: '3rem',
                                    cursor: 'pointer',
                                    border: '4px solid white',
                                    boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                                }}
                                onClick={handleImageClick}
                            >
                                {user?.profile?.fullName?.charAt(0) || 'U'}
                            </Avatar>
                            <Box
                                sx={{
                                    position: 'absolute',
                                    bottom: 16,
                                    right: 0,
                                    bgcolor: 'white',
                                    borderRadius: '50%',
                                    p: 0.5,
                                    boxShadow: 1,
                                    cursor: 'pointer'
                                }}
                                onClick={handleImageClick}
                            >
                                📷
                            </Box>
                        </Box>
                        <input
                            type="file"
                            ref={fileInputRef}
                            onChange={handleImageChange}
                            style={{ display: 'none' }}
                            accept="image/*"
                        />
                        {uploading && <Typography variant="caption" display="block" sx={{ mb: 1 }}>Uploading...</Typography>}

                        <Typography variant="h6" fontWeight="bold">
                            {user?.profile?.fullName || 'User Name'}
                        </Typography>
                        <Typography variant="body2" color="text.secondary" gutterBottom>
                            {user?.role?.replace('_', ' ').toUpperCase()}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                            {user?.email}
                        </Typography>
                    </Paper>
                </Grid>

                <Grid item xs={12} md={8}>
                    <Paper elevation={0} sx={{ p: 4, borderRadius: 4, border: '1px solid', borderColor: 'divider' }}>
                        <Typography variant="h6" fontWeight="bold" gutterBottom sx={{ mb: 3 }}>
                            Edit Profile Details
                        </Typography>

                        {success && <Alert severity="success" sx={{ mb: 3 }}>{success}</Alert>}
                        {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

                        <form onSubmit={handleSubmit}>
                            <Grid container spacing={3}>
                                <Grid item xs={12} sm={6}>
                                    <TextField
                                        fullWidth
                                        label="Full Name"
                                        name="fullName"
                                        value={formData.fullName}
                                        onChange={handleChange}
                                        variant="outlined"
                                    />
                                </Grid>
                                <Grid item xs={12} sm={6}>
                                    <TextField
                                        fullWidth
                                        label="Email Address"
                                        name="email"
                                        value={formData.email}
                                        disabled
                                        variant="outlined"
                                        helperText="Email cannot be changed"
                                    />
                                </Grid>
                                <Grid item xs={12} sm={6}>
                                    <TextField
                                        fullWidth
                                        label="Phone Number"
                                        name="phone"
                                        value={formData.phone}
                                        onChange={handleChange}
                                        variant="outlined"
                                    />
                                </Grid>

                                {user?.role === 'bidder' && (
                                    <>
                                        <Grid item xs={12} sm={6}>
                                            <TextField
                                                fullWidth
                                                label="Company Name"
                                                name="companyName"
                                                value={formData.companyName}
                                                onChange={handleChange}
                                                variant="outlined"
                                            />
                                        </Grid>
                                        <Grid item xs={12} sm={6}>
                                            <TextField
                                                fullWidth
                                                label="TIN Number"
                                                name="tinNumber"
                                                value={formData.tinNumber}
                                                onChange={handleChange}
                                                variant="outlined"
                                            />
                                        </Grid>
                                        <Grid item xs={12}>
                                            <Divider sx={{ my: 2 }} />
                                            <Typography variant="subtitle1" fontWeight="bold" gutterBottom>
                                                Address Information
                                            </Typography>
                                        </Grid>
                                        <Grid item xs={12} sm={6}>
                                            <TextField
                                                fullWidth
                                                label="Region"
                                                name="region"
                                                value={formData.region}
                                                onChange={handleChange}
                                                variant="outlined"
                                            />
                                        </Grid>
                                        <Grid item xs={12} sm={6}>
                                            <TextField
                                                fullWidth
                                                label="City"
                                                name="city"
                                                value={formData.city}
                                                onChange={handleChange}
                                                variant="outlined"
                                            />
                                        </Grid>
                                        <Grid item xs={12}>
                                            <TextField
                                                fullWidth
                                                label="Street Address"
                                                name="address"
                                                value={formData.address}
                                                onChange={handleChange}
                                                variant="outlined"
                                                multiline
                                                rows={2}
                                            />
                                        </Grid>
                                    </>
                                )}

                                <Grid item xs={12}>
                                    <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 2 }}>
                                        <Button
                                            type="submit"
                                            variant="contained"
                                            size="large"
                                            disabled={loading}
                                            sx={{ minWidth: 150 }}
                                        >
                                            {loading ? <CircularProgress size={24} /> : 'Save Changes'}
                                        </Button>
                                    </Box>
                                </Grid>
                            </Grid>
                        </form>
                    </Paper>

                    <Paper elevation={0} sx={{ p: 4, mt: 3, borderRadius: 4, border: '1px solid', borderColor: 'divider' }}>
                        <Typography variant="h6" fontWeight="bold" gutterBottom sx={{ mb: 3 }}>
                            Change Password
                        </Typography>

                        {passwordSuccess && <Alert severity="success" sx={{ mb: 3 }}>{passwordSuccess}</Alert>}
                        {passwordError && <Alert severity="error" sx={{ mb: 3 }}>{passwordError}</Alert>}

                        <form onSubmit={submitPasswordChange}>
                            <Grid container spacing={3}>
                                <Grid item xs={12}>
                                    <TextField
                                        fullWidth
                                        label="Current Password"
                                        name="currentPassword"
                                        type="password"
                                        value={passwordData.currentPassword}
                                        onChange={handlePasswordChange}
                                        variant="outlined"
                                        required
                                    />
                                </Grid>
                                <Grid item xs={12} sm={6}>
                                    <TextField
                                        fullWidth
                                        label="New Password"
                                        name="newPassword"
                                        type="password"
                                        value={passwordData.newPassword}
                                        onChange={handlePasswordChange}
                                        variant="outlined"
                                        required
                                    />
                                </Grid>
                                <Grid item xs={12} sm={6}>
                                    <TextField
                                        fullWidth
                                        label="Confirm New Password"
                                        name="confirmPassword"
                                        type="password"
                                        value={passwordData.confirmPassword}
                                        onChange={handlePasswordChange}
                                        variant="outlined"
                                        required
                                    />
                                </Grid>
                                <Grid item xs={12}>
                                    <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 2 }}>
                                        <Button
                                            type="submit"
                                            variant="contained"
                                            color="secondary"
                                            size="large"
                                            disabled={passwordLoading}
                                            sx={{ minWidth: 150 }}
                                        >
                                            {passwordLoading ? <CircularProgress size={24} /> : 'Update Password'}
                                        </Button>
                                    </Box>
                                </Grid>
                            </Grid>
                        </form>
                    </Paper>
                </Grid>
            </Grid>
        </Box>
    );
};

export default Profile;

