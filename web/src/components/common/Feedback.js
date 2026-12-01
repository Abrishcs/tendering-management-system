import React, { useState } from 'react';
import {
    Box,
    Container,
    Paper,
    Typography,
    TextField,
    Button,
    Rating,
    Alert,
    Snackbar
} from '@mui/material';
import { Send as SendIcon } from '@mui/icons-material';
import { API_BASE_URL } from '../../config/api';

const Feedback = () => {
    const [rating, setRating] = useState(0);
    const [comment, setComment] = useState('');
    const [openSnackbar, setOpenSnackbar] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            const token = sessionStorage.getItem('token');
            const response = await fetch(`${API_BASE_URL}/api/feedback`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    ...(token && { 'Authorization': `Bearer ${token}` })
                },
                body: JSON.stringify({ rating, comment })
            });

            const data = await response.json();

            if (data.success) {
                setOpenSnackbar(true);
                setRating(0);
                setComment('');
            } else {
                alert('Failed to submit feedback: ' + (data.message || 'Unknown error'));
            }
        } catch (error) {
            console.error('Error submitting feedback:', error);
            alert('Error submitting feedback. Please try again.');
        }
    };

    return (
        <Container maxWidth="md" sx={{ py: 4 }}>
            <Paper elevation={3} sx={{ p: 4, borderRadius: 4 }}>
                <Typography variant="h4" fontWeight="bold" gutterBottom>
                    System Feedback
                </Typography>
                <Typography variant="body1" color="text.secondary" paragraph>
                    We value your feedback! Please rate your experience and let us know how we can improve the WSU Tendering System.
                </Typography>

                <Box component="form" onSubmit={handleSubmit} sx={{ mt: 3 }}>
                    <Typography component="legend">Rate your experience</Typography>
                    <Rating
                        name="simple-controlled"
                        value={rating}
                        onChange={(event, newValue) => {
                            setRating(newValue);
                        }}
                        size="large"
                        sx={{ mb: 3 }}
                    />

                    <TextField
                        fullWidth
                        label="Your Comments"
                        multiline
                        rows={4}
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        variant="outlined"
                        placeholder="Tell us what you like or what needs improvement..."
                        sx={{ mb: 3 }}
                    />

                    <Button
                        type="submit"
                        variant="contained"
                        size="large"
                        endIcon={<SendIcon />}
                        disabled={!rating}
                    >
                        Submit Feedback
                    </Button>
                </Box>
            </Paper>

            <Snackbar
                open={openSnackbar}
                autoHideDuration={6000}
                onClose={() => setOpenSnackbar(false)}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
            >
                <Alert onClose={() => setOpenSnackbar(false)} severity="success" sx={{ width: '100%' }}>
                    Thank you for your feedback!
                </Alert>
            </Snackbar>
        </Container>
    );
};

export default Feedback;

