'use strict';

require('dotenv').config({ path: require('path').resolve(__dirname, '.env') });

const express = require('express');
const { sequelize } = require('./src/models');

const authRoutes = require('./src/routes/authRoutes');
const contactRoutes = require('./src/routes/contactRoutes');
const invoiceRoutes = require('./src/routes/invoiceRoutes');
const webhookRoutes = require('./src/routes/webhookRoutes');

const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: 'http://localhost:5173' }));

app.use('/api/webhook', webhookRoutes);

app.use(express.json());

app.use('/', authRoutes);
app.use('/api/contacts', contactRoutes);
app.use('/api/invoices', invoiceRoutes);

sequelize.authenticate()
  .then(() => {
    console.log('Database connected.');
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  })
  .catch((err) => {
    console.error('Unable to connect to the database:', err);
    process.exit(1);
  });
