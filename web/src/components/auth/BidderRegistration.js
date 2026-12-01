import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { API_BASE_URL } from '../../config/api';

const BidderRegistration = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    companyName: '',
    contactPerson: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    region: '',
    website: '',
    description: '',
    password: '',
    confirmPassword: '',
    registrationCertificate: null
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitStatus, setSubmitStatus] = useState({ type: '', message: '' });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    // Company Name validation
    if (!formData.companyName.trim()) {
      newErrors.companyName = 'Company name is required';
    } else if (formData.companyName.length < 3) {
      newErrors.companyName = 'Company name must be at least 3 characters';
    }

    // Contact Person validation
    if (!formData.contactPerson.trim()) {
      newErrors.contactPerson = 'Contact person is required';
    } else if (formData.contactPerson.length < 3) {
      newErrors.contactPerson = 'Name must be at least 3 characters';
    }

    // Email validation (Robust regex)
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!emailRegex.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    // Phone validation (Ethiopian format)
    // Supports: +2519..., +2517..., 09..., 07...
    const phoneRegex = /^(?:\+251|0)[97]\d{8}$/;
    if (!formData.phone.trim()) {
      newErrors.phone = 'Phone number is required';
    } else if (!phoneRegex.test(formData.phone.replace(/\s/g, ''))) {
      newErrors.phone = 'Invalid Ethiopian phone number (e.g., 0912345678 or +251912345678)';
    }

    // Address, City, Region
    if (!formData.address.trim()) newErrors.address = 'Address is required';
    if (!formData.city.trim()) newErrors.city = 'City is required';
    if (!formData.region.trim()) newErrors.region = 'Region is required';

    // Website validation (Optional)
    if (formData.website.trim()) {
      try {
        new URL(formData.website.startsWith('http') ? formData.website : `https://${formData.website}`);
      } catch (_) {
        newErrors.website = 'Please enter a valid website URL';
      }
    }

    // Password validation
    // At least 8 chars, 1 uppercase, 1 lowercase, 1 number, 1 special char
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (!passwordRegex.test(formData.password)) {
      newErrors.password = 'Password must be at least 8 characters and include uppercase, lowercase, number, and special character';
    }

    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    if (!formData.registrationCertificate) {
      newErrors.registrationCertificate = 'Company registration certificate is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setLoading(true);
    try {
      // 1. Upload the certificate first
      const uploadFormData = new FormData();
      uploadFormData.append('file', formData.registrationCertificate);
      uploadFormData.append('uploadedBy', formData.contactPerson);
      uploadFormData.append('description', `Registration Certificate for ${formData.companyName}`);

      // Use full URL to bypass proxy issues
      const uploadRes = await fetch(`${API_BASE_URL}/api/documents/upload`, {
        method: 'POST',
        body: uploadFormData
      });
      const uploadResult = await uploadRes.json();

      if (!uploadRes.ok) {
        throw new Error(uploadResult.error || 'Failed to upload registration certificate');
      }

      const uploadedCertificateUrl = uploadResult.fileUrl;

      // 2. Register the user with the certificate URL
      const registrationData = {
        companyName: formData.companyName,
        contactPerson: formData.contactPerson,
        email: formData.email,
        phone: formData.phone,
        address: formData.address,
        city: formData.city,
        region: formData.region,
        website: formData.website,
        description: formData.description,
        password: formData.password,
        registrationCertificate: uploadedCertificateUrl,
        role: 'bidder',
        status: 'pending'
      };

      // Use full URL to bypass proxy issues
      const response = await fetch(`${API_BASE_URL}/api/users/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(registrationData),
      });

      const result = await response.json();

      if (result.success) {
        setSubmitStatus({
          type: 'success',
          message: '✅ Registration submitted successfully! Your account is pending admin approval. You will receive an email notification once approved.'
        });
        // Scroll to top to see the message
        window.scrollTo({ top: 0, behavior: 'smooth' });
        // Optional: navigate after a delay
        // setTimeout(() => navigate('/login'), 5000);
      } else {
        setSubmitStatus({
          type: 'error',
          message: `❌ Registration failed: ${result.message}`
        });
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } catch (error) {
      console.error('Registration error:', error);
      setSubmitStatus({
        type: 'error',
        message: '❌ Registration failed. Please try again.'
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    setLoading(false);
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: '#f8fafc',
      padding: '0',
      position: 'relative',
      overflow: 'hidden',
      fontFamily: '"Inter", sans-serif'
    }}>
      {/* Background Decorations */}
      <div style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: '100vh',
        background: 'radial-gradient(circle at 10% 20%, rgba(245, 158, 11, 0.05) 0%, transparent 40%), radial-gradient(circle at 90% 80%, rgba(217, 119, 6, 0.05) 0%, transparent 40%)',
        zIndex: 0
      }}></div>



      {/* Header */}
      <motion.header
        initial={{ y: -100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.6 }}
        style={{
          background: 'rgba(255, 255, 255, 0.8)',
          backdropFilter: 'blur(12px)',
          padding: '24px 0',
          position: 'relative',
          zIndex: 10,
          borderBottom: '1px solid rgba(245, 158, 11, 0.1)'
        }}
      >
        <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Link to="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '12px' }}>
            <motion.div
              whileHover={{ rotate: 10, scale: 1.1 }}
              style={{ fontSize: '2rem' }}
            >
              🏛️
            </motion.div>
            <div>
              <h1 style={{ fontSize: '1.5rem', fontWeight: '800', color: '#1e293b', margin: 0 }}>WSU Tendering</h1>
              <p style={{ fontSize: '0.875rem', color: '#64748b', margin: 0 }}>Bidder Registration Portal</p>
            </div>
          </Link>
          <div style={{ display: 'flex', gap: '16px' }}>
            <Link to="/" style={{ textDecoration: 'none', color: '#64748b', fontWeight: '600', padding: '10px 20px', borderRadius: '12px', transition: 'all 0.2s' }}>
              Home
            </Link>
            <Link to="/login" style={{
              textDecoration: 'none',
              color: '#d97706',
              fontWeight: '700',
              padding: '10px 24px',
              borderRadius: '12px',
              background: '#fff7ed',
              border: '1px solid #fed7aa',
              transition: 'all 0.2s'
            }}>
              Login
            </Link>
          </div>
        </div>
      </motion.header>

      <div style={{ maxWidth: '1000px', margin: '40px auto', padding: '0 20px', position: 'relative', zIndex: 5 }}>
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.5 }}
          style={{
            background: '#fff7ed', // Cream tone
            borderRadius: '32px',
            padding: '48px',
            boxShadow: '0 20px 60px rgba(0, 0, 0, 0.05)',
            border: '1px solid #E6B325', // Wolaita Gold border
            position: 'relative',
            overflow: 'hidden'
          }}
        >
          {/* Card Top Pattern */}
          <div style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: '12px',
            backgroundImage: 'url("/wolaita-pattern.png")',
            backgroundRepeat: 'repeat-x',
            backgroundSize: 'contain',
            backgroundColor: '#E6B325', // Decoration color
            opacity: 0.9,
            zIndex: 1
          }}></div>

          {/* Card Bottom Pattern */}
          <div style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            height: '12px',
            backgroundImage: 'url("/wolaita-pattern.png")',
            backgroundRepeat: 'repeat-x',
            backgroundSize: 'contain',
            backgroundColor: '#E6B325', // Decoration color
            opacity: 0.9,
            zIndex: 1
          }}></div>

          {/* Decorative Circle */}
          <div style={{
            position: 'absolute',
            top: '-100px',
            right: '-100px',
            width: '300px',
            height: '300px',
            background: 'radial-gradient(circle, rgba(245, 158, 11, 0.1) 0%, transparent 70%)',
            borderRadius: '50%'
          }}></div>

          <div style={{ textAlign: 'center', marginBottom: '48px', position: 'relative' }}>
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 200, delay: 0.2 }}
              style={{
                width: '80px',
                height: '80px',
                background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                borderRadius: '24px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '2.5rem',
                margin: '0 auto 24px',
                boxShadow: '0 10px 25px rgba(245, 158, 11, 0.3)',
                color: 'white'
              }}
            >
              ✍️
            </motion.div>
            <h2 style={{ fontSize: '2.5rem', fontWeight: '800', color: '#1e293b', marginBottom: '16px', letterSpacing: '-1px' }}>
              Join Our Network
            </h2>
            <p style={{ fontSize: '1.1rem', color: '#64748b', maxWidth: '600px', margin: '0 auto', lineHeight: '1.6' }}>
              Register as a verified bidder to access exclusive tender opportunities at Wolaita Sodo University.
            </p>
          </div>

          {submitStatus.message && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              style={{
                padding: '20px',
                borderRadius: '16px',
                marginBottom: '32px',
                background: submitStatus.type === 'success' ? '#fff1f2' : '#fef2f2', // Reddish background as requested
                border: `1px solid ${submitStatus.type === 'success' ? '#e11d48' : '#ef4444'}`, // Red border
                color: '#991b1b', // Dark red text
                textAlign: 'center',
                fontWeight: '600',
                fontSize: '1.1rem',
                boxShadow: '0 4px 12px rgba(225, 29, 72, 0.1)'
              }}
            >
              {submitStatus.message}
              {submitStatus.type === 'success' && (
                <div style={{ marginTop: '16px' }}>
                  <Link to="/login" style={{
                    color: '#e11d48',
                    textDecoration: 'underline',
                    fontWeight: '700'
                  }}>
                    Go to Login Page
                  </Link>
                </div>
              )}
            </motion.div>
          )}

          <form onSubmit={handleSubmit}>
            {/* Section 1: Company Info */}
            <div style={{ marginBottom: '40px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
                <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: '#fff7ed', color: '#d97706', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' }}>1</div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: '700', color: '#1e293b', margin: 0 }}>Company Details</h3>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '24px' }}>
                <InputField
                  label="Company Name"
                  name="companyName"
                  value={formData.companyName}
                  onChange={handleChange}
                  error={errors.companyName}
                  placeholder="e.g. Wolaita Construction PLC"
                  icon="🏢"
                />
                <InputField
                  label="Contact Person"
                  name="contactPerson"
                  value={formData.contactPerson}
                  onChange={handleChange}
                  error={errors.contactPerson}
                  placeholder="Full Name"
                  icon="👤"
                />
                <InputField
                  label="Email Address"
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleChange}
                  error={errors.email}
                  placeholder="official@company.com"
                  icon="✉️"
                />
                <InputField
                  label="Phone Number"
                  name="phone"
                  type="tel"
                  value={formData.phone}
                  onChange={handleChange}
                  error={errors.phone}
                  placeholder="+251..."
                  icon="📱"
                />
                <InputField
                  label="Website (Optional)"
                  name="website"
                  value={formData.website}
                  onChange={handleChange}
                  error={errors.website}
                  placeholder="https://www.company.com"
                  icon="🌐"
                />
                <div style={{ gridColumn: '1 / -1' }}>
                  <label style={{ fontSize: '0.9rem', fontWeight: '600', color: '#475569', display: 'block', marginBottom: '8px' }}>Company Registration Certificate (PDF/Image) *</label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type="file"
                      name="registrationCertificate"
                      onChange={(e) => setFormData(prev => ({ ...prev, registrationCertificate: e.target.files[0] }))}
                      accept=".pdf,.jpg,.jpeg,.png"
                      style={{
                        width: '100%',
                        padding: '14px 16px',
                        paddingLeft: '44px',
                        borderRadius: '12px',
                        border: `1px solid ${errors.registrationCertificate ? '#ef4444' : '#e2e8f0'}`,
                        background: '#f8fafc',
                        fontSize: '0.95rem',
                        outline: 'none',
                        cursor: 'pointer',
                        boxSizing: 'border-box'
                      }}
                    />
                    <span style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', fontSize: '1.1rem' }}>📄</span>
                  </div>
                  {errors.registrationCertificate && <span style={{ color: '#ef4444', fontSize: '0.8rem', marginTop: '4px', display: 'block' }}>{errors.registrationCertificate}</span>}
                </div>

                <div style={{ gridColumn: '1 / -1' }}>
                  <label style={{ fontSize: '0.9rem', fontWeight: '600', color: '#475569', display: 'block', marginBottom: '8px' }}>Company Description</label>
                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    placeholder="Tell us about your company..."
                    style={{
                      width: '100%',
                      padding: '14px 16px',
                      borderRadius: '12px',
                      border: '1px solid #e2e8f0',
                      background: '#f8fafc',
                      fontSize: '0.95rem',
                      outline: 'none',
                      minHeight: '100px',
                      resize: 'vertical',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Section 2: Location */}
            <div style={{ marginBottom: '40px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
                <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: '#fff7ed', color: '#d97706', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' }}>2</div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: '700', color: '#1e293b', margin: 0 }}>Location & Address</h3>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '24px' }}>
                <InputField
                  label="Street Address"
                  name="address"
                  value={formData.address}
                  onChange={handleChange}
                  error={errors.address}
                  placeholder="Kebele / Street"
                  icon="📍"
                />
                <InputField
                  label="City"
                  name="city"
                  value={formData.city}
                  onChange={handleChange}
                  error={errors.city}
                  placeholder="City Name"
                  icon="🏙️"
                />

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <label style={{ fontSize: '0.9rem', fontWeight: '600', color: '#475569' }}>Region *</label>
                  <div style={{ position: 'relative' }}>
                    <select
                      name="region"
                      value={formData.region}
                      onChange={handleChange}
                      style={{
                        width: '100%',
                        padding: '14px 16px',
                        paddingLeft: '44px',
                        borderRadius: '12px',
                        border: `1px solid ${errors.region ? '#ef4444' : '#e2e8f0'}`,
                        background: '#f8fafc',
                        fontSize: '0.95rem',
                        outline: 'none',
                        appearance: 'none',
                        cursor: 'pointer'
                      }}
                    >
                      <option value="">Select Region</option>
                      <optgroup label="Regional States">
                        <option value="Afar">Afar</option>
                        <option value="Amhara">Amhara</option>
                        <option value="Benishangul-Gumuz">Benishangul-Gumuz</option>
                        <option value="Central Ethiopia Regional State">Central Ethiopia Regional State</option>
                        <option value="Gambela">Gambela</option>
                        <option value="Harari">Harari</option>
                        <option value="Oromia">Oromia</option>
                        <option value="Sidama">Sidama</option>
                        <option value="Somali">Somali</option>
                        <option value="South Ethiopia Regional State">South Ethiopia Regional State</option>
                        <option value="Southwest Ethiopia Peoples' Region">Southwest Ethiopia Peoples' Region</option>
                        <option value="Tigray">Tigray</option>
                      </optgroup>
                      <optgroup label="Chartered City Administrations">
                        <option value="Addis Ababa">Addis Ababa</option>
                        <option value="Dire Dawa">Dire Dawa</option>
                      </optgroup>
                    </select>
                    <span style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', fontSize: '1.1rem' }}>🌍</span>
                    <span style={{ position: 'absolute', right: '16px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: '#94a3b8' }}>▼</span>
                  </div>
                  {errors.region && <span style={{ color: '#ef4444', fontSize: '0.8rem' }}>{errors.region}</span>}
                </div>
              </div>
            </div>

            {/* Section 3: Security */}
            <div style={{ marginBottom: '40px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
                <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: '#fff7ed', color: '#d97706', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' }}>3</div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: '700', color: '#1e293b', margin: 0 }}>Security</h3>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '24px' }}>
                <InputField
                  label="Password"
                  name="password"
                  type="password"
                  value={formData.password}
                  onChange={handleChange}
                  error={errors.password}
                  placeholder="Min. 8 characters"
                  icon="🔒"
                />
                <InputField
                  label="Confirm Password"
                  name="confirmPassword"
                  type="password"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  error={errors.confirmPassword}
                  placeholder="Re-enter password"
                  icon="🔐"
                />
              </div>
            </div>

            <motion.button
              whileHover={{ scale: 1.02, boxShadow: '0 10px 25px rgba(245, 158, 11, 0.4)' }}
              whileTap={{ scale: 0.98 }}
              type="submit"
              disabled={loading}
              style={{
                width: '100%',
                padding: '18px',
                background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                color: 'white',
                border: 'none',
                borderRadius: '16px',
                fontSize: '1.1rem',
                fontWeight: '700',
                cursor: loading ? 'not-allowed' : 'pointer',
                boxShadow: '0 4px 12px rgba(245, 158, 11, 0.3)',
                transition: 'all 0.3s ease'
              }}
            >
              {loading ? 'Processing...' : '✨ Create Account'}
            </motion.button>

            <p style={{ textAlign: 'center', marginTop: '24px', color: '#64748b' }}>
              Already have an account? <Link to="/login" style={{ color: '#d97706', fontWeight: '600', textDecoration: 'none' }}>Sign In</Link>
            </p>
          </form>
        </motion.div>
      </div>


    </div>
  );
};

// Reusable Input Component
const InputField = ({ label, name, type = "text", value, onChange, error, placeholder, icon }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
    <label style={{ fontSize: '0.9rem', fontWeight: '600', color: '#475569' }}>{label} *</label>
    <div style={{ position: 'relative' }}>
      <input
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        style={{
          width: '100%',
          padding: '14px 16px',
          paddingLeft: '44px',
          borderRadius: '12px',
          border: `1px solid ${error ? '#ef4444' : '#e2e8f0'}`,
          background: '#f8fafc',
          fontSize: '0.95rem',
          outline: 'none',
          transition: 'all 0.2s',
          boxSizing: 'border-box'
        }}
        onFocus={(e) => {
          e.target.style.borderColor = '#f59e0b';
          e.target.style.background = 'white';
          e.target.style.boxShadow = '0 0 0 4px rgba(245, 158, 11, 0.1)';
        }}
        onBlur={(e) => {
          e.target.style.borderColor = error ? '#ef4444' : '#e2e8f0';
          e.target.style.background = '#f8fafc';
          e.target.style.boxShadow = 'none';
        }}
      />
      <span style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', fontSize: '1.1rem' }}>{icon}</span>
    </div>
    {error && <span style={{ color: '#ef4444', fontSize: '0.8rem' }}>{error}</span>}
  </div>
);

export default BidderRegistration;

