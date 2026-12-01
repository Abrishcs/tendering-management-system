const DEFAULT_ORIGINS = [
  'http://localhost:3000',
  'http://localhost:5173',
  'http://10.0.2.2:5000',
];

function getAllowedOrigins() {
  const envOrigins = (process.env.CORS_ORIGINS || '')
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  const frontendUrl = process.env.FRONTEND_URL
    ? [process.env.FRONTEND_URL.trim().replace(/\/+$/, '')]
    : [];

  return Array.from(new Set([...DEFAULT_ORIGINS, ...frontendUrl, ...envOrigins]));
}

function corsOriginValidator(origin, callback) {
  // Allow mobile apps, curl, or same-origin requests with no Origin header
  if (!origin) return callback(null, true);
  const allowed = getAllowedOrigins();
  if (allowed.includes(origin) || allowed.includes('*')) {
    return callback(null, true);
  }
  return callback(new Error(`CORS policy blocked origin: ${origin}`));
}

module.exports = {
  getAllowedOrigins,
  corsOriginValidator,
};

