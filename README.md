# Inventory & Sales Management System (Full-Stack)

The original Python/Tkinter/SQLite project, turned into a web app:

| Layer | Technology |
|-------|-----------|
| Frontend | React 18 + Tailwind CSS (Vite) |
| Backend API | Node.js + Express |
| Business logic + data | **Original Python `database.py` + SQLite `inventory.db` (unchanged)** |

```
Browser (React)  ──/api──►  Express (backend/server.js)  ──JSON over stdin/stdout──►  backend/python/bridge.py  ──►  database.py ──► inventory.db
```

`database.py`, `schema.sql` and `app.py` are exactly as in the original, so the old desktop app still runs
(`python app.py`). The only new Python file is `backend/python/bridge.py`, a small adapter that calls the
functions in `database.py` and ports `validate_form()` from `app.py` so the same validation rules apply.

## Features (same as the desktop app)
- Add, update, search and delete products (products with sales history can't be deleted)
- Category, price, quantity and low-stock threshold
- Record sales, stock is deducted automatically (concurrent sales can't oversell)
- Sales history + CSV export (same columns as before)
- Dashboard: products, units in stock, low-stock items, revenue
- Low-stock list

## Requirements
- Node.js 18+ (with npm)
- Python 3.9+ (no pip packages needed)

## Setup
```bash
npm run install:all      # installs root, backend and frontend dependencies
```

## Run in development (hot reload)
```bash
npm run dev
```
- Open **http://localhost:5173** (React, proxies `/api` to the API)
- API runs on http://localhost:3001

## Run as a single server (production style)
```bash
npm run build            # builds frontend/dist
npm start                # Express serves API + built UI on http://localhost:3001
```

## Python command
The backend runs `python` on Windows and `python3` elsewhere. If yours is different (e.g. `py`):
```bash
# macOS / Linux
PYTHON_BIN=python3.11 npm start
# Windows PowerShell
$env:PYTHON_BIN="py"; npm start
```
Change the API port with `PORT=4000`. If you do, also update the proxy target in `frontend/vite.config.js`.

## API
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/stats` | products, stock_units, low_stock, revenue |
| GET | `/api/products?search=` | list / search products |
| POST | `/api/products` | add `{name, category, price, quantity, low_stock_threshold}` |
| PUT | `/api/products/:id` | update product |
| DELETE | `/api/products/:id` | delete product |
| GET | `/api/low-stock` | products at/below their limit |
| GET | `/api/sales` | sales history |
| POST | `/api/sales` | record sale `{product_id, quantity}` |
| GET | `/api/sales/export` | download sales CSV |

Errors return `{ "error": "message" }` with status 400 (validation), 404 (not found) or 500.

## Project layout
```
database.py, schema.sql, app.py, inventory.db   original project (unchanged)
backend/
  server.js            Express routes
  pythonBridge.js      spawns Python, serialises calls
  python/bridge.py     adapter around database.py
frontend/
  src/pages/           Dashboard, Products, Sales, LowStock
  src/components/      UI pieces, product form, data hook
  src/api.js           fetch helpers
```

## Note
Like the original, this is a learning/demo project: there is no login yet. Add authentication before exposing it on a network.
