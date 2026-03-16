import { Schema, model } from 'mongoose';

const paymentSchema = new Schema({
  paymentId: {
    type: String,
    required: true,
    unique: true
  },
  clientId: {
    type: Schema.Types.ObjectId,
    ref: 'Client',
    required: false
  },
  clientName: {
    type: String,
    required: true
  },
  packageId: {
    type: Schema.Types.ObjectId,
    ref: 'Package'
  },
  packageName: {
    type: String
  },
  amount: {
    type: Number,
    required: true,
    min: 0
  },
  currency: {
    type: String,
    default: 'LKR'
  },
  paymentDate: {
    type: Date,
    required: true,
    default: Date.now
  },
  dueDate: {
    type: Date
  },
  paymentMethod: {
    type: String,
    enum: ['Cash', 'Bank Transfer', 'Credit Card', 'Cheque', 'Other'],
    required: true
  },
  paymentStatus: {
    type: String,
    enum: ['Paid', 'Pending', 'Overdue', 'Partially Paid'],
    default: 'Pending'
  },
  transactionReference: {
    type: String
  },
  description: {
    type: String
  },
  invoiceNumber: {
    type: String,
    unique: true
  },
  taxAmount: {
    type: Number,
    default: 0
  },
  discountAmount: {
    type: Number,
    default: 0
  },
  totalAmount: {
    type: Number,
    required: false
  },
  recordedBy: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: false
  },
  notes: {
    type: String
  },
  attachments: [{
    fileName: String,
    fileUrl: String,
    uploadedAt: Date
  }],
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Generate invoice number before saving
paymentSchema.pre('save', async function() {
  if (!this.invoiceNumber) {
    const date = new Date();
    const year = date.getFullYear().toString().slice(-2);
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const count = await this.constructor.countDocuments();
    this.invoiceNumber = `INV-${year}${month}-${(count + 1).toString().padStart(4, '0')}`;
  }
  
  // Calculate total amount
  this.totalAmount = this.amount + (this.taxAmount || 0) - (this.discountAmount || 0);
  
  this.updatedAt = Date.now();
});

export default model('Payment', paymentSchema);