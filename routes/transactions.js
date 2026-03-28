const express = require('express');
const { body } = require('express-validator');
const {
  deposit,
  withdraw,
  transfer,
  getTransactionHistory,
  getTransactionByReference,
} = require('../controllers/transactionController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect); // All transaction routes require auth

const amountValidation = body('amount')
  .isFloat({ min: 0.01 })
  .withMessage('Amount must be a positive number greater than 0');

router.post(
  '/deposit',
  [body('accountId').notEmpty().withMessage('Account ID is required'), amountValidation],
  deposit
);

router.post(
  '/withdraw',
  [body('accountId').notEmpty().withMessage('Account ID is required'), amountValidation],
  withdraw
);

router.post(
  '/transfer',
  [
    body('fromAccountId').notEmpty().withMessage('Source account ID is required'),
    body('toAccountNumber').notEmpty().withMessage('Recipient account number is required'),
    amountValidation,
  ],
  transfer
);

router.get('/detail/:reference', getTransactionByReference);
router.get('/:accountId', getTransactionHistory);

module.exports = router;
