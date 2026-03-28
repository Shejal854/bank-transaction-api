const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['deposit', 'withdrawal', 'transfer'],
      required: true,
    },
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: [0.01, 'Amount must be greater than 0'],
    },
    fromAccount: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Account',
      default: null, // null for deposits
    },
    toAccount: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Account',
      default: null, // null for withdrawals
    },
    balanceAfter: {
      type: Number, // balance of the initiating account after transaction
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    status: {
      type: String,
      enum: ['pending', 'completed', 'failed', 'reversed'],
      default: 'completed',
    },
    reference: {
      type: String,
      unique: true,
    },
  },
  { timestamps: true }
);

// Auto-generate transaction reference
transactionSchema.pre('save', function (next) {
  if (!this.isNew) return next();
  const ts = Date.now().toString(36).toUpperCase();
  const rand = Math.random().toString(36).substring(2, 7).toUpperCase();
  this.reference = `TXN-${ts}-${rand}`;
  next();
});

module.exports = mongoose.model('Transaction', transactionSchema);
