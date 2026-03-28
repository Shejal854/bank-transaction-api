const mongoose = require('mongoose');
const { validationResult } = require('express-validator');
const Transaction = require('../models/Transaction');
const Account = require('../models/Account');

// ─── Helper ────────────────────────────────────────────────────────────────

const findOwnedAccount = async (accountId, userId) => {
  const account = await Account.findOne({ _id: accountId, user: userId, isActive: true });
  if (!account) throw { statusCode: 404, message: 'Account not found or not accessible' };
  return account;
};

// ─── Deposit ───────────────────────────────────────────────────────────────

// @desc    Deposit money into an account
// @route   POST /api/transactions/deposit
// @access  Private
const deposit = async (req, res, next) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ success: false, errors: errors.array() });

    const { accountId, amount, description } = req.body;

    const account = await findOwnedAccount(accountId, req.user._id);

    // Update balance atomically
    account.balance = parseFloat((account.balance + amount).toFixed(2));
    await account.save({ session });

    const transaction = await Transaction.create(
      [
        {
          type: 'deposit',
          amount,
          toAccount: account._id,
          balanceAfter: account.balance,
          description: description || 'Deposit',
          status: 'completed',
        },
      ],
      { session }
    );

    await session.commitTransaction();
    session.endSession();

    res.status(201).json({
      success: true,
      message: `₹${amount} deposited successfully`,
      transaction: transaction[0],
      newBalance: account.balance,
    });
  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    next(error);
  }
};

// ─── Withdrawal ────────────────────────────────────────────────────────────

// @desc    Withdraw money from an account
// @route   POST /api/transactions/withdraw
// @access  Private
const withdraw = async (req, res, next) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ success: false, errors: errors.array() });

    const { accountId, amount, description } = req.body;

    const account = await findOwnedAccount(accountId, req.user._id);

    if (account.balance < amount) {
      await session.abortTransaction();
      session.endSession();
      return res.status(400).json({
        success: false,
        message: `Insufficient funds. Available balance: ₹${account.balance}`,
      });
    }

    account.balance = parseFloat((account.balance - amount).toFixed(2));
    await account.save({ session });

    const transaction = await Transaction.create(
      [
        {
          type: 'withdrawal',
          amount,
          fromAccount: account._id,
          balanceAfter: account.balance,
          description: description || 'Withdrawal',
          status: 'completed',
        },
      ],
      { session }
    );

    await session.commitTransaction();
    session.endSession();

    res.status(201).json({
      success: true,
      message: `₹${amount} withdrawn successfully`,
      transaction: transaction[0],
      newBalance: account.balance,
    });
  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    next(error);
  }
};

// ─── Transfer ──────────────────────────────────────────────────────────────

// @desc    Transfer money between accounts
// @route   POST /api/transactions/transfer
// @access  Private
const transfer = async (req, res, next) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ success: false, errors: errors.array() });

    const { fromAccountId, toAccountNumber, amount, description } = req.body;

    if (fromAccountId === toAccountNumber) {
      return res.status(400).json({ success: false, message: 'Cannot transfer to the same account' });
    }

    // Sender must be owned by current user
    const fromAccount = await findOwnedAccount(fromAccountId, req.user._id);

    // Recipient looked up by account number (anyone in the system)
    const toAccount = await Account.findOne({ accountNumber: toAccountNumber, isActive: true }).session(session);
    if (!toAccount) {
      await session.abortTransaction();
      session.endSession();
      return res.status(404).json({ success: false, message: 'Recipient account not found' });
    }

    if (fromAccount.balance < amount) {
      await session.abortTransaction();
      session.endSession();
      return res.status(400).json({
        success: false,
        message: `Insufficient funds. Available balance: ₹${fromAccount.balance}`,
      });
    }

    fromAccount.balance = parseFloat((fromAccount.balance - amount).toFixed(2));
    toAccount.balance = parseFloat((toAccount.balance + amount).toFixed(2));

    await fromAccount.save({ session });
    await toAccount.save({ session });

    const transaction = await Transaction.create(
      [
        {
          type: 'transfer',
          amount,
          fromAccount: fromAccount._id,
          toAccount: toAccount._id,
          balanceAfter: fromAccount.balance,
          description: description || `Transfer to ${toAccountNumber}`,
          status: 'completed',
        },
      ],
      { session }
    );

    await session.commitTransaction();
    session.endSession();

    res.status(201).json({
      success: true,
      message: `₹${amount} transferred successfully to account ${toAccountNumber}`,
      transaction: transaction[0],
      newBalance: fromAccount.balance,
    });
  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    next(error);
  }
};

// ─── Transaction History ───────────────────────────────────────────────────

// @desc    Get transaction history for an account
// @route   GET /api/transactions/:accountId
// @access  Private
const getTransactionHistory = async (req, res, next) => {
  try {
    const { accountId } = req.params;
    const { page = 1, limit = 10, type, startDate, endDate } = req.query;

    // Verify account belongs to user
    await findOwnedAccount(accountId, req.user._id);

    // Build filter
    const filter = {
      $or: [{ fromAccount: accountId }, { toAccount: accountId }],
    };
    if (type) filter.type = type;
    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) filter.createdAt.$gte = new Date(startDate);
      if (endDate) filter.createdAt.$lte = new Date(endDate);
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await Transaction.countDocuments(filter);

    const transactions = await Transaction.find(filter)
      .populate('fromAccount', 'accountNumber accountType')
      .populate('toAccount', 'accountNumber accountType')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    res.json({
      success: true,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      transactions,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get a single transaction by reference
// @route   GET /api/transactions/detail/:reference
// @access  Private
const getTransactionByReference = async (req, res, next) => {
  try {
    const transaction = await Transaction.findOne({ reference: req.params.reference })
      .populate('fromAccount', 'accountNumber accountType user')
      .populate('toAccount', 'accountNumber accountType user');

    if (!transaction) {
      return res.status(404).json({ success: false, message: 'Transaction not found' });
    }

    // Ensure the user owns at least one of the accounts
    const userId = req.user._id.toString();
    const fromUser = transaction.fromAccount?.user?.toString();
    const toUser = transaction.toAccount?.user?.toString();

    if (fromUser !== userId && toUser !== userId) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    res.json({ success: true, transaction });
  } catch (error) {
    next(error);
  }
};

module.exports = { deposit, withdraw, transfer, getTransactionHistory, getTransactionByReference };
