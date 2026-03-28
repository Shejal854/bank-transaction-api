const Account = require('../models/Account');

// @desc    Get all accounts for logged-in user
// @route   GET /api/accounts
// @access  Private
const getMyAccounts = async (req, res, next) => {
  try {
    const accounts = await Account.find({ user: req.user._id, isActive: true });
    res.json({ success: true, count: accounts.length, accounts });
  } catch (error) {
    next(error);
  }
};

// @desc    Get a single account by ID
// @route   GET /api/accounts/:id
// @access  Private
const getAccount = async (req, res, next) => {
  try {
    const account = await Account.findOne({ _id: req.params.id, user: req.user._id });
    if (!account) {
      return res.status(404).json({ success: false, message: 'Account not found' });
    }
    res.json({ success: true, account });
  } catch (error) {
    next(error);
  }
};

// @desc    Create an additional account
// @route   POST /api/accounts
// @access  Private
const createAccount = async (req, res, next) => {
  try {
    const { accountType, currency } = req.body;
    const account = await Account.create({
      user: req.user._id,
      accountType: accountType || 'savings',
      currency: currency || 'INR',
    });
    res.status(201).json({ success: true, message: 'Account created', account });
  } catch (error) {
    next(error);
  }
};

module.exports = { getMyAccounts, getAccount, createAccount };
