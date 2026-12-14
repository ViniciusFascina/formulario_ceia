# Formulário CEIA — T-shirt Orders

Public order form + admin panel built for CEIA's T-shirt fundraiser. Buyers place orders online; organizers track payments, update order status and export everything to Excel.

_Formulário público de venda de camisetas do CEIA com área administrativa para acompanhar e gerenciar os pedidos._

<!-- Adicione um print aqui: arraste a imagem para este arquivo no GitHub -->

## Features

- **Multi-item orders** — each order can mix colors and sizes, with size-based pricing (regular vs. plus size)
- **Server-side validation** of every field, item and quantity; totals are always computed on the server
- **Admin panel** with session login (bcrypt-hashed password, httpOnly cookie)
- **Order status workflow**: pending → paid / cancelled
- **Excel export** of all orders (ExcelJS)
- **Two storage modes**: PostgreSQL when `DATABASE_URL` is set, local JSON file otherwise

## Stack

Node.js · Express · PostgreSQL (`pg`) · express-session · bcryptjs · ExcelJS · vanilla HTML/CSS/JS

## Running locally

```bash
npm install
ADMIN_PASSWORD="choose-a-password" npm start
```

- Order form: `http://localhost:3000/`
- Admin panel: `http://localhost:3000/admin.html`

## Environment variables

| Variable | Purpose |
|---|---|
| `ADMIN_PASSWORD` | Admin panel password — **always set it in production** |
| `SESSION_SECRET` | Session signing secret (random per start if unset, which logs everyone out on restart) |
| `DATABASE_URL` | PostgreSQL connection string; if unset, orders go to `data/orders.json` |
| `PORT` | HTTP port (default `3000`) |

## API

| Method | Route | Auth |
|---|---|---|
| `POST` | `/api/orders` | public |
| `POST` | `/api/admin/login` · `/api/admin/logout` | — |
| `GET` | `/api/admin/session` | — |
| `GET` | `/api/admin/orders` | admin |
| `GET` | `/api/admin/orders/export` | admin |
| `PATCH` | `/api/admin/orders/:id` | admin |
