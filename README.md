# Xero Invoice Integration

A full-stack app that syncs invoices and contacts between a local MySQL database and Xero via the Xero API and webhooks.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Node.js, Express 5, Sequelize 6 |
| Database | MySQL |
| Frontend | React 19, Vite, Axios |
| Xero | xero-node SDK, OAuth 2.0 |
| Tunnel | ngrok (for local webhook delivery) |

## Prerequisites

- Node.js 18+
- MySQL running locally
- A Xero developer app (OAuth 2.0) at [developer.xero.com](https://developer.xero.com)
- ngrok (for webhook testing)

## Project Structure

```
xero-invoice/
├── backend/
│   ├── src/
│   │   ├── config/         # Sequelize DB config
│   │   ├── controller/     # Route handlers
│   │   ├── migrations/     # DB schema migrations
│   │   ├── models/         # Sequelize models
│   │   ├── routes/         # Express routers
│   │   └── workers/        # Xero API client
│   └── index.js
└── frontend/
    └── src/
        ├── components/     # React UI components
        └── api.js          # Axios API calls
```

## Setup

### 1. Environment variables

Create `backend/.env`:

```env
PORT=5000
SUBDOMAIN=https://<your-ngrok-subdomain>.ngrok-free.app

DB_HOST=127.0.0.1
DB_PORT=3306
DB_NAME=xero_invoice
DB_USER=root
DB_PASSWORD=

XERO_CLIENT_ID=
XERO_CLIENT_SECRET=
XERO_REDIRECT_URI=https://<your-ngrok-subdomain>.ngrok-free.app/callback
XERO_TENANT_ID=
XERO_WEBHOOK_KEY=
```

`XERO_ACCESS_TOKEN` and `XERO_REFRESH_TOKEN` are written automatically to `backend/tokens.json` after the OAuth flow completes — do not commit that file.

### 2. Database

```bash
mysql -u root -e "CREATE DATABASE xero_invoice;"
```

### 3. Install dependencies

```bash
cd backend && npm install
cd ../frontend && npm install
```

### 4. Run migrations

```bash
cd backend
npx sequelize-cli db:migrate
```

### 5. Start the app

Backend:
```bash
cd backend
npm start        # runs on PORT from .env (default 5000)
```

Frontend:
```bash
cd frontend
npm run dev      # runs on http://localhost:5173
```

### 6. Xero OAuth

1. Start ngrok: `ngrok http 5000`
2. Update `SUBDOMAIN` and `XERO_REDIRECT_URI` in `.env` with the ngrok URL
3. Visit `http://localhost:5000/auth/xero` to start the OAuth flow
4. After authorising, copy the access token into env

### 7. Webhooks

In your Xero developer app, set the webhook delivery URL to:

```
https://<your-ngrok-subdomain>.ngrok-free.app/api/webhook
```

## API Endpoints

### Auth
| Method | Path | Description |
|--------|------|-------------|
| GET | `/auth/xero` | Start Xero OAuth flow |
| GET | `/callback` | OAuth callback (set as redirect URI) |

### Contacts
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/contacts` | List all contacts |
| POST | `/api/contacts` | Create contact (syncs to Xero) |
| PUT | `/api/contacts/:id` | Update contact (syncs to Xero) |

### Invoices
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/invoices` | List all invoices |
| POST | `/api/invoices` | Create invoice (syncs to Xero) |
| PUT | `/api/invoices/:id` | Update invoice (syncs to Xero) |

### Webhooks
| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/webhook` | Receive Xero webhook events |

Webhook events handled: `INVOICE` (create/update), `CONTACT` (create/update).
