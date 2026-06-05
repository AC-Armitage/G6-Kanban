# Collaborative Kanban Project Manager

Full-stack collaborative project management with real-time Kanban boards.
**Next.js (front + back) · Socket.IO · Drizzle ORM · PostgreSQL · Redux Toolkit · @dnd-kit · JWT auth**

## Features

- **Auth** — register / login with bcrypt-hashed passwords + JWT in an httpOnly cookie
- **Teams** — create teams, invite members by email (token link), roles (`owner` / `admin` / `member`)
- **Boards & Columns** — Kanban boards seeded with default columns; add more
- **Tasks** — full CRUD, drag-and-drop within and across columns (persisted positions)
- **Comments** — per-task comment threads
- **Notifications** — generated on task assignment
- **Real-time** — Socket.IO broadcasts board changes to everyone viewing the same board

## Stack rationale

- **PostgreSQL over MongoDB** — the domain is relational (teams → members → boards → columns → tasks → comments) and benefits from transactional reordering and Drizzle's mature pg support.
- **Custom server** (`server.ts`) — wraps Next.js and attaches Socket.IO to the same HTTP server, since the App Router can't host a long-lived socket server on its own.

## Getting started

```bash
# 1. Install
npm install

# 2. Configure
cp .env.example .env      # set DATABASE_URL and JWT_SECRET

# 3. Create the schema in your database
npm run db:migrate        # or: npm run db:push

# 4. Run (Next + Socket.IO on one server)
npm run dev               # http://localhost:3000
```

## Project structure

```
server.ts                       Custom Next + Socket.IO server
src/
  db/schema.ts                  Drizzle schema + relations
  db/index.ts                   DB client (connection pooled)
  lib/auth.ts                   bcrypt, JWT, cookie helpers
  lib/guards.ts                 Membership / board access checks
  lib/socket.ts                 Socket.IO client singleton + event names
  lib/api.ts                    fetch wrapper
  store/                        Redux Toolkit store + slices
  app/api/                      Route handlers (CRUD, REST)
  app/(app)/                    Pages: login, register, dashboard, board
  components/                   TaskCard, Column, TaskModal
```

## Real-time flow (drag & drop)

1. User drags a task → Redux applies an **optimistic** local update via `@dnd-kit`.
2. On drop, the client calls `PATCH /api/tasks/reorder` → new `columnId`/`position` written in a transaction.
3. Client emits `task-moved` over the socket.
4. Other clients in the same board room receive it and refetch the board to sync.

The **database is the source of truth**; the socket is just the fast notification channel.

## Notes for production

- Emails for invitations are stubbed (the API returns the invite link).
- Add a Next.js `middleware.ts` to guard `(app)` routes server-side.
- For horizontal scaling, add a Socket.IO Redis adapter so broadcasts span instances.
# G6-Kanban
