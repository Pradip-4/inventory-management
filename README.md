# StockSphere: Inventory and Stock Management System

A web application for Oraganizations employees to manage stock in the central store and nine school stores. Built with the MERN stack (MongoDB, Express, React, Node.js).

## Features

- Employee-only access with role-based permissions (administrator, central store manager, store keeper, approver, employee)
- Central store and nine school stores, with stock in and stock out
- Products, categories, suppliers and purchase invoices
- Transfers between stores with approval (full, partial or rejected, always with a reason)
- Issue and return of items to employees
- Low-stock markers, per-store minimum levels, notification bell and optional email alerts
- Reports with charts, filterable movement history and CSV export
- Audit log, top search, change own password

## Tech stack

| Part | Technology |
|---|---|
| Website | React, Vite, React Router, Axios, Recharts |
| Server | Node.js, Express, Mongoose |
| Database | MongoDB Atlas |
| Hosting | Vercel (website), Render (server) |

## Project structure

```
client/   React website (src/pages, src/components, public/)
server/   Express API
  config/       database connection
  middleware/   login checks, role checks, audit trail
  models/       database models
  routes/       API routes
  services/     alerts, notifications, email
  seed/         setup and recovery scripts
```

## Run it on your computer

You need Node.js 20 or later and a MongoDB Atlas database.

### 1. Server

```bash
cd server
npm install
```

Copy `.env.example` to `.env` and fill in the values. `JWT_SECRET` must be at least 32 random characters.

```bash
npm run seed      # creates the central store and nine school stores
npm run admin     # creates the first administrator from ADMIN_EMPLOYEE_ID and ADMIN_PASSWORD
npm run catalog   # optional: sample products and suppliers
npm run dev       # starts the API on http://localhost:5000
```

### 2. Website

```bash
cd client
npm install
```

Copy `.env.example` to `.env`, then:

```bash
npm run dev       # opens on http://localhost:5173
```

Log in with the administrator ID and password from the server `.env`, then create other employees on the Employees page.

## Useful commands (server)

| Command | What it does |
|---|---|
| `npm run dev` | Start with automatic restart |
| `npm start` | Start for production |
| `npm run resetpass -- ADMIN001` | Set a new temporary password for a locked-out employee |
| `npm run testmail -- someone@example.com` | Send a test email |

## Deployment

1. Push the code to GitHub.
2. Render web service: root directory `server`, build `npm install`, start `npm start`. Set `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL` and `NODE_ENV=production`.
3. Vercel project: root directory `client`, framework Vite, variable `VITE_API_URL` set to the server address plus `/api`.
4. In Atlas, allow the server's outbound addresses under Network Access.

## Security notes

- Never commit `.env` files. They are ignored by `.gitignore`.
- Passwords are hashed with bcrypt. Tokens expire after 8 hours.
- Permissions are checked on the server, not only in the website.
- Change the administrator password after first login.

## Limitations

The free Render server sleeps after inactivity, and its free plan blocks outgoing email, so online the notification bell carries the alerts. See the project report for the full list.