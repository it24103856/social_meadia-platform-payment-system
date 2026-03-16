import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import './models/Client.js';
import paymentRoutes from './Routes/paymentRoutes.js';
import './models/User.js';
import mongoose from 'mongoose';

mongoose.connect('mongodb://localhost:27017/Social_meadia').then(() => {
  console.log('MongoDB connected');
}).catch(err => {
  console.error('MongoDB connection error:', err);
}   
);

const app = express();

dotenv.config();

app.use(cors());
app.use(express.json());
app.use('/api/payments', paymentRoutes);

const PORT = 5000;
app.listen(PORT, () => {
    console.log(`🚀 Server is running on http://localhost:${PORT}`);
});