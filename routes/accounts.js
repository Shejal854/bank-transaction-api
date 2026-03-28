const express = require('express');
const { getMyAccounts, getAccount, createAccount } = require('../controllers/accountController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect); // All account routes require auth

router.get('/', getMyAccounts);
router.get('/:id', getAccount);
router.post('/', createAccount);

module.exports = router;
