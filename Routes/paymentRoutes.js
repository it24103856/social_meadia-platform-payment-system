import { Router } from 'express';
const router = Router();
import paymentController from '../Controllers/paymentController.js';
const {
    getPayments, getPaymentById, createPayment, updatePayment, deletePayment, getRevenueDashboard, getRevenueReport
} = paymentController;

// Auth middleware (you need to create this)
import { protect, authorize } from '../middleware/auth.js';

// Public routes (with protection)
router.use(protect);

// GET routes
router.get('/get', protect, getPayments);
router.get('/revenue/dashboard', getRevenueDashboard);
router.get('/revenue/report', authorize('Admin', 'Manager'), getRevenueReport);
router.get('/:id', getPaymentById);

// POST routes (Admin/Manager only) authorize('Admin', 'Manager'),
router.post('/create',  createPayment);
router.post('/', createPayment);

// PUT routes (Admin/Manager only)
router.put('/:id', authorize('Admin', 'Manager'), updatePayment);

// DELETE routes (Admin only)
router.delete('/:id', authorize('Admin'), deletePayment);

export default router;