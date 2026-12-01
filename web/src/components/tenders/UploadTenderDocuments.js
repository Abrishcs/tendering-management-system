import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { motion } from 'framer-motion';
import {
  Box,
  Container,
  Paper,
  Typography,
  Button,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  CircularProgress,
  useTheme,
  IconButton
} from '@mui/material';
import {
  CloudUpload as CloudUploadIcon,
  Description as DescriptionIcon,
  CheckCircle as CheckCircleIcon,
  ArrowBack as ArrowBackIcon,
  Done as DoneIcon
} from '@mui/icons-material';

const UploadTenderDocuments = () => {
  const { tenderId } = useParams();
  const { user } = useAuth();
  const theme = useTheme();
  const [uploading, setUploading] = useState(false);
  const [documents, setDocuments] = useState([]);
  const navigate = useNavigate();

  const handleDocumentUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploading(true);
    try {
      const uploaded = [];
      for (const f of files) {
        const form = new FormData();
        form.append('file', f);
        form.append('tenderId', tenderId);
        form.append('uploadedBy', user?.profile?.fullName || user?.email || 'Purchasing Officer');
        form.append('lockForPayment', 'true');
        form.append('accessFee', '50');

        const token = sessionStorage.getItem('token');
        const res = await fetch('/api/documents/upload', {
          method: 'POST',
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
          body: form,
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.message || 'Upload failed');
        uploaded.push({
          documentId: json.documentId || null,
          url: json.fileUrl || json.url || null,
          name: f.name,
        });
      }
      setDocuments(prev => [...prev, ...uploaded]);
      e.target.value = '';
    } catch (err) {
      console.error(err);
      alert(err.message || 'Upload failed');
    } finally {
      setUploading(false);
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
            <CloudUploadIcon fontSize="large" />
          </Box>
          <Box>
            <Typography variant="h4" fontWeight="bold" gutterBottom>
              Upload Documents
            </Typography>
            <Typography variant="body1" sx={{ opacity: 0.9 }}>
              Attach files for tender <strong>{tenderId}</strong>
            </Typography>
          </Box>
        </Box>
      </Paper>

      <Paper elevation={0} sx={{ p: 4, borderRadius: 4, border: '1px solid', borderColor: 'divider' }}>
        <Box sx={{ mb: 3 }}>
          <Typography variant="h6" fontWeight="bold" gutterBottom>
            Select Files
          </Typography>
          <Typography variant="body2" color="text.secondary">
            These documents will be available to bidders.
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
          <Box sx={{ mb: 3 }}>
            <Typography variant="subtitle1" fontWeight="bold" gutterBottom>
              Uploaded Documents ({documents.length})
            </Typography>
            <List>
              {documents.map((doc, index) => (
                <ListItem
                  key={index}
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
                    secondary={doc.documentId ? 'Saved successfully' : 'Uploaded'}
                  />
                  <ListItemIcon>
                    <CheckCircleIcon color="success" />
                  </ListItemIcon>
                </ListItem>
              ))}
            </List>
          </Box>
        )}

        <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 4 }}>
          <Button
            startIcon={<ArrowBackIcon />}
            onClick={() => navigate('/dashboard/manage-tenders')}
          >
            Back to Tenders
          </Button>
          <Button
            variant="contained"
            endIcon={<DoneIcon />}
            onClick={() => navigate('/dashboard/manage-tenders')}
            size="large"
          >
            Done
          </Button>
        </Box>
      </Paper>
    </Container>
  );
};

export default UploadTenderDocuments;


