import { API_BASE_URL } from '../../config/api';
import React, { useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import { useForm, Controller } from 'react-hook-form';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Container,
  Paper,
  Typography,
  TextField,
  Button,
  Grid,
  MenuItem,
  Stepper,
  Step,
  StepLabel,
  CircularProgress,
  IconButton,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  ListItemSecondaryAction,
  useTheme,
  Alert,
  InputAdornment
} from '@mui/material';
import {
  CloudUpload as CloudUploadIcon,
  Delete as DeleteIcon,
  Description as DescriptionIcon,
  AttachMoney as AttachMoneyIcon,
  Category as CategoryIcon,
  Event as EventIcon,
  CheckCircle as CheckCircleIcon,
  ArrowForward as ArrowForwardIcon,
  ArrowBack as ArrowBackIcon,
  Save as SaveIcon,
  AddCircle as AddCircleIcon
} from '@mui/icons-material';

const steps = ['Tender Details', 'Documents'];

const CreateTender = () => {
  const { user } = useAuth();
  const theme = useTheme();
  const navigate = useNavigate();
  const [activeStep, setActiveStep] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [documents, setDocuments] = useState([]);

  const toLocalISO = (date) => {
    const offset = date.getTimezoneOffset() * 60000;
    return new Date(date.getTime() - offset).toISOString().slice(0, 16);
  };

  const { control, handleSubmit, watch, formState: { errors }, trigger } = useForm({
    defaultValues: {
      title: '',
      description: '',
      category: '',
      budget: '',
      startDate: toLocalISO(new Date()),
      endDate: ''
    }
  });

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
        // Use full URL to bypass proxy issues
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
          uploadedBy: user?.profile?.fullName || 'Purchasing Officer',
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
    if (documents.length === 0) {
      const confirm = window.confirm('⚠️ You have not uploaded any documents. Bidders will not be able to download anything. Do you want to proceed?');
      if (!confirm) {
        setSubmitting(false);
        return;
      }
    }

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
      const headers = { 'Content-Type': 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;
      // Use full URL to bypass proxy issues
      const res = await fetch(`${API_BASE_URL}/api/tenders`, { method: 'POST', headers, body: JSON.stringify(payload) });
      const result = await res.json();
      if (!res.ok) {
        console.error('Backend error:', result);
        throw new Error(result.message || result.error || 'Failed to create tender');
      }

      const tenderId = result.data && result.data._id;
      if (tenderId) {
        setTimeout(() => navigate(`/dashboard/upload-tender-documents/${tenderId}`), 250);
      } else {
        alert('Tender created successfully');
        navigate('/dashboard/manage-tenders');
      }
    } catch (err) {
      console.error('Full error:', err);
      alert(err.message || 'Error creating tender');
    } finally {
      setSubmitting(false);
    }
  };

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
          background: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.primary.dark} 100%)`,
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
            <AddCircleIcon fontSize="large" />
          </Box>
          <Box>
            <Typography variant="h4" fontWeight="bold" gutterBottom>
              Create New Tender
            </Typography>
            <Typography variant="body1" sx={{ opacity: 0.9 }}>
              Publish new opportunities in simple steps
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
                          // Allow 5 minute grace period
                          const gracePeriod = new Date(now.getTime() - 5 * 60 * 1000);
                          return date >= gracePeriod || 'Opening date cannot be in the past';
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
                    Upload Tender Documents
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Attach relevant documents such as TOR, specifications, etc.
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
                {submitting ? 'Creating...' : 'Create Tender'}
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

export default CreateTender;



