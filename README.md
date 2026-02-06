# EveryPenny 💰

A comprehensive Personal Expense Tracker Application built with the MERN stack (MongoDB, Express, React, Node.js).

![Project Banner](https://via.placeholder.com/1200x400.png?text=EveryPenny+Dashboard)

## ✨ Features

- **Dashboard**: Real-time overview of income, expenses, and balance.
- **Transactions Management**:
    - 📝 Log daily income & expenses.
    - 🔍 **Live Search**: Instantly find transactions as you type (debounced).
    - ⌨️ **Keyboard Support**: Press 'Enter' to apply filters quickly.
- **Recurring Payments**: Automated tracking for subscriptions and bills.
- **Budgets**: Set monthly limits and track progress visually.
- **Analytics**: Beautiful charts reporting your spending habits.
- **Authentication**: Secure user accounts with **Auto-Logout** on session expiry.
- **Data Persistence**: Robust MongoDB storage with automatic data seeding.

---

## 🚀 Getting Started

Follow these instructions to set up the project on your local machine.

### 1. Prerequisites

- [Node.js](https://nodejs.org/) (v16+ recommended)
- [MongoDB](https://www.mongodb.com/try/download/community) (running locally) OR a MongoDB Atlas connection string.

### 2. Installation

Open your terminal and run the following commands to install dependencies for the root, backend, and frontend.

```bash
# 1. Install Root Dependencies
npm install

# 2. Install Server Dependencies
cd server
npm install

# 3. Install Client Dependencies
cd ../client
npm install
```

### 3. Environment Configuration

You must configure the environment variables for the backend server.

1.  Create a file named `.env` in the `server` directory (`Every_penny/server/.env`).
2.  Add the following content:

```ini
# Server Port (Must match client proxy configuration)
PORT=5005

# MongoDB Connection String
# For local DB: mongodb://127.0.0.1:27017/every_penny
# For Atlas: mongodb+srv://<user>:<password>@cluster.mongodb.net/dbname
MONGO_URI=mongodb://127.0.0.1:27017/every_penny

# Security Secret (Change this to a strong random string)
JWT_SECRET=your_super_secret_key_change_this

# Worker Interval for Recurring Transactions (milliseconds - default 1 min)
RECURRING_WORKER_INTERVAL_MS=60000
```

> **Important**: The frontend is configured to communicate with the backend on port **5005**. Ensure `PORT=5005` is set in your `.env`.

### 4. Running the Application

You can run both the client and server simultaneously from the project root.

```bash
# In the project root (Every_penny)
npm run dev
```

This will start:
- **Server**: [http://localhost:5005](http://localhost:5005)
- **Client**: [http://localhost:5173](http://localhost:5173)

Open [http://localhost:5173](http://localhost:5173) in your browser to start tracking! 🚀

---

## 📂 Project Structure

```
Every_penny/
├── client/                 # React Frontend (Vite)
│   ├── src/
│   │   ├── components/     # Reusable UI components
│   │   ├── pages/          # Page views (Dashboard, Transactions, etc.)
│   │   ├── context/        # Global state (Auth, Theme)
│   │   └── services/       # API integration (Axios with Interceptors)
│   └── vite.config.js      # Vite Configuration (Proxy setup)
│
├── server/                 # Express Backend
│   ├── src/
│   │   ├── models/         # Mongoose Schemas (User, Transaction, etc.)
│   │   ├── routes/         # API Endpoints
│   │   └── jobs/           # Background workers (Recurring logic)
│   └── .env                # Environment variables
│
└── package.json            # Root scripts (Concurrently)
```

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.
