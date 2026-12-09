# Inventory Management

A retail inventory application built with React, Express, Node.js, and MongoDB. Employees can manage products, search and filter the catalog, and monitor low stock. Previously loaded inventory and edits are retained in the browser so the application remains usable offline; queued changes sync when the API is reachable again.

## Requirements

- Node.js 20.19 or newer
- MongoDB (local instance or MongoDB Atlas)

## Setup

1. Configure the backend environment in `server/.env`:

   ```env
   MONGODB_URI=mongodb://127.0.0.1:27017
   MONGODB_DB=inventory_management
   PORT=3000
   CLIENT_ORIGIN=http://localhost:5173
   SELLER_EMAIL=admin@example.com
   SELLER_PASSWORD=replace-with-a-strong-password
   JWT_SECRET=replace-with-at-least-32-random-characters
   # Optional: use only if your default DNS resolver cannot resolve Atlas SRV records.
   # DNS_SERVERS=1.1.1.1,8.8.8.8
   ```

   Set the admin credentials and JWT secret only on the server. Keep all credentials private and do not commit `.env`.
   The password is not prefilled in the browser because frontend values are visible to visitors.
   For Atlas, set `MONGODB_URI` to your connection string.
   If startup reports `querySrv ECONNREFUSED`, your DNS resolver or network is refusing the Atlas SRV lookup. First check network/DNS access; if permitted, uncomment `DNS_SERVERS` and use resolvers reachable from your network. Alternatively, copy the standard (non-SRV) connection string from Atlas and put it in `MONGODB_URI`.

2. Install and start the backend:

   ```bash
   cd server
   npm install
   npm run server
   ```

   The API is available at `http://localhost:3000`; `GET /api/health` reports its status.

3. In a separate terminal, install and start the frontend:

   ```bash
   cd client
   npm install
   npm run dev
   ```

   Open the Vite URL (normally `http://localhost:5173`). To use a non-default API URL, set `VITE_API_URL`, for example `http://localhost:3000/api`.

## Features

- Create, view, update, and delete products with validated name, description, category, price, quantity, and optional image.
- Search by product name and filter by category; search and filters are reflected in the URL.
- Dashboard totals for products and units, plus low-stock and out-of-stock counts. Stock below 5 is highlighted.
- Direct product URLs and page refresh support. In-app navigation keeps the dashboard as the back destination, and invalid URLs show a not-found page.
- Local storage cache and an offline operation queue. Pending changes are retried automatically when connectivity returns.
- Conflict review when a product changed or was deleted on the server while local edits were pending. The employee can keep the local version or use the server version.
- A single admin login. Product API routes require a signed admin token; there is no user registration or separate user login.

## Architecture

- `client/` contains the React/Vite single-page application. React Router handles URL-based navigation, while `InventoryContext` owns cached inventory, optimistic local mutations, the sync queue, and conflict handling.
- `client/src/lib/api.js` is the REST client. `storage.js` persists the cache and queue in local storage; `syncQueue.js` derives the visible inventory and merges pending operations.
- `server/` contains the Express API and Mongoose persistence layer. `models/Product.js` defines the validated MongoDB schema, and `routes/ProductRoute.js` implements product CRUD.
- MongoDB is the source of truth when online. The browser cache provides the last loaded data offline, and queued changes are synchronized in order after connectivity returns.

## API

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | `/api/admin/login` | Sign in as the configured administrator |
| GET | `/api/products` | List products |
| POST | `/api/products` | Add a product |
| GET | `/api/products/:id` | Get a product |
| PUT | `/api/products/:id` | Update a product |
| DELETE | `/api/products/:id` | Delete a product |

All `/api/products` routes require the admin token returned by the login endpoint.

Run frontend checks from `client/` with `npm run lint` and `npm run build`.
