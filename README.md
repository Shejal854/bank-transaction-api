# Bank Transaction API

A production-ready RESTful API for core banking operations built with **Node.js**, **Express**, and **MongoDB**. Features JWT authentication, atomic transfers using MongoDB sessions, and full transaction history.

---

## Features

- **JWT Authentication** — Secure register & login with hashed passwords (bcrypt)
- **Deposit & Withdrawal** — Credit/debit operations with balance tracking
- **Atomic Transfers** — Account-to-account transfers using MongoDB transactions (auto-rollback on failure)
- **Transaction History** — Paginated history with filters by type, date range
- **Transaction Reference** — Unique reference ID per transaction for traceability
- **Multi-Account Support** — Users can hold savings, checking, or business accounts
- **Input Validation** — Request validation with `express-validator`
- **Error Handling** — Centralized error handler for consistent API responses

---

## Tech Stack

| Layer       | Technology               |
|-------------|--------------------------|
| Runtime     | Node.js                  |
| Framework   | Express.js               |
| Database    | MongoDB + Mongoose ODM   |
| Auth        | JWT + bcryptjs           |
| Validation  | express-validator        |

---

## Project Structure

```
bank-transaction-api/
├── config/                
├── controllers/  
├── middleware/
├── models/
├── routes/
├── .env.example
├── package.json
└── server.js
```

---

## Getting Started

### Prerequisites
- Node.js v16+
- MongoDB (local or [MongoDB Atlas](https://www.mongodb.com/atlas))

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/your-username/bank-transaction-api.git
cd bank-transaction-api

# 2. Install dependencies
npm install

# 3. Set up environment variables
cp .env.example .env
# Edit .env with your MongoDB URI and JWT secret

# 4. Start the server
npm run dev        # Development (nodemon)
npm start          # Production
```

---

## Environment Variables

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/bank_db
JWT_SECRET=your_super_secret_key_here
JWT_EXPIRE=7d
```

---

## API Reference

### Authentication


- POST `/api/auth/register` – Create a new user and account
- POST `/api/auth/login` – Authenticate user and return token
- GET `/api/auth/me` – Get current user details
### Accounts
- GET `/api/accounts` – Fetch all user accounts
- GET `/api/accounts/:id` – Fetch a specific account
- POST `/api/accounts` – Create a new account
### Transactions
- POST `/api/transactions/deposit` – Add funds to an account
- POST `/api/transactions/withdraw` – Withdraw funds
- POST `/api/transactions/transfer` – Transfer funds between accounts
- GET `/api/transactions/:accountId` – Fetch transaction history
- GET `/api/transactions/detail/:reference` – Fetch transaction by reference
---

## Example Requests

### Register
```http
POST /api/auth/register
Content-Type: application/json

{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "secret123",
  "accountType": "savings"
}
```

### Deposit
```http
POST /api/transactions/deposit
Authorization: Bearer <token>
Content-Type: application/json

{
  "accountId": "64f1a2b3c4d5e6f7a8b9c0d1",
  "amount": 5000,
  "description": "Salary credit"
}
```

### Transfer
```http
POST /api/transactions/transfer
Authorization: Bearer <token>
Content-Type: application/json

{
  "fromAccountId": "64f1a2b3c4d5e6f7a8b9c0d1",
  "toAccountNumber": "123456789012",
  "amount": 1000,
  "description": "Rent payment"
}
```

### Get Transaction History (with filters)
```http
GET /api/transactions/:accountId?page=1&limit=10&type=transfer&startDate=2024-01-01
Authorization: Bearer <token>
```

---

## Security Highlights

- Passwords hashed with **bcrypt** (12 salt rounds)
- Routes protected with **JWT Bearer token** middleware
- Users can only access **their own accounts**
- Transfer recipient validated to exist before any debit
- All transfers wrapped in **MongoDB sessions** — fully atomic, auto-rollback on failure

---

## License

MIT — free to use and modify.
