const express = require('express');
const cors = require('cors');
const routes = require('./routes');

const app = express();

// Middlewares
app.use(cors({
  origin: [
    "http://localhost:5173", 
    "http://127.0.0.1:5173",
    "http://192.168.1.48:5173", 
    "https://sdrs.xtown.in", 
    "https://sdrs1xtownin.vercel.app"
  ],
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/v1', routes);

// Base route
app.get('/', (req, res) => {
  res.send('Minimal Backend API is running...');
});

module.exports = app;
