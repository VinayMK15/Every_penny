# EveryPenny 💰

A comprehensive Personal Expense Tracker Application built with the MERN stack (MongoDB, Express, React, Node.js).

## ✨ Features

- **Dashboard**: Real-time overview of income, expenses, and balance.
- **Transactions**: Easy logging of daily expenses and income.
- **Recurring Payments**: Automated tracking for subscriptions and bills.
- **Budgets**: Set monthly limits and track progress.
- **Analytics**: Visual reports on spending habits and trends.
- **Authentication**: Secure user accounts.

---

## 🚀 Getting Started From Scratch

Follow these instructions to set up the project on your local machine.

### 1. Prerequisites

Ensure you have the following installed:
- [Node.js](https://nodejs.org/) (v16 or higher recommended)
- [MongoDB](https://www.mongodb.com/try/download/community) (running locally) OR a MongoDB Atlas connection string.

### 2. Installation

Open your terminal and run the following commands to install dependencies for both the backend and frontend.

#### Root Directory (Orchestration)
```bash
# In the project root (Every_penny)
npm install
```

#### Backend Setup
```bash
cd server
npm install
```

#### Frontend Setup
```bash
cd ../client
npm install
```

### 3. Environment Configuration

You must configure the environment variables for the backend server.

1. Create a file named `.env` in the `server` directory (`Every_penny/server/.env`).
2. Add the following content (adjust values as needed):

```ini
# Server Port (Default: 5000)
PORT=5000

# MongoDB Connection String
# For local DB: mongodb://127.0.0.1:27017/expense_tracker
# For Atlas: mongodb+srv://<user>:<password>@cluster.mongodb.net/dbname
MONGO_URI=mongodb://127.0.0.1:27017/expense_tracker

# Security Secret (Change this to a strong random string)
JWT_SECRET=your_super_secret_key_change_this

# Worker Interval for Recurring Transactions (milliseconds)
# Default: 60000 (1 minute)
RECURRING_WORKER_INTERVAL_MS=60000
```

> **Note**: The client (Frontend) is configured to proxy API requests to `http://localhost:5005` by default in `vite.config.js`. If you change the `PORT` in `.env`, ensure you also update `client/vite.config.js` or set your `.env` PORT to **5005** to match the existing proxy config.
>
> **Recommended**: Set `PORT=5005` in your `.env` to avoid editing client config.

### 4. Running the Application

You can run both the client and server simultaneously from the root directory.

```bash
# In the project root (Every_penny)
npm run dev
```

This command uses `concurrently` to start:
- **Server**: http://localhost:5005 (API)
- **Client**: http://localhost:5173 (UI)

Access the application in your browser at: **http://localhost:5173**

---

## 🛠 Troubleshooting

**1. "Server name/Mongodb not found"**  
Ensure your MongoDB service is running locally (`mongod`), or your Atlas URI is correct.

**2. API Calls failing (404/Connection Refused)**  
Check that the Backend running port matches the proxy port in `client/vite.config.js`.
- If Server says "Running on port 5000" but Client proxy is "5005", they won't talk.
- Fix: Update `server/.env` to `PORT=5005`.

**3. "Vite" not found**  
Ensure you ran `npm install` inside the `client` folder.

## 📂 Project Structure

```
Every_penny/
├── client/                 # React Frontend
│   ├── src/
│   │   ├── components/     # Reusable UI components
│   │   ├── pages/          # Page views (Dashboard, Login, etc.)
│   │   ├── context/        # Global state (Theme, etc.)
│   │   └── services/       # API integration
│   └── vite.config.js      # Vite Configuration
│
├── server/                 # Express Backend
│   ├── src/
│   │   ├── models/         # Mongoose Schemas
│   │   ├── routes/         # API Endpoints
│   │   └── jobs/           # Background workers (Recurring logic)
│   └── .env                # Env variables (CREATE THIS)
│
└── package.json            # Root scripts
```