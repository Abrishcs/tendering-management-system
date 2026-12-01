import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
    Container,
    Paper,
    Typography,
    TextField,
    Button,
    Grid,
    Box,
    CircularProgress,
    IconButton,
    List,
    ListItem,
    ListItemIcon,
    ListItemText,
    ListItemSecondaryAction,
    Divider,
    Stepper,
    Step,
    StepLabel,
    MenuItem,
    InputAdornment,
    useTheme
} from '@mui/material';
import {
    CloudUpload as CloudUploadIcon,
    Delete as DeleteIcon,
    Description as DescriptionIcon,
    Save as SaveIcon,
    ArrowBack as ArrowBackIcon,
    ArrowForward as ArrowForwardIcon,
    Event as EventIcon,
    Category as CategoryIcon,
    Edit as EditIcon,
    AccessTime as AccessTimeIcon
} from '@mui/icons-material';
import { motion, AnimatePresence } from 'framer-motion';
import { useForm, Controller } from 'react-hook-form';
import { useAuth } from '../auth/AuthContext';
import { API_BASE_URL } from '../../config/api';

const steps = ['Tender Details', 'Documents'];

const EditTender = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const theme = useTheme();
    const { user } = useAuth();

    const [activeStep, setActiveStep] = useState(0);
    const [uploading, setUploading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [loading, setLoading] = useState(true);
    const [documents, setDocuments] = useState([]);
    const [originalDates, setOriginalDates] = useState({ start: '', end: '' });

    const toLocalISO = (dateStr) => {
        if (!dateStr) return '';
        const date = new Date(dateStr);
        const offset = date.getTimezoneOffset() * 60000;
        return new Date(date.getTime() - offset).toISOString().slice(0, 16);
    };

    const { control, handleSubmit, setValue, formState: { errors }, trigger } = useForm({
        defaultValues: {
            title: '',
            description: '',
            category: '',
            budget: '',
            startDate: '',
            endDate: ''
        }
    });

    useEffect(() => {
        fetchTenderDetails();
    }, [id]);

    const fetchTenderDetails = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/tenders/${id}`);
            const result = await response.json();
            if (result.success) {
                const tender = result.data;
                setValue('title', tender.title);
                setValue('description', tender.description);
                setValue('category', tender.category);
                setValue('budget', tender.budget);

                // Format dates for datetime-local input (Local Time)
                let start = '';
                let end = '';
                if (tender.openingDate) {
                    start = toLocalISO(tender.openingDate);
                    setValue('startDate', start);
                }
                if (tender.closingDate) {
                    end = toLocalISO(tender.closingDate);
                    setValue('endDate', end);
                }
                setOriginalDates({ start, end });

                if (tender.documents) {
                    setDocuments(tender.documents.map(doc => ({
                        ...doc,
                        id: doc._id || Math.random().toString(36).slice(2, 9)
                    })));
                }
            }
        } catch (error) {
            console.error('Error fetching tender details:', error);
        } finally {
            setLoading(false);
        }
    };

    const isSameMinute = (d1, d2) => {
        if (!d1 || !d2) return false;
        const date1 = new Date(d1);
        const date2 = new Date(d2);
        return Math.floor(date1.getTime() / 60000) === Math.floor(date2.getTime() / 60000);
    };

    const setOpeningToNow = () => {
        const now = toLocalISO(new Date());
        setValue('startDate', now, { shouldValidate: true });
    };

    const categories = [
        'Construction',
        'Goods Supply',
        'IT Services',
        'Consultancy',
        'Maintenance',
        'Other'
    ];

    const handleDocumentUpload = async (e) => {
        const files = Array.from(e.target.files || []);
        if (files.length === 0) return;
        setUploading(true);
        try {
            const uploaded = [];
            for (const f of files) {
                const form = new FormData();
                form.append('file', f);
                form.append('uploadedBy', user?.profile?.fullName || user?.email || 'Purchasing Officer');
                form.append('lockForPayment', 'true');
                form.append('accessFee', '50');

                const token = sessionStorage.getItem('token');
                const res = await fetch(`${API_BASE_URL}/api/documents/upload`, {
                    method: 'POST',
                    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
                    body: form,
                });
                if (!res.ok) {
                    const txt = await res.text();
                    throw new Error(`Upload failed: ${txt}`);
                }
                const json = await res.json();
                uploaded.push({
                    id: Math.random().toString(36).slice(2, 9),
                    name: f.name,
                    size: (f.size / 1024 / 1024).toFixed(2),
                    type: f.type || 'application/octet-stream',
                    uploadDate: new Date().toISOString(),
                    uploadedBy: user?.profile?.fullName || user?.email || 'Purchasing Officer',
                    url: json.fileUrl || json.url || (json.data && json.data.url) || null,
                    documentId: json.documentId || null,
                });
            }
            setDocuments(prev => [...prev, ...uploaded]);
            e.target.value = '';
        } catch (err) {
            console.error(err);
            alert('Upload failed');
        } finally {
            setUploading(false);
        }
    };

    const removeDocument = (id) => setDocuments(prev => prev.filter(d => d.id !== id));

    const handleNext = async () => {
        const isValid = await trigger();
        if (isValid) {
            setActiveStep((prevActiveStep) => prevActiveStep + 1);
        }
    };

    const handleBack = () => {
        setActiveStep((prevActiveStep) => prevActiveStep - 1);
    };

    const onSubmit = async (data) => {
        setSubmitting(true);
        try {
            const token = sessionStorage.getItem('token');
            const payload = {
                title: data.title,
                description: data.description,
                category: data.category,
                openingDate: data.startDate,
                closingDate: data.endDate,
                budget: Number(data.budget || 0),
                documents
            };
            const headers = {
                'Content-Type': 'application/json',
                ...(token && { Authorization: `Bearer ${token}` })
            };

            const res = await fetch(`${API_BASE_URL}/api/tenders/${id}`, {
                method: 'PATCH',
                headers,
                body: JSON.stringify(payload)
            });

            const result = await res.json();
            if (!res.ok) {
                throw new Error(result.message || 'Failed to update tender');
            }

            alert('Tender updated successfully');
            navigate('/dashboard/manage-tenders');
        } catch (err) {
            console.error('Update error:', err);
            alert(err.message || 'Error updating tender');
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return (
            <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
                <CircularProgress />
            </Box>
        );
    }

    return (
        <Container maxWidth="md" sx={{ py: 4 }}>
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
                    background: `linear-gradient(135deg, ${theme.palette.warning.main} 0%, ${theme.palette.warning.dark} 100%)`,
                    color: 'white',
                    position: 'relative',
                    overflow: 'hidden',
                    boxShadow: '0 10px 40px rgba(0,0,0,0.1)'
                }}
            >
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
                        <EditIcon fontSize="large" />
                    </Box>
                    <Box>
                        <Typography variant="h4" fontWeight="bold" gutterBottom>
                            Edit Tender
                        </Typography>
                        <Typography variant="body1" sx={{ opacity: 0.9 }}>
                            Update tender details and documents
                        </Typography>
                    </Box>
                </Box>
            </Paper>

            <Paper elevation={0} sx={{ p: 4, borderRadius: 4, border: '1px solid', borderColor: 'divider' }}>
                <Stepper activeStep={activeStep} sx={{ mb: 4 }}>
                    {steps.map((label) => (
                        <Step key={label}>
                            <StepLabel>{label}</StepLabel>
                        </Step>
                    ))}
                </Stepper>

                <form onSubmit={handleSubmit(onSubmit)}>
                    <AnimatePresence mode="wait">
                        {activeStep === 0 && (
                            <motion.div
                                key="step1"
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -20 }}
                                transition={{ duration: 0.3 }}
                            >
                                <Grid container spacing={3}>
                                    <Grid item xs={12}>
                                        <Controller
                                            name="title"
                                            control={control}
                                            rules={{ required: 'Tender title is required' }}
                                            render={({ field }) => (
                                                <TextField
                                                    {...field}
                                                    fullWidth
                                                    label="Tender Title"
                                                    error={!!errors.title}
                                                    helperText={errors.title?.message}
                                                    InputProps={{
                                                        startAdornment: <InputAdornment position="start"><DescriptionIcon /></InputAdornment>,
                                                    }}
                                                />
                                            )}
                                        />
                                    </Grid>

                                    <Grid item xs={12}>
                                        <Controller
                                            name="description"
                                            control={control}
                                            rules={{ required: 'Description is required' }}
                                            render={({ field }) => (
                                                <TextField
                                                    {...field}
                                                    fullWidth
                                                    multiline
                                                    rows={4}
                                                    label="Description"
                                                    error={!!errors.description}
                                                    helperText={errors.description?.message}
                                                />
                                            )}
                                        />
                                    </Grid>

                                    <Grid item xs={12} md={6}>
                                        <Controller
                                            name="category"
                                            control={control}
                                            rules={{ required: 'Category is required' }}
                                            render={({ field }) => (
                                                <TextField
                                                    {...field}
                                                    select
                                                    fullWidth
                                                    label="Category"
                                                    error={!!errors.category}
                                                    helperText={errors.category?.message}
                                                    InputProps={{
                                                        startAdornment: <InputAdornment position="start"><CategoryIcon /></InputAdornment>,
                                                    }}
                                                >
                                                    {categories.map((option) => (
                                                        <MenuItem key={option} value={option}>
                                                            {option}
                                                        </MenuItem>
                                                    ))}
                                                </TextField>
                                            )}
                                        />
                                    </Grid>



                                    <Grid item xs={12} md={6}>
                                        <Controller
                                            name="startDate"
                                            control={control}
                                            rules={{
                                                required: 'Opening date is required',
                                                validate: value => {
                                                    const date = new Date(value);
                                                    const now = new Date();
                                                    // Allow 5 minute grace period for 'now'
                                                    const gracePeriod = new Date(now.getTime() - 5 * 60 * 1000);

                                                    // If date is changed and it's in the past (beyond grace period)
                                                    if (!isSameMinute(value, originalDates.start) && date < gracePeriod) {
                                                        return 'New opening date cannot be in the past';
                                                    }
                                                    return true;
                                                }
                                            }}
                                            render={({ field }) => (
                                                <TextField
                                                    {...field}
                                                    fullWidth
                                                    type="datetime-local"
                                                    label="Opening Date & Time"
                                                    InputLabelProps={{ shrink: true }}
                                                    error={!!errors.startDate}
                                                    helperText={errors.startDate?.message}
                                                    InputProps={{
                                                        startAdornment: <InputAdornment position="start"><EventIcon /></InputAdornment>,
                                                        endAdornment: (
                                                            <InputAdornment position="end">
                                                                <IconButton onClick={setOpeningToNow} size="small" title="Set to Now">
                                                                    <AccessTimeIcon />
                                                                </IconButton>
                                                            </InputAdornment>
                                                        )
                                                    }}
                                                />
                                            )}
                                        />
                                    </Grid>

                                    <Grid item xs={12} md={6}>
                                        <Controller
                                            name="endDate"
                                            control={control}
                                            rules={{
                                                required: 'Closing date is required',
                                                validate: (value, formValues) => {
                                                    const start = new Date(formValues.startDate);
                                                    const end = new Date(value);
                                                    return end > start || 'Closing date must be after opening date';
                                                }
                                            }}
                                            render={({ field }) => (
                                                <TextField
                                                    {...field}
                                                    fullWidth
                                                    type="datetime-local"
                                                    label="Closing Date & Time"
                                                    InputLabelProps={{ shrink: true }}
                                                    error={!!errors.endDate}
                                                    helperText={errors.endDate?.message}
                                                    InputProps={{
                                                        startAdornment: <InputAdornment position="start"><EventIcon /></InputAdornment>,
                                                    }}
                                                />
                                            )}
                                        />
                                    </Grid>
                                </Grid>
                            </motion.div>
                        )}

                        {activeStep === 1 && (
                            <motion.div
                                key="step2"
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -20 }}
                                transition={{ duration: 0.3 }}
                            >
                                <Box sx={{ mb: 3 }}>
                                    <Typography variant="h6" fontWeight="bold" gutterBottom>
                                        Tender Documents
                                    </Typography>
                                    <Typography variant="body2" color="text.secondary">
                                        Update or add new documents for this tender.
                                    </Typography>
                                </Box>

                                <Paper
                                    variant="outlined"
                                    sx={{
                                        p: 4,
                                        textAlign: 'center',
                                        borderStyle: 'dashed',
                                        borderColor: 'primary.main',
                                        bgcolor: 'primary.lighter',
                                        cursor: 'pointer',
                                        position: 'relative',
                                        mb: 3
                                    }}
                                >
                                    <input
                                        type="file"
                                        multiple
                                        onChange={handleDocumentUpload}
                                        accept=".pdf,.doc,.docx,.xls,.xlsx"
                                        style={{
                                            position: 'absolute',
                                            top: 0,
                                            left: 0,
                                            width: '100%',
                                            height: '100%',
                                            opacity: 0,
                                            cursor: 'pointer'
                                        }}
                                    />
                                    <CloudUploadIcon sx={{ fontSize: 48, color: 'primary.main', mb: 2 }} />
                                    <Typography variant="h6" color="primary.main" gutterBottom>
                                        Click or Drag to Upload
                                    </Typography>
                                    <Typography variant="body2" color="text.secondary">
                                        Supported formats: PDF, DOC, DOCX, XLS, XLSX
                                    </Typography>
                                    {uploading && <CircularProgress size={24} sx={{ mt: 2 }} />}
                                </Paper>

                                {documents.length > 0 && (
                                    <List>
                                        {documents.map((doc) => (
                                            <ListItem
                                                key={doc.id}
                                                sx={{
                                                    border: '1px solid',
                                                    borderColor: 'divider',
                                                    borderRadius: 2,
                                                    mb: 1,
                                                    bgcolor: 'background.paper'
                                                }}
                                            >
                                                <ListItemIcon>
                                                    <DescriptionIcon color="primary" />
                                                </ListItemIcon>
                                                <ListItemText
                                                    primary={doc.name}
                                                    secondary={`${doc.size} MB • ${new Date(doc.uploadDate).toLocaleDateString()}`}
                                                />
                                                <ListItemSecondaryAction>
                                                    <IconButton edge="end" aria-label="delete" onClick={() => removeDocument(doc.id)} color="error">
                                                        <DeleteIcon />
                                                    </IconButton>
                                                </ListItemSecondaryAction>
                                            </ListItem>
                                        ))}
                                    </List>
                                )}
                            </motion.div>
                        )}
                    </AnimatePresence>

                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 4 }}>
                        <Button
                            disabled={activeStep === 0}
                            onClick={handleBack}
                            startIcon={<ArrowBackIcon />}
                            sx={{ visibility: activeStep === 0 ? 'hidden' : 'visible' }}
                        >
                            Back
                        </Button>

                        {activeStep === steps.length - 1 ? (
                            <Button
                                variant="contained"
                                color="primary"
                                onClick={handleSubmit(onSubmit)}
                                disabled={submitting}
                                startIcon={submitting ? <CircularProgress size={20} color="inherit" /> : <SaveIcon />}
                                size="large"
                            >
                                {submitting ? 'Updating...' : 'Update Tender'}
                            </Button>
                        ) : (
                            <Button
                                variant="contained"
                                onClick={handleNext}
                                endIcon={<ArrowForwardIcon />}
                                size="large"
                            >
                                Next
                            </Button>
                        )}
                    </Box>
                </form>
            </Paper>
        </Container>
    );
};

export default EditTender;

