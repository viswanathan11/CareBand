const express = require('express');
const cors = require('cors');
const env = require('./config/environment');
const { errorHandler } = require('./middleware/errorHandler');

const authRoutes = require('./modules/auth/auth.routes');
const usersRoutes = require('./modules/users/users.routes');
const devicesRoutes = require('./modules/devices/devices.routes');
const monitoringRoutes = require('./modules/monitoring/monitoring.routes');
const vitalsRoutes = require('./modules/vitals/vitals.routes');
const locationsRoutes = require('./modules/locations/locations.routes');
const contactsRoutes = require('./modules/contacts/contacts.routes');
const alertsRoutes = require('./modules/alerts/alerts.routes');
const ambulanceRoutes = require('./modules/ambulance/ambulance.routes');

const app = express();

function parseCorsOrigins(originConfig) {
  if (!originConfig) return '*';
  const origins = originConfig
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  return origins.length <= 1 ? (origins[0] || '*') : origins;
}

app.use(
  cors({
    origin: parseCorsOrigins(env.CORS_ORIGIN),
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));

app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'careband-backend',
    environment: env.NODE_ENV,
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', usersRoutes);
app.use('/api/v1/devices', devicesRoutes);
app.use('/api/v1/monitoring', monitoringRoutes);
app.use('/api/v1/vitals', vitalsRoutes);
app.use('/api/v1/location', locationsRoutes);
app.use('/api/v1/contacts', contactsRoutes);
app.use('/api/v1/alerts', alertsRoutes);
app.use('/api/v1/ambulance', ambulanceRoutes);

app.use((req, res) => {
  res.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: `Route ${req.method} ${req.originalUrl} not found`,
    },
  });
});

app.use(errorHandler);

module.exports = app;
