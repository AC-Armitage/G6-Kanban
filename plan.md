# G6 Kanban Project Manager — Complete Implementation Plan

> **FOR THE AI AGENT EXECUTING THIS PLAN:**
> - **Read every word of the step before doing anything.**
> - **Never skip a sub-step. Never invent shortcuts.**
> - **Each step ends with a VERIFICATION section. Do not move to the next step until it passes.**
> - **All commands that scaffold, install, or configure run INSIDE the Docker container via `docker compose exec app sh -c "..."`** — never on the host.
> - **Never delete files without being explicitly told to. Never move files without being explicitly told to.**
> - **If a command asks an interactive question, use the exact approach specified in this plan — do not improvise.**
> - **Write files to disk exactly as specified. Do not paraphrase file contents.**

---

## Project Overview

A collaborative Kanban project management platform built with:
- **Frontend**: React 18 + Vite 5, Tailwind CSS v3, Redux Toolkit, React Router v6, @dnd-kit
- **Backend**: json-server (REST mock API on port 3001)
- **Infrastructure**: Docker (single container, Node 20 Alpine)
- **Design System**: G6 Studio (dark mode, DM Sans + JetBrains Mono fonts, Material Symbols icons)

### Color Palette (used in ALL components — memorize this)
```
surface:                  #121221   (main page background)
surface-container-lowest: #0d0d1c   (inputs background)
surface-container-low:    #1a1a2a   (sidebar background)
surface-container:        #1e1e2e   (cards, panels)
surface-container-high:   #292839   (active nav item bg)
surface-container-highest:#333344   (hover states)
surface-bright:           #383849
surface-variant:          #333344
on-surface:               #e3e0f7   (primary text)
on-surface-variant:       #c9c4d5   (secondary text)
outline:                  #928f9e   (input labels, icons)
outline-variant:          #474553   (borders, dividers)
primary:                  #c7bfff   (accent, active states)
on-primary:               #2c158d   (text on primary bg)
primary-container:        #8e81f4
error:                    #ffb4ab   (danger/destructive)
error-container:          #93000a
tertiary:                 #f9bc4f   (warning/highlight)
secondary-container:      #444558
```

### Typography
- **All UI text**: DM Sans (Google Fonts)
- **Tags, IDs, metadata, labels**: JetBrains Mono (Google Fonts)
- **Icons**: Material Symbols Outlined (Google Fonts)

---

## File & Folder Structure (final target)

```
FRONT/
├── Dockerfile.dev
├── docker-compose.yml
├── db.json
├── .env
├── .gitignore
├── plan.md
├── package.json
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
├── index.html
└── src/
    ├── main.jsx
    ├── App.jsx
    ├── index.css
    ├── store/
    │   ├── index.js
    │   ├── authSlice.js
    │   ├── boardsSlice.js
    │   ├── tasksSlice.js
    │   ├── teamsSlice.js
    │   └── notificationsSlice.js
    ├── hooks/
    │   ├── useAuth.js
    │   └── useNotifications.js
    ├── components/
    │   ├── Layout/
    │   │   ├── AppShell.jsx       (sidebar + topbar wrapper)
    │   │   ├── Sidebar.jsx
    │   │   └── Topbar.jsx
    │   ├── Auth/
    │   │   └── PrivateRoute.jsx
    │   ├── Board/
    │   │   ├── KanbanColumn.jsx
    │   │   ├── KanbanCard.jsx
    │   │   └── AddColumnModal.jsx
    │   ├── Task/
    │   │   ├── TaskDetailPanel.jsx
    │   │   ├── AddTaskModal.jsx
    │   │   └── CommentItem.jsx
    │   ├── Team/
    │   │   ├── MemberCard.jsx
    │   │   └── InviteModal.jsx
    │   └── UI/
    │       ├── Badge.jsx
    │       ├── Avatar.jsx
    │       ├── Modal.jsx
    │       └── Spinner.jsx
    └── pages/
        ├── LoginPage.jsx
        ├── DashboardPage.jsx
        ├── BoardPage.jsx
        ├── TeamPage.jsx
        └── NotificationsPage.jsx
```

---

## STEP 0 — Docker Infrastructure Files

> **Write every file below to disk on the HOST machine (not inside Docker). Docker is not running yet.**

### 0.1 — Create project directory and git repo

```bash
mkdir -p ~/DCC/FRONT
cd ~/DCC/FRONT
git init
```

### 0.2 — Create `Dockerfile.dev`

Write the following file exactly to `~/DCC/FRONT/Dockerfile.dev`:

```dockerfile
FROM node:20-alpine
WORKDIR /app
EXPOSE 5173
EXPOSE 3001
```

### 0.3 — Create `docker-compose.yml`

Write the following file exactly to `~/DCC/FRONT/docker-compose.yml`:

```yaml
services:
  app:
    build:
      context: .
      dockerfile: Dockerfile.dev
    ports:
      - "5173:5173"
      - "3001:3001"
    volumes:
      - .:/app
      - /app/node_modules
    working_dir: /app
    command: sh -c "npm install && npm run dev"
    environment:
      - CHOKIDAR_USEPOLLING=true
```

### 0.4 — Create `.env`

Write the following file exactly to `~/DCC/FRONT/.env`:

```
VITE_API_URL=http://localhost:3001
```

### 0.5 — Create `.gitignore`

Write the following file exactly to `~/DCC/FRONT/.gitignore`:

```
node_modules
dist
.env.local
```

### 0.6 — Create `db.json`

Write the following file exactly to `~/DCC/FRONT/db.json`:

```json
{
  "users": [
    {
      "id": "u1",
      "email": "alice@g6.dev",
      "password": "password123",
      "name": "Alice Martin",
      "role": "admin",
      "avatar": null
    },
    {
      "id": "u2",
      "email": "bob@g6.dev",
      "password": "password123",
      "name": "Bob Chen",
      "role": "member",
      "avatar": null
    },
    {
      "id": "u3",
      "email": "carol@g6.dev",
      "password": "password123",
      "name": "Carol Smith",
      "role": "member",
      "avatar": null
    }
  ],
  "teams": [
    {
      "id": "t1",
      "name": "G6 Core Team",
      "description": "Main engineering team",
      "memberIds": ["u1", "u2", "u3"],
      "ownerId": "u1",
      "createdAt": "2025-01-01T00:00:00.000Z"
    }
  ],
  "boards": [
    {
      "id": "b1",
      "title": "Core Platform Revamp",
      "description": "Sprint 42 — core infrastructure",
      "teamId": "t1",
      "ownerId": "u1",
      "columnOrder": ["col1", "col2", "col3", "col4"],
      "color": "primary",
      "createdAt": "2025-01-10T00:00:00.000Z"
    },
    {
      "id": "b2",
      "title": "Q3 Marketing Site",
      "description": "Marketing sprint",
      "teamId": "t1",
      "ownerId": "u2",
      "columnOrder": ["col5", "col6", "col7"],
      "color": "error",
      "createdAt": "2025-01-15T00:00:00.000Z"
    }
  ],
  "columns": [
    { "id": "col1", "boardId": "b1", "title": "Backlog",     "taskIds": ["task1", "task2"] },
    { "id": "col2", "boardId": "b1", "title": "In Progress", "taskIds": ["task3"] },
    { "id": "col3", "boardId": "b1", "title": "Review",      "taskIds": ["task4"] },
    { "id": "col4", "boardId": "b1", "title": "Done",        "taskIds": [] },
    { "id": "col5", "boardId": "b2", "title": "To Do",       "taskIds": ["task5"] },
    { "id": "col6", "boardId": "b2", "title": "Doing",       "taskIds": [] },
    { "id": "col7", "boardId": "b2", "title": "Done",        "taskIds": [] }
  ],
  "tasks": [
    {
      "id": "task1",
      "columnId": "col1",
      "boardId": "b1",
      "title": "Update API Documentation for v2.0",
      "description": "Document all new v2.0 endpoints including auth, boards, and tasks.",
      "priority": "high",
      "assigneeIds": ["u2"],
      "tags": ["docs", "api"],
      "dueDate": "2025-02-15",
      "comments": [],
      "createdAt": "2025-01-11T00:00:00.000Z",
      "createdBy": "u1"
    },
    {
      "id": "task2",
      "columnId": "col1",
      "boardId": "b1",
      "title": "Set up CI/CD pipeline",
      "description": "Configure GitHub Actions for automated testing and deployment.",
      "priority": "medium",
      "assigneeIds": ["u1"],
      "tags": ["devops"],
      "dueDate": "2025-02-20",
      "comments": [],
      "createdAt": "2025-01-12T00:00:00.000Z",
      "createdBy": "u1"
    },
    {
      "id": "task3",
      "columnId": "col2",
      "boardId": "b1",
      "title": "Implement drag-and-drop for Kanban",
      "description": "Use @dnd-kit to enable drag-and-drop between columns.",
      "priority": "high",
      "assigneeIds": ["u1", "u2"],
      "tags": ["frontend", "ux"],
      "dueDate": "2025-02-10",
      "comments": [
        {
          "id": "c1",
          "authorId": "u1",
          "text": "Started implementation with @dnd-kit/sortable",
          "createdAt": "2025-01-13T10:00:00.000Z"
        }
      ],
      "createdAt": "2025-01-10T00:00:00.000Z",
      "createdBy": "u1"
    },
    {
      "id": "task4",
      "columnId": "col3",
      "boardId": "b1",
      "title": "Design system tokens integration",
      "description": "Map G6 Studio design tokens to Tailwind config.",
      "priority": "low",
      "assigneeIds": ["u3"],
      "tags": ["design", "frontend"],
      "dueDate": "2025-02-08",
      "comments": [],
      "createdAt": "2025-01-09T00:00:00.000Z",
      "createdBy": "u1"
    },
    {
      "id": "task5",
      "columnId": "col5",
      "boardId": "b2",
      "title": "Landing page redesign",
      "description": "Update the marketing landing page with new brand guidelines.",
      "priority": "medium",
      "assigneeIds": ["u3"],
      "tags": ["design", "marketing"],
      "dueDate": "2025-03-01",
      "comments": [],
      "createdAt": "2025-01-16T00:00:00.000Z",
      "createdBy": "u2"
    }
  ],
  "notifications": [
    {
      "id": "n1",
      "userId": "u1",
      "type": "assignment",
      "message": "Bob assigned you to Q4 Roadmap Refactor",
      "read": false,
      "taskId": "task3",
      "createdAt": "2025-01-13T10:05:00.000Z"
    },
    {
      "id": "n2",
      "userId": "u1",
      "type": "comment",
      "message": "Carol commented on Set up CI/CD pipeline",
      "read": false,
      "taskId": "task2",
      "createdAt": "2025-01-13T09:00:00.000Z"
    },
    {
      "id": "n3",
      "userId": "u1",
      "type": "board",
      "message": "You were added to the Q3 Marketing Site board",
      "read": true,
      "taskId": null,
      "createdAt": "2025-01-12T14:00:00.000Z"
    }
  ]
}
```

### 0.7 — VERIFICATION for Step 0

Run on the host:
```bash
ls ~/DCC/FRONT/
# Must show: Dockerfile.dev docker-compose.yml db.json .env .gitignore plan.md
```

✅ If all files exist, proceed to Step 1.

---

## STEP 1 — Scaffold Vite Project INSIDE Docker

> **CRITICAL RULES FOR THIS STEP:**
> - All `npm` commands run INSIDE the container.
> - The scaffold command uses a temp directory to avoid the interactive "files exist" prompt.
> - Do NOT scaffold on the host. Do NOT run `npm` on the host for this project.

### 1.1 — Build the Docker image (run on host)

```bash
cd ~/DCC/FRONT
docker compose build
```

Wait for it to complete. The output must end with something like `=> exporting layers`.

### 1.2 — Scaffold Vite + install ALL dependencies (single command, run on host)

Run the following command exactly. It scaffolds Vite into a temp dir to avoid the interactive prompt, copies files into /app, then installs every dependency needed for the whole project:

```bash
docker compose run --rm app sh -c "
  set -e
  echo '>>> Scaffold Vite into temp dir to avoid interactive prompt'
  mkdir -p /tmp/vite_scaffold
  npm create vite@latest /tmp/vite_scaffold -- --template react
  echo '>>> Copy scaffolded files to /app (keeps db.json, .env, .gitignore, plan.md)'
  cp -r /tmp/vite_scaffold/. /app/
  echo '>>> Install base deps'
  cd /app && npm install
  echo '>>> Install Redux Toolkit + react-redux'
  npm install @reduxjs/toolkit react-redux
  echo '>>> Install react-router-dom'
  npm install react-router-dom
  echo '>>> Install dnd-kit'
  npm install @dnd-kit/core @dnd-kit/sortable @dnd-kit/utilities
  echo '>>> Install axios'
  npm install axios
  echo '>>> Install Tailwind CSS + PostCSS + Autoprefixer'
  npm install -D tailwindcss postcss autoprefixer
  echo '>>> Init Tailwind (generates BOTH tailwind.config.js AND postcss.config.js)'
  npx tailwindcss init -p
  echo '>>> Install json-server'
  npm install -D json-server
  echo '>>> Install concurrently'
  npm install -D concurrently
  echo '>>> Done. Listing /app:'
  ls -la /app
"
```

> **The scaffold command `/tmp/vite_scaffold` has no pre-existing files, so it will NOT prompt for anything.**
> You will see it print the project files. Wait for it to complete.
> The final `ls -la /app` must show: `package.json`, `vite.config.js`, `index.html`, `src/`, `tailwind.config.js`, `postcss.config.js`.

### 1.3 — Overwrite `package.json` with correct scripts

On the **host**, write this file to `~/DCC/FRONT/package.json` (overwrite what Vite generated):

```json
{
  "name": "g6-kanban",
  "private": true,
  "version": "0.0.1",
  "type": "module",
  "scripts": {
    "dev": "concurrently \"vite --host 0.0.0.0\" \"json-server --watch db.json --port 3001 --host 0.0.0.0\"",
    "build": "vite build",
    "preview": "vite preview",
    "server": "json-server --watch db.json --port 3001 --host 0.0.0.0"
  },
  "dependencies": {
    "@dnd-kit/core": "^6.1.0",
    "@dnd-kit/sortable": "^8.0.0",
    "@dnd-kit/utilities": "^3.2.2",
    "@reduxjs/toolkit": "^2.2.0",
    "axios": "^1.6.0",
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "react-redux": "^9.1.0",
    "react-router-dom": "^6.22.0"
  },
  "devDependencies": {
    "@types/react": "^18.3.1",
    "@types/react-dom": "^18.3.1",
    "@vitejs/plugin-react": "^4.3.1",
    "autoprefixer": "^10.4.18",
    "concurrently": "^8.2.2",
    "json-server": "^0.17.4",
    "postcss": "^8.4.35",
    "tailwindcss": "^3.4.1",
    "vite": "^5.2.0"
  }
}
```

### 1.4 — Overwrite `vite.config.js`

On the **host**, write this file to `~/DCC/FRONT/vite.config.js`:

```js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    watch: { usePolling: true },
  },
})
```

### 1.5 — Overwrite `tailwind.config.js`

On the **host**, write this file to `~/DCC/FRONT/tailwind.config.js`:

```js
/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    './index.html',
    './src/**/*.{js,jsx,ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        'surface':                   '#121221',
        'surface-dim':               '#121221',
        'surface-bright':            '#383849',
        'surface-container-lowest':  '#0d0d1c',
        'surface-container-low':     '#1a1a2a',
        'surface-container':         '#1e1e2e',
        'surface-container-high':    '#292839',
        'surface-container-highest': '#333344',
        'surface-variant':           '#333344',
        'on-surface':                '#e3e0f7',
        'on-surface-variant':        '#c9c4d5',
        'inverse-surface':           '#e3e0f7',
        'inverse-on-surface':        '#2f2f40',
        'outline':                   '#928f9e',
        'outline-variant':           '#474553',
        'surface-tint':              '#c7bfff',
        'primary':                   '#c7bfff',
        'on-primary':                '#2c158d',
        'primary-container':         '#8e81f4',
        'on-primary-container':      '#250787',
        'inverse-primary':           '#5b4dbd',
        'secondary':                 '#c5c4dc',
        'on-secondary':              '#2e2f41',
        'secondary-container':       '#444558',
        'on-secondary-container':    '#b4b3ca',
        'tertiary':                  '#f9bc4f',
        'on-tertiary':               '#432c00',
        'tertiary-container':        '#bd871b',
        'error':                     '#ffb4ab',
        'on-error':                  '#690005',
        'error-container':           '#93000a',
        'primary-fixed':             '#e4dfff',
        'primary-fixed-dim':         '#c7bfff',
        'background':                '#121221',
        'on-background':             '#e3e0f7',
        /* Legacy obs-* aliases used in some HTML designs */
        'obs-crust':   '#0d0d1c',
        'obs-mantle':  '#1a1a2a',
        'obs-base':    '#1e1e2e',
        'obs-surface': '#474553',
        'obs-overlay': '#928f9e',
        'obs-text':    '#e3e0f7',
        'obs-subtext': '#c9c4d5',
        'obs-accent':  '#c7bfff',
      },
      fontFamily: {
        sans:  ['DM Sans', 'sans-serif'],
        mono:  ['JetBrains Mono', 'monospace'],
      },
      fontSize: {
        'body-base':    ['13px', { lineHeight: '1.5', fontWeight: '400' }],
        'body-sm':      ['12px', { lineHeight: '1.5', fontWeight: '400' }],
        'headline-2xl': ['22px', { lineHeight: '1.2', fontWeight: '600' }],
        'headline-xl':  ['18px', { lineHeight: '1.3', fontWeight: '600' }],
        'headline-lg':  ['15px', { lineHeight: '1.4', fontWeight: '500' }],
        'label-mono':   ['11px', { lineHeight: '1',   fontWeight: '400' }],
        'label-mono-bold': ['11px', { lineHeight: '1', fontWeight: '600' }],
      },
      borderRadius: {
        'DEFAULT': '0.25rem',
        'sm':      '0.125rem',
        'md':      '0.375rem',
        'lg':      '0.5rem',
        'xl':      '0.75rem',
        'full':    '9999px',
      },
    },
  },
  plugins: [],
}
```

### 1.6 — Verify `postcss.config.js` exists

On the host, check:
```bash
cat ~/DCC/FRONT/postcss.config.js
```

If it exists and contains `tailwindcss` and `autoprefixer`, good. If it is missing or empty, write this file:

```js
export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
}
```

### 1.7 — Overwrite `index.html`

On the **host**, write this to `~/DCC/FRONT/index.html`:

```html
<!doctype html>
<html lang="en" class="dark">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>G6 Kanban</title>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,100..1000;1,9..40,100..1000&family=JetBrains+Mono:ital,wght@0,100..800;1,100..800&display=swap"
      rel="stylesheet"
    />
    <link
      href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=swap"
      rel="stylesheet"
    />
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>
```

### 1.8 — Write `src/index.css`

On the **host**, write this to `~/DCC/FRONT/src/index.css`:

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  html, body, #root {
    height: 100%;
    background-color: #121221;
    color: #e3e0f7;
    font-family: 'DM Sans', sans-serif;
  }

  * {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
  }

  ::-webkit-scrollbar {
    width: 6px;
    height: 6px;
  }
  ::-webkit-scrollbar-track {
    background: #1a1a2a;
  }
  ::-webkit-scrollbar-thumb {
    background: #474553;
    border-radius: 3px;
  }
  ::-webkit-scrollbar-thumb:hover {
    background: #928f9e;
  }

  .material-symbols-outlined {
    font-variation-settings: 'FILL' 0, 'wght' 300, 'GRAD' 0, 'opsz' 20;
    user-select: none;
  }
  .material-symbols-outlined.fill {
    font-variation-settings: 'FILL' 1, 'wght' 300, 'GRAD' 0, 'opsz' 20;
  }
}

@layer utilities {
  .kanban-scroll {
    scroll-snap-type: x mandatory;
    -webkit-overflow-scrolling: touch;
  }
  .font-body-base  { font-family: 'DM Sans', sans-serif; }
  .font-body-sm    { font-family: 'DM Sans', sans-serif; }
  .font-headline-2xl { font-family: 'DM Sans', sans-serif; }
  .font-headline-xl  { font-family: 'DM Sans', sans-serif; }
  .font-headline-lg  { font-family: 'DM Sans', sans-serif; }
  .font-label-mono   { font-family: 'JetBrains Mono', monospace; }
  .font-label-mono-bold { font-family: 'JetBrains Mono', monospace; }
}
```

### 1.9 — VERIFICATION for Step 1

```bash
ls ~/DCC/FRONT/
# Must show: Dockerfile.dev docker-compose.yml db.json .env .gitignore plan.md
#            package.json vite.config.js tailwind.config.js postcss.config.js index.html src/

ls ~/DCC/FRONT/src/
# Must show: index.css main.jsx App.jsx assets/

cat ~/DCC/FRONT/postcss.config.js
# Must show tailwindcss and autoprefixer entries

cat ~/DCC/FRONT/tailwind.config.js
# Must show the G6 color palette
```

✅ If all checks pass, proceed to Step 2.

---

## STEP 2 — Redux Store Setup

> Write all files on the HOST. The container volume-mounts the directory so files appear immediately inside the container.

### 2.1 — Create `src/store/index.js`

```js
import { configureStore } from '@reduxjs/toolkit'
import authReducer         from './authSlice'
import boardsReducer       from './boardsSlice'
import tasksReducer        from './tasksSlice'
import teamsReducer        from './teamsSlice'
import notificationsReducer from './notificationsSlice'

export const store = configureStore({
  reducer: {
    auth:          authReducer,
    boards:        boardsReducer,
    tasks:         tasksReducer,
    teams:         teamsReducer,
    notifications: notificationsReducer,
  },
})

export default store
```

### 2.2 — Create `src/store/authSlice.js`

```js
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import axios from 'axios'

const API = import.meta.env.VITE_API_URL

// Thunks
export const loginUser = createAsyncThunk(
  'auth/login',
  async ({ email, password }, { rejectWithValue }) => {
    try {
      const { data } = await axios.get(`${API}/users?email=${email}&password=${password}`)
      if (data.length === 0) return rejectWithValue('Invalid credentials')
      const user = data[0]
      localStorage.setItem('g6_user', JSON.stringify(user))
      return user
    } catch (err) {
      return rejectWithValue(err.message)
    }
  }
)

export const registerUser = createAsyncThunk(
  'auth/register',
  async ({ name, email, password }, { rejectWithValue }) => {
    try {
      const check = await axios.get(`${API}/users?email=${email}`)
      if (check.data.length > 0) return rejectWithValue('Email already in use')
      const newUser = {
        id: `u${Date.now()}`,
        name,
        email,
        password,
        role: 'member',
        avatar: null,
      }
      const { data } = await axios.post(`${API}/users`, newUser)
      localStorage.setItem('g6_user', JSON.stringify(data))
      return data
    } catch (err) {
      return rejectWithValue(err.message)
    }
  }
)

// Restore session from localStorage
const savedUser = (() => {
  try { return JSON.parse(localStorage.getItem('g6_user')) } catch { return null }
})()

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    user:    savedUser,
    loading: false,
    error:   null,
  },
  reducers: {
    logout(state) {
      state.user  = null
      state.error = null
      localStorage.removeItem('g6_user')
    },
    clearError(state) {
      state.error = null
    },
  },
  extraReducers: (builder) => {
    const pending  = (state)         => { state.loading = true;  state.error = null }
    const rejected = (state, action) => { state.loading = false; state.error = action.payload }
    builder
      .addCase(loginUser.pending,    pending)
      .addCase(loginUser.fulfilled,  (state, action) => { state.loading = false; state.user = action.payload })
      .addCase(loginUser.rejected,   rejected)
      .addCase(registerUser.pending,   pending)
      .addCase(registerUser.fulfilled, (state, action) => { state.loading = false; state.user = action.payload })
      .addCase(registerUser.rejected,  rejected)
  },
})

export const { logout, clearError } = authSlice.actions
export default authSlice.reducer
```

### 2.3 — Create `src/store/boardsSlice.js`

```js
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import axios from 'axios'

const API = import.meta.env.VITE_API_URL

export const fetchBoards = createAsyncThunk('boards/fetchAll', async (_, { rejectWithValue }) => {
  try {
    const { data } = await axios.get(`${API}/boards`)
    return data
  } catch (err) { return rejectWithValue(err.message) }
})

export const createBoard = createAsyncThunk('boards/create', async (boardData, { rejectWithValue }) => {
  try {
    const board = {
      ...boardData,
      id: `b${Date.now()}`,
      columnOrder: [],
      createdAt: new Date().toISOString(),
    }
    const { data } = await axios.post(`${API}/boards`, board)
    return data
  } catch (err) { return rejectWithValue(err.message) }
})

export const updateBoard = createAsyncThunk('boards/update', async ({ id, ...changes }, { rejectWithValue }) => {
  try {
    const { data } = await axios.patch(`${API}/boards/${id}`, changes)
    return data
  } catch (err) { return rejectWithValue(err.message) }
})

export const deleteBoard = createAsyncThunk('boards/delete', async (id, { rejectWithValue }) => {
  try {
    await axios.delete(`${API}/boards/${id}`)
    return id
  } catch (err) { return rejectWithValue(err.message) }
})

export const fetchColumns = createAsyncThunk('boards/fetchColumns', async (boardId, { rejectWithValue }) => {
  try {
    const { data } = await axios.get(`${API}/columns?boardId=${boardId}`)
    return data
  } catch (err) { return rejectWithValue(err.message) }
})

export const addColumn = createAsyncThunk('boards/addColumn', async ({ boardId, title }, { rejectWithValue, getState }) => {
  try {
    const newCol = { id: `col${Date.now()}`, boardId, title, taskIds: [] }
    const { data: col } = await axios.post(`${API}/columns`, newCol)
    const board = getState().boards.list.find(b => b.id === boardId)
    await axios.patch(`${API}/boards/${boardId}`, { columnOrder: [...(board?.columnOrder || []), col.id] })
    return col
  } catch (err) { return rejectWithValue(err.message) }
})

export const deleteColumn = createAsyncThunk('boards/deleteColumn', async ({ columnId, boardId }, { rejectWithValue, getState }) => {
  try {
    await axios.delete(`${API}/columns/${columnId}`)
    const board = getState().boards.list.find(b => b.id === boardId)
    const newOrder = (board?.columnOrder || []).filter(id => id !== columnId)
    await axios.patch(`${API}/boards/${boardId}`, { columnOrder: newOrder })
    return { columnId, boardId, newOrder }
  } catch (err) { return rejectWithValue(err.message) }
})

export const updateColumnTaskIds = createAsyncThunk('boards/updateColumnTaskIds', async ({ columnId, taskIds }, { rejectWithValue }) => {
  try {
    const { data } = await axios.patch(`${API}/columns/${columnId}`, { taskIds })
    return data
  } catch (err) { return rejectWithValue(err.message) }
})

const boardsSlice = createSlice({
  name: 'boards',
  initialState: { list: [], columns: [], loading: false, error: null },
  reducers: {
    reorderColumns(state, action) {
      const { boardId, columnOrder } = action.payload
      const board = state.list.find(b => b.id === boardId)
      if (board) board.columnOrder = columnOrder
    },
    reorderTasksInColumn(state, action) {
      const { columnId, taskIds } = action.payload
      const col = state.columns.find(c => c.id === columnId)
      if (col) col.taskIds = taskIds
    },
    moveTaskBetweenColumns(state, action) {
      const { fromColumnId, toColumnId, fromTaskIds, toTaskIds } = action.payload
      const fromCol = state.columns.find(c => c.id === fromColumnId)
      const toCol   = state.columns.find(c => c.id === toColumnId)
      if (fromCol) fromCol.taskIds = fromTaskIds
      if (toCol)   toCol.taskIds   = toTaskIds
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchBoards.pending,   (s) => { s.loading = true })
      .addCase(fetchBoards.fulfilled, (s, a) => { s.loading = false; s.list = a.payload })
      .addCase(fetchBoards.rejected,  (s, a) => { s.loading = false; s.error = a.payload })
      .addCase(createBoard.fulfilled, (s, a) => { s.list.push(a.payload) })
      .addCase(updateBoard.fulfilled, (s, a) => {
        const i = s.list.findIndex(b => b.id === a.payload.id)
        if (i !== -1) s.list[i] = a.payload
      })
      .addCase(deleteBoard.fulfilled, (s, a) => { s.list = s.list.filter(b => b.id !== a.payload) })
      .addCase(fetchColumns.fulfilled, (s, a) => {
        const ids = a.payload.map(c => c.id)
        s.columns = [...s.columns.filter(c => !ids.includes(c.id)), ...a.payload]
      })
      .addCase(addColumn.fulfilled,    (s, a) => { s.columns.push(a.payload) })
      .addCase(deleteColumn.fulfilled, (s, a) => {
        s.columns = s.columns.filter(c => c.id !== a.payload.columnId)
        const board = s.list.find(b => b.id === a.payload.boardId)
        if (board) board.columnOrder = a.payload.newOrder
      })
      .addCase(updateColumnTaskIds.fulfilled, (s, a) => {
        const i = s.columns.findIndex(c => c.id === a.payload.id)
        if (i !== -1) s.columns[i] = a.payload
      })
  },
})

export const { reorderColumns, reorderTasksInColumn, moveTaskBetweenColumns } = boardsSlice.actions
export default boardsSlice.reducer
```

### 2.4 — Create `src/store/tasksSlice.js`

```js
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import axios from 'axios'

const API = import.meta.env.VITE_API_URL

export const fetchTasksByBoard = createAsyncThunk('tasks/fetchByBoard', async (boardId, { rejectWithValue }) => {
  try {
    const { data } = await axios.get(`${API}/tasks?boardId=${boardId}`)
    return data
  } catch (err) { return rejectWithValue(err.message) }
})

export const createTask = createAsyncThunk('tasks/create', async (taskData, { rejectWithValue }) => {
  try {
    const task = { ...taskData, id: `task${Date.now()}`, comments: [], createdAt: new Date().toISOString() }
    const { data } = await axios.post(`${API}/tasks`, task)
    return data
  } catch (err) { return rejectWithValue(err.message) }
})

export const updateTask = createAsyncThunk('tasks/update', async ({ id, ...changes }, { rejectWithValue }) => {
  try {
    const { data } = await axios.patch(`${API}/tasks/${id}`, changes)
    return data
  } catch (err) { return rejectWithValue(err.message) }
})

export const deleteTask = createAsyncThunk('tasks/delete', async (id, { rejectWithValue }) => {
  try {
    await axios.delete(`${API}/tasks/${id}`)
    return id
  } catch (err) { return rejectWithValue(err.message) }
})

export const addComment = createAsyncThunk('tasks/addComment', async ({ taskId, comment }, { getState, rejectWithValue }) => {
  try {
    const task = getState().tasks.list.find(t => t.id === taskId)
    const newComment = { id: `c${Date.now()}`, ...comment, createdAt: new Date().toISOString() }
    const updatedComments = [...(task?.comments || []), newComment]
    const { data } = await axios.patch(`${API}/tasks/${taskId}`, { comments: updatedComments })
    return data
  } catch (err) { return rejectWithValue(err.message) }
})

const tasksSlice = createSlice({
  name: 'tasks',
  initialState: { list: [], loading: false, error: null, selectedTaskId: null },
  reducers: {
    selectTask(state, action)   { state.selectedTaskId = action.payload },
    clearSelection(state)       { state.selectedTaskId = null },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchTasksByBoard.pending,   (s) => { s.loading = true })
      .addCase(fetchTasksByBoard.fulfilled, (s, a) => { s.loading = false; s.list = a.payload })
      .addCase(fetchTasksByBoard.rejected,  (s, a) => { s.loading = false; s.error = a.payload })
      .addCase(createTask.fulfilled,  (s, a) => { s.list.push(a.payload) })
      .addCase(updateTask.fulfilled,  (s, a) => {
        const i = s.list.findIndex(t => t.id === a.payload.id)
        if (i !== -1) s.list[i] = a.payload
      })
      .addCase(deleteTask.fulfilled,  (s, a) => { s.list = s.list.filter(t => t.id !== a.payload) })
      .addCase(addComment.fulfilled,  (s, a) => {
        const i = s.list.findIndex(t => t.id === a.payload.id)
        if (i !== -1) s.list[i] = a.payload
      })
  },
})

export const { selectTask, clearSelection } = tasksSlice.actions
export default tasksSlice.reducer
```

### 2.5 — Create `src/store/teamsSlice.js`

```js
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import axios from 'axios'

const API = import.meta.env.VITE_API_URL

export const fetchTeams = createAsyncThunk('teams/fetchAll', async (_, { rejectWithValue }) => {
  try {
    const [teamsRes, usersRes] = await Promise.all([
      axios.get(`${API}/teams`),
      axios.get(`${API}/users`),
    ])
    return { teams: teamsRes.data, users: usersRes.data }
  } catch (err) { return rejectWithValue(err.message) }
})

export const inviteMember = createAsyncThunk('teams/invite', async ({ teamId, email }, { getState, rejectWithValue }) => {
  try {
    const usersRes = await axios.get(`${API}/users?email=${email}`)
    if (usersRes.data.length === 0) return rejectWithValue('User not found')
    const user = usersRes.data[0]
    const team = getState().teams.list.find(t => t.id === teamId)
    if (team.memberIds.includes(user.id)) return rejectWithValue('User already a member')
    const newMemberIds = [...team.memberIds, user.id]
    const { data } = await axios.patch(`${API}/teams/${teamId}`, { memberIds: newMemberIds })
    return { team: data, user }
  } catch (err) { return rejectWithValue(err.message) }
})

export const removeMember = createAsyncThunk('teams/remove', async ({ teamId, userId }, { getState, rejectWithValue }) => {
  try {
    const team = getState().teams.list.find(t => t.id === teamId)
    const newMemberIds = team.memberIds.filter(id => id !== userId)
    const { data } = await axios.patch(`${API}/teams/${teamId}`, { memberIds: newMemberIds })
    return { team: data, userId }
  } catch (err) { return rejectWithValue(err.message) }
})

const teamsSlice = createSlice({
  name: 'teams',
  initialState: { list: [], users: [], loading: false, error: null },
  reducers: {
    clearTeamError(state) { state.error = null },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchTeams.pending,   (s) => { s.loading = true })
      .addCase(fetchTeams.fulfilled, (s, a) => { s.loading = false; s.list = a.payload.teams; s.users = a.payload.users })
      .addCase(fetchTeams.rejected,  (s, a) => { s.loading = false; s.error = a.payload })
      .addCase(inviteMember.fulfilled, (s, a) => {
        const i = s.list.findIndex(t => t.id === a.payload.team.id)
        if (i !== -1) s.list[i] = a.payload.team
        if (!s.users.find(u => u.id === a.payload.user.id)) s.users.push(a.payload.user)
      })
      .addCase(removeMember.fulfilled, (s, a) => {
        const i = s.list.findIndex(t => t.id === a.payload.team.id)
        if (i !== -1) s.list[i] = a.payload.team
      })
  },
})

export const { clearTeamError } = teamsSlice.actions
export default teamsSlice.reducer
```

### 2.6 — Create `src/store/notificationsSlice.js`

```js
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import axios from 'axios'

const API = import.meta.env.VITE_API_URL

export const fetchNotifications = createAsyncThunk('notifications/fetchAll', async (userId, { rejectWithValue }) => {
  try {
    const { data } = await axios.get(`${API}/notifications?userId=${userId}`)
    return data
  } catch (err) { return rejectWithValue(err.message) }
})

export const markAllRead = createAsyncThunk('notifications/markAllRead', async (userId, { getState, rejectWithValue }) => {
  try {
    const unread = getState().notifications.list.filter(n => !n.read && n.userId === userId)
    await Promise.all(unread.map(n => axios.patch(`${API}/notifications/${n.id}`, { read: true })))
    return userId
  } catch (err) { return rejectWithValue(err.message) }
})

export const markOneRead = createAsyncThunk('notifications/markOneRead', async (notifId, { rejectWithValue }) => {
  try {
    const { data } = await axios.patch(`${API}/notifications/${notifId}`, { read: true })
    return data
  } catch (err) { return rejectWithValue(err.message) }
})

const notificationsSlice = createSlice({
  name: 'notifications',
  initialState: { list: [], loading: false, error: null },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchNotifications.pending,   (s) => { s.loading = true })
      .addCase(fetchNotifications.fulfilled, (s, a) => { s.loading = false; s.list = a.payload })
      .addCase(fetchNotifications.rejected,  (s, a) => { s.loading = false; s.error = a.payload })
      .addCase(markAllRead.fulfilled,  (s, a) => { s.list.forEach(n => { if (n.userId === a.payload) n.read = true }) })
      .addCase(markOneRead.fulfilled,  (s, a) => {
        const i = s.list.findIndex(n => n.id === a.payload.id)
        if (i !== -1) s.list[i] = a.payload
      })
  },
})

export default notificationsSlice.reducer
```

### 2.7 — VERIFICATION for Step 2

```bash
ls ~/DCC/FRONT/src/store/
# Must show: index.js authSlice.js boardsSlice.js tasksSlice.js teamsSlice.js notificationsSlice.js
```

✅ Proceed to Step 3.

---

## STEP 3 — Core App Setup (main.jsx, App.jsx, PrivateRoute)

### 3.1 — Write `src/main.jsx`

```jsx
import React from 'react'
import ReactDOM from 'react-dom/client'
import { Provider } from 'react-redux'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import store from './store'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </Provider>
  </React.StrictMode>
)
```

### 3.2 — Write `src/App.jsx`

```jsx
import { Routes, Route, Navigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import LoginPage        from './pages/LoginPage'
import DashboardPage    from './pages/DashboardPage'
import BoardPage        from './pages/BoardPage'
import TeamPage         from './pages/TeamPage'
import NotificationsPage from './pages/NotificationsPage'
import PrivateRoute     from './components/Auth/PrivateRoute'

export default function App() {
  const user = useSelector(state => state.auth.user)

  return (
    <Routes>
      {/* Public */}
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <LoginPage />} />

      {/* Protected */}
      <Route element={<PrivateRoute />}>
        <Route path="/"                element={<DashboardPage />} />
        <Route path="/board/:boardId"  element={<BoardPage />} />
        <Route path="/team"            element={<TeamPage />} />
        <Route path="/notifications"   element={<NotificationsPage />} />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
```

### 3.3 — Create `src/components/Auth/PrivateRoute.jsx`

```jsx
import { useSelector } from 'react-redux'
import { Navigate, Outlet } from 'react-router-dom'
import AppShell from '../Layout/AppShell'

export default function PrivateRoute() {
  const user = useSelector(state => state.auth.user)
  if (!user) return <Navigate to="/login" replace />
  return (
    <AppShell>
      <Outlet />
    </AppShell>
  )
}
```

### 3.4 — VERIFICATION for Step 3

```bash
cat ~/DCC/FRONT/src/main.jsx  # Must show Provider, BrowserRouter, App import
cat ~/DCC/FRONT/src/App.jsx   # Must show all 5 routes
cat ~/DCC/FRONT/src/components/Auth/PrivateRoute.jsx  # Must show AppShell wrapping Outlet
```

✅ Proceed to Step 4.

---

## STEP 4 — Layout Components (AppShell, Sidebar, Topbar)

### 4.1 — Create `src/components/Layout/AppShell.jsx`

```jsx
import Sidebar from './Sidebar'
import Topbar  from './Topbar'

export default function AppShell({ children }) {
  return (
    <div className="bg-surface h-screen flex overflow-hidden">
      {/* Sidebar: fixed, 220px wide, full height */}
      <Sidebar />

      {/* Main area: offset by sidebar width */}
      <div className="flex flex-col flex-1 ml-[220px] h-screen overflow-hidden">
        <Topbar />
        {/* Page content below topbar */}
        <main className="flex-1 mt-[52px] overflow-hidden">
          {children}
        </main>
      </div>
    </div>
  )
}
```

### 4.2 — Create `src/components/Layout/Sidebar.jsx`

```jsx
import { NavLink } from 'react-router-dom'
import { useSelector } from 'react-redux'

const NAV_ITEMS = [
  { to: '/',              icon: 'dashboard',  label: 'Dashboard' },
  { to: '/board',         icon: 'assignment', label: 'My Tasks'  },
  { to: '/board/b1',      icon: 'grid_view',  label: 'Boards'    },
  { to: '/team',          icon: 'group',      label: 'Team'      },
  { to: '/notifications', icon: 'notifications', label: 'Notifications' },
]

export default function Sidebar() {
  const user = useSelector(s => s.auth.user)

  return (
    <aside className="
      hidden md:flex flex-col
      fixed left-0 top-0 h-full w-[220px]
      bg-surface-container-low border-r border-outline-variant
      py-4 z-20
    ">
      {/* Brand */}
      <div className="px-4 mb-6 flex items-center gap-3">
        <div className="w-8 h-8 rounded bg-primary-container text-on-primary-container flex items-center justify-center">
          <span className="material-symbols-outlined text-[18px]">widgets</span>
        </div>
        <div>
          <div className="font-headline-lg text-headline-lg text-on-surface font-semibold">G6 Workspace</div>
          <div className="text-[11px] text-on-surface-variant font-mono">Productivity Engine</div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 flex flex-col gap-[2px] px-2">
        {NAV_ITEMS.map(({ to, icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2 rounded transition-all duration-150 text-body-sm
               border-l-2 ${isActive
                ? 'border-primary text-on-surface bg-surface-container-high font-medium'
                : 'border-transparent text-on-surface-variant hover:text-on-surface hover:bg-surface-container-highest'
               }`
            }
          >
            <span className="material-symbols-outlined text-[18px]">{icon}</span>
            {label}
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div className="mt-auto pt-4 border-t border-outline-variant flex flex-col gap-[2px] px-2 mx-2">
        <div className="flex items-center gap-3 px-3 py-2 text-on-surface-variant text-body-sm">
          <div className="w-6 h-6 rounded-full bg-surface-container-highest border border-outline-variant flex items-center justify-center text-[10px] text-on-surface-variant font-mono">
            {user?.name?.[0]?.toUpperCase() || 'U'}
          </div>
          <span className="truncate">{user?.name || 'User'}</span>
        </div>
      </div>
    </aside>
  )
}
```

### 4.3 — Create `src/components/Layout/Topbar.jsx`

```jsx
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate, Link } from 'react-router-dom'
import { logout } from '../../store/authSlice'

export default function Topbar() {
  const dispatch   = useDispatch()
  const navigate   = useNavigate()
  const user       = useSelector(s => s.auth.user)
  const unreadCount = useSelector(s => s.notifications.list.filter(n => !n.read).length)

  const handleLogout = () => {
    dispatch(logout())
    navigate('/login')
  }

  return (
    <header className="
      fixed top-0 right-0 left-[220px]
      h-[52px] bg-surface border-b border-outline-variant
      flex items-center justify-between px-4 z-30
    ">
      {/* Left: title */}
      <div className="font-headline-xl text-headline-xl font-bold text-on-surface">G6 Kanban</div>

      {/* Center: search */}
      <div className="flex-1 max-w-md mx-4 hidden sm:block">
        <div className="relative flex items-center">
          <span className="material-symbols-outlined absolute left-2 text-on-surface-variant text-[18px]">search</span>
          <input
            type="text"
            placeholder="Search tasks, boards, or members..."
            className="
              w-full bg-surface-container-lowest border border-outline-variant
              text-on-surface text-body-sm font-sans
              rounded pl-8 pr-3 py-1.5
              focus:outline-none focus:border-primary transition-colors
            "
          />
        </div>
      </div>

      {/* Right: icons + avatar */}
      <div className="flex items-center gap-2">
        {/* Notifications bell */}
        <Link
          to="/notifications"
          className="relative w-8 h-8 flex items-center justify-center text-on-surface-variant hover:bg-surface-container-high rounded transition-colors"
        >
          <span className="material-symbols-outlined text-[20px]">notifications</span>
          {unreadCount > 0 && (
            <span className="absolute top-1 right-1 w-2 h-2 bg-error rounded-full border border-surface" />
          )}
        </Link>

        {/* Avatar + logout */}
        <button
          onClick={handleLogout}
          title="Logout"
          className="w-8 h-8 rounded-full bg-surface-container-highest border border-outline-variant flex items-center justify-center text-on-surface-variant hover:border-primary transition-colors ml-1"
        >
          {user?.name?.[0]?.toUpperCase() || 'U'}
        </button>
      </div>
    </header>
  )
}
```

### 4.4 — VERIFICATION for Step 4

```bash
ls ~/DCC/FRONT/src/components/Layout/
# Must show: AppShell.jsx Sidebar.jsx Topbar.jsx
ls ~/DCC/FRONT/src/components/Auth/
# Must show: PrivateRoute.jsx
```

✅ Proceed to Step 5.

---

## STEP 5 — LoginPage

Match the design from `login_register/screen.png` exactly. Dark card, centered, tabs for Sign In / Create Account, G6 Kanban logo, DM Sans fonts, G6 colors.

### 5.1 — Write `src/pages/LoginPage.jsx`

```jsx
import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { loginUser, registerUser, clearError } from '../store/authSlice'

export default function LoginPage() {
  const dispatch  = useDispatch()
  const navigate  = useNavigate()
  const { loading, error } = useSelector(s => s.auth)

  const [tab,      setTab]      = useState('signin')  // 'signin' | 'register'
  const [name,     setName]     = useState('')
  const [email,    setEmail]    = useState('')
  const [password, setPassword] = useState('')

  const switchTab = (t) => {
    setTab(t)
    dispatch(clearError())
    setName(''); setEmail(''); setPassword('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (tab === 'signin') {
      const res = await dispatch(loginUser({ email, password }))
      if (res.meta.requestStatus === 'fulfilled') navigate('/')
    } else {
      const res = await dispatch(registerUser({ name, email, password }))
      if (res.meta.requestStatus === 'fulfilled') navigate('/')
    }
  }

  return (
    <div className="bg-background min-h-screen flex items-center justify-center p-4">
      <main className="w-full max-w-[400px]">
        <div className="bg-surface border border-outline-variant rounded-xl p-8 flex flex-col">

          {/* Logo */}
          <div className="flex flex-col items-center mb-8 gap-2">
            <div className="w-12 h-12 bg-primary rounded-lg flex items-center justify-center mb-2">
              <span
                className="material-symbols-outlined text-on-primary text-[28px] fill"
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                view_kanban
              </span>
            </div>
            <h1 className="font-headline-2xl text-headline-2xl text-on-surface tracking-tight">G6 Kanban</h1>
            <p className="font-body-sm text-body-sm text-on-surface-variant">Productivity Engine Workspace</p>
          </div>

          {/* Tab Switcher */}
          <div className="flex border-b border-outline-variant mb-6 relative">
            {[
              { id: 'signin',   label: 'Sign in' },
              { id: 'register', label: 'Create account' },
            ].map(t => (
              <button
                key={t.id}
                onClick={() => switchTab(t.id)}
                className={`flex-1 pb-3 font-headline-lg text-headline-lg text-center transition-colors relative
                  ${tab === t.id ? 'text-primary' : 'text-on-surface-variant hover:text-on-surface'}`}
              >
                {t.label}
                {tab === t.id && (
                  <div className="absolute bottom-[-1px] left-0 w-full h-[2px] bg-primary rounded-t-sm" />
                )}
              </button>
            ))}
          </div>

          {/* Error */}
          {error && (
            <div className="mb-4 px-3 py-2 bg-error-container text-error text-body-sm rounded border border-error/30">
              {error}
            </div>
          )}

          {/* Form */}
          <div className="flex flex-col gap-5">

            {/* Name (register only) */}
            {tab === 'register' && (
              <div className="flex flex-col gap-2">
                <label className="font-label-mono-bold text-label-mono-bold text-outline uppercase tracking-wider">
                  Full Name
                </label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-[18px]">person</span>
                  <input
                    type="text"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="Jane Doe"
                    required
                    className="
                      w-full bg-surface-container-lowest border border-outline-variant rounded-lg
                      pl-10 pr-4 py-3 font-body-base text-body-base text-on-surface
                      placeholder:text-outline focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary
                      transition-all
                    "
                  />
                </div>
              </div>
            )}

            {/* Email */}
            <div className="flex flex-col gap-2">
              <label className="font-label-mono-bold text-label-mono-bold text-outline uppercase tracking-wider">
                Email Address
              </label>
              <div className="relative">
                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-[18px]">mail</span>
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  required
                  className="
                    w-full bg-surface-container-lowest border border-outline-variant rounded-lg
                    pl-10 pr-4 py-3 font-body-base text-body-base text-on-surface
                    placeholder:text-outline focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary
                    transition-all
                  "
                />
              </div>
            </div>

            {/* Password */}
            <div className="flex flex-col gap-2">
              <div className="flex justify-between items-center">
                <label className="font-label-mono-bold text-label-mono-bold text-outline uppercase tracking-wider">
                  Password
                </label>
                {tab === 'signin' && (
                  <a href="#" className="font-body-sm text-body-sm text-primary hover:text-primary-fixed transition-colors">
                    Forgot password?
                  </a>
                )}
              </div>
              <div className="relative">
                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-[18px]">lock</span>
                <input
                  type="password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="
                    w-full bg-surface-container-lowest border border-outline-variant rounded-lg
                    pl-10 pr-4 py-3 font-body-base text-body-base text-on-surface
                    placeholder:text-outline focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary
                    transition-all
                  "
                />
              </div>
            </div>

            {/* Submit */}
            <button
              onClick={handleSubmit}
              disabled={loading}
              className="
                w-full py-3 bg-primary text-on-primary font-headline-lg text-headline-lg rounded-lg
                hover:bg-primary-fixed transition-colors disabled:opacity-50 disabled:cursor-not-allowed
                mt-1
              "
            >
              {loading
                ? 'Please wait...'
                : tab === 'signin' ? 'Sign in' : 'Create account'
              }
            </button>
          </div>

          {/* Demo credentials hint */}
          <p className="mt-6 text-center font-label-mono text-label-mono text-on-surface-variant">
            Demo: alice@g6.dev / password123
          </p>
        </div>
      </main>
    </div>
  )
}
```

### 5.2 — VERIFICATION for Step 5

Start the container and check:
```bash
cd ~/DCC/FRONT && docker compose up -d
# Wait ~30 seconds for npm install and Vite to start
docker compose logs -f --tail 50
# Wait until you see: "VITE v5.x ready" and "JSON Server running on port 3001"
```
Then open `http://localhost:5173/login` in a browser.

✅ Must show: dark page, G6 Kanban logo, Sign in / Create account tabs, email + password inputs.
✅ Login with `alice@g6.dev` / `password123` — must redirect to `/`.

---

## STEP 6 — UI Utility Components

### 6.1 — Create `src/components/UI/Spinner.jsx`

```jsx
export default function Spinner({ size = 'md' }) {
  const s = size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-10 h-10' : 'w-6 h-6'
  return (
    <div className={`${s} border-2 border-outline-variant border-t-primary rounded-full animate-spin`} />
  )
}
```

### 6.2 — Create `src/components/UI/Avatar.jsx`

```jsx
const COLORS = [
  'bg-primary text-on-primary',
  'bg-tertiary text-on-tertiary',
  'bg-secondary-container text-on-secondary-container',
  'bg-error-container text-error',
]

export default function Avatar({ name = '', size = 'sm' }) {
  const idx   = (name.charCodeAt(0) || 0) % COLORS.length
  const color = COLORS[idx]
  const dim   = size === 'lg' ? 'w-10 h-10 text-[14px]' : size === 'md' ? 'w-8 h-8 text-[12px]' : 'w-6 h-6 text-[10px]'
  return (
    <div className={`${dim} ${color} rounded-full flex items-center justify-center font-mono font-bold select-none border border-outline-variant`}>
      {name?.[0]?.toUpperCase() || '?'}
    </div>
  )
}
```

### 6.3 — Create `src/components/UI/Badge.jsx`

```jsx
const VARIANTS = {
  high:   'bg-error/20 text-error',
  medium: 'bg-tertiary/20 text-tertiary',
  low:    'bg-secondary-container text-on-secondary-container',
  default:'bg-surface-container-highest text-on-surface-variant',
}

export default function Badge({ label, variant = 'default' }) {
  const cls = VARIANTS[variant] || VARIANTS.default
  return (
    <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-label-mono font-mono ${cls}`}>
      {label}
    </span>
  )
}
```

### 6.4 — Create `src/components/UI/Modal.jsx`

```jsx
import { useEffect } from 'react'

export default function Modal({ title, onClose, children }) {
  // Close on Escape
  useEffect(() => {
    const fn = (e) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', fn)
    return () => document.removeEventListener('keydown', fn)
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60"
      onClick={onClose}
    >
      <div
        className="bg-surface-container border border-outline-variant rounded-xl w-full max-w-md mx-4 p-6 shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-headline-xl text-headline-xl text-on-surface">{title}</h2>
          <button
            onClick={onClose}
            className="text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high rounded p-1 transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}
```

### 6.5 — VERIFICATION for Step 6

```bash
ls ~/DCC/FRONT/src/components/UI/
# Must show: Spinner.jsx Avatar.jsx Badge.jsx Modal.jsx
```

✅ Proceed to Step 7.

---

## STEP 7 — DashboardPage

Matches `dashboard/screen.png`: sidebar + topbar (from AppShell), main content with board cards grid and stats.

### 7.1 — Write `src/pages/DashboardPage.jsx`

```jsx
import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useNavigate } from 'react-router-dom'
import { fetchBoards, createBoard, deleteBoard } from '../store/boardsSlice'
import { fetchNotifications } from '../store/notificationsSlice'
import Modal from '../components/UI/Modal'
import Spinner from '../components/UI/Spinner'

const COLOR_ACCENT = {
  primary:  'border-l-primary',
  error:    'border-l-error',
  tertiary: 'border-l-tertiary',
  secondary:'border-l-secondary',
}

export default function DashboardPage() {
  const dispatch  = useDispatch()
  const navigate  = useNavigate()
  const user      = useSelector(s => s.auth.user)
  const { list: boards, loading } = useSelector(s => s.boards)
  const tasks      = useSelector(s => s.tasks.list)
  const notifications = useSelector(s => s.notifications.list)

  const [showCreate, setShowCreate] = useState(false)
  const [newTitle,   setNewTitle]   = useState('')
  const [newDesc,    setNewDesc]    = useState('')

  useEffect(() => {
    dispatch(fetchBoards())
    if (user?.id) dispatch(fetchNotifications(user.id))
  }, [dispatch, user])

  const handleCreate = async () => {
    if (!newTitle.trim()) return
    const res = await dispatch(createBoard({
      title: newTitle.trim(),
      description: newDesc.trim(),
      teamId: 't1',
      ownerId: user.id,
      color: 'primary',
    }))
    if (res.meta.requestStatus === 'fulfilled') {
      setShowCreate(false); setNewTitle(''); setNewDesc('')
      navigate(`/board/${res.payload.id}`)
    }
  }

  const handleDelete = async (e, id) => {
    e.preventDefault(); e.stopPropagation()
    if (window.confirm('Delete this board?')) dispatch(deleteBoard(id))
  }

  const unread = notifications.filter(n => !n.read).length

  return (
    <div className="flex flex-col h-full overflow-y-auto px-6 py-6 pb-20">

      {/* Welcome */}
      <section className="mb-8">
        <h2 className="font-headline-2xl text-headline-2xl text-on-surface mb-1">
          Good morning, {user?.name?.split(' ')[0] || 'there'} 👋
        </h2>
        <p className="font-body-sm text-body-sm text-on-surface-variant">
          Here's what's happening across your workspace today.
        </p>
      </section>

      {/* Stats */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-10">
        {[
          { icon: 'grid_view',     label: 'Boards',       value: boards.length },
          { icon: 'task_alt',      label: 'Total Tasks',  value: tasks.length  },
          { icon: 'notifications', label: 'Unread',       value: unread        },
          { icon: 'group',         label: 'Team Members', value: 3             },
        ].map(({ icon, label, value }) => (
          <div key={label} className="bg-surface-container border border-outline-variant rounded p-4 flex flex-col gap-2">
            <span className="material-symbols-outlined text-primary text-[20px]">{icon}</span>
            <div className="font-headline-xl text-headline-xl text-on-surface">{value}</div>
            <div className="font-label-mono text-label-mono text-on-surface-variant">{label}</div>
          </div>
        ))}
      </section>

      {/* Boards */}
      <section className="mb-10">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-headline-lg text-headline-lg text-on-surface flex items-center gap-2">
            <span className="material-symbols-outlined text-primary text-[18px]">view_kanban</span>
            Your Boards
          </h3>
          <button
            onClick={() => setShowCreate(true)}
            className="flex items-center gap-1 px-3 py-1.5 bg-primary text-on-primary text-body-sm font-sans rounded hover:bg-primary-fixed transition-colors"
          >
            <span className="material-symbols-outlined text-[16px]">add</span>
            New Board
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center py-10"><Spinner /></div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {boards.map(board => (
              <Link
                key={board.id}
                to={`/board/${board.id}`}
                className={`
                  bg-surface-container border border-outline-variant border-l-[3px]
                  ${COLOR_ACCENT[board.color] || 'border-l-primary'}
                  rounded p-4 flex flex-col justify-between
                  hover:border-outline transition-colors cursor-pointer group
                  min-h-[90px]
                `}
              >
                <div className="flex justify-between items-start">
                  <h4 className="font-body-base font-medium text-on-surface group-hover:text-primary transition-colors truncate pr-2">
                    {board.title}
                  </h4>
                  <button
                    onClick={e => handleDelete(e, board.id)}
                    className="opacity-0 group-hover:opacity-100 text-on-surface-variant hover:text-error transition-all p-0.5 rounded"
                  >
                    <span className="material-symbols-outlined text-[16px]">delete</span>
                  </button>
                </div>
                <div className="flex justify-between items-end mt-3">
                  <span className="font-label-mono text-label-mono text-on-surface-variant">{board.description || 'No description'}</span>
                  <span className="font-label-mono text-label-mono text-on-surface-variant">{board.columnOrder?.length || 0} columns</span>
                </div>
              </Link>
            ))}

            {/* Add board card */}
            <button
              onClick={() => setShowCreate(true)}
              className="
                bg-surface border border-dashed border-outline-variant rounded p-4
                flex items-center justify-center gap-2
                text-on-surface-variant hover:border-primary hover:text-primary
                transition-colors cursor-pointer min-h-[90px]
              "
            >
              <span className="material-symbols-outlined text-[20px]">add</span>
              <span className="font-body-base">New Board</span>
            </button>
          </div>
        )}
      </section>

      {/* Create Board Modal */}
      {showCreate && (
        <Modal title="Create New Board" onClose={() => setShowCreate(false)}>
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <label className="font-label-mono-bold text-label-mono-bold text-outline uppercase tracking-wider">
                Board Title *
              </label>
              <input
                type="text"
                value={newTitle}
                onChange={e => setNewTitle(e.target.value)}
                placeholder="e.g. Q4 Roadmap"
                autoFocus
                className="
                  bg-surface-container-lowest border border-outline-variant rounded
                  px-3 py-2 text-on-surface font-body-base text-body-base
                  focus:outline-none focus:border-primary transition-colors
                "
              />
            </div>
            <div className="flex flex-col gap-2">
              <label className="font-label-mono-bold text-label-mono-bold text-outline uppercase tracking-wider">
                Description
              </label>
              <input
                type="text"
                value={newDesc}
                onChange={e => setNewDesc(e.target.value)}
                placeholder="Optional description"
                className="
                  bg-surface-container-lowest border border-outline-variant rounded
                  px-3 py-2 text-on-surface font-body-base text-body-base
                  focus:outline-none focus:border-primary transition-colors
                "
              />
            </div>
            <div className="flex justify-end gap-3 mt-2">
              <button
                onClick={() => setShowCreate(false)}
                className="px-4 py-2 text-on-surface-variant hover:text-on-surface text-body-sm border border-outline-variant rounded hover:bg-surface-container-high transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleCreate}
                disabled={!newTitle.trim()}
                className="px-4 py-2 bg-primary text-on-primary text-body-sm rounded hover:bg-primary-fixed transition-colors disabled:opacity-50"
              >
                Create Board
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
```

### 7.2 — VERIFICATION for Step 7

Open `http://localhost:5173/` after logging in.
✅ Must show: Welcome message, 4 stat cards, board cards grid, "New Board" button.
✅ Clicking a board card must navigate to `/board/:id`.
✅ Clicking "New Board" must open the creation modal.

---

## STEP 8 — Kanban Board Components

### 8.1 — Create `src/components/Board/KanbanCard.jsx`

```jsx
import { useSortable } from '@dnd-kit/sortable'
import { CSS }         from '@dnd-kit/utilities'
import { useDispatch } from 'react-redux'
import { selectTask }  from '../../store/tasksSlice'
import Badge           from '../UI/Badge'
import Avatar          from '../UI/Avatar'

const PRIORITY_VARIANT = { high: 'high', medium: 'medium', low: 'low' }

export default function KanbanCard({ task, members = [] }) {
  const dispatch = useDispatch()
  const {
    attributes, listeners, setNodeRef,
    transform, transition, isDragging,
  } = useSortable({ id: task.id })

  const style = {
    transform:  CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  }

  const assignees = (task.assigneeIds || [])
    .map(id => members.find(m => m.id === id))
    .filter(Boolean)

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={() => dispatch(selectTask(task.id))}
      className="
        bg-surface-container border border-outline-variant rounded p-3
        cursor-grab active:cursor-grabbing
        hover:border-outline transition-colors
        flex flex-col gap-2 select-none
      "
    >
      {/* Tags */}
      {task.tags?.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {task.tags.map(tag => (
            <span key={tag} className="px-1.5 py-0.5 bg-secondary-container text-on-secondary-container font-mono text-label-mono rounded">
              {tag}
            </span>
          ))}
        </div>
      )}

      {/* Title */}
      <p className="font-body-base text-body-base text-on-surface leading-snug">{task.title}</p>

      {/* Footer */}
      <div className="flex items-center justify-between mt-1">
        <div className="flex items-center gap-1">
          {task.priority && (
            <Badge label={task.priority} variant={PRIORITY_VARIANT[task.priority]} />
          )}
          {task.comments?.length > 0 && (
            <span className="flex items-center gap-0.5 font-label-mono text-label-mono text-on-surface-variant">
              <span className="material-symbols-outlined text-[12px]">chat_bubble</span>
              {task.comments.length}
            </span>
          )}
          {task.dueDate && (
            <span className="font-label-mono text-label-mono text-on-surface-variant flex items-center gap-0.5">
              <span className="material-symbols-outlined text-[12px]">schedule</span>
              {new Date(task.dueDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}
            </span>
          )}
        </div>
        <div className="flex -space-x-1">
          {assignees.slice(0, 3).map(m => <Avatar key={m.id} name={m.name} size="sm" />)}
        </div>
      </div>
    </div>
  )
}
```

### 8.2 — Create `src/components/Board/KanbanColumn.jsx`

```jsx
import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { useDispatch } from 'react-redux'
import { useState } from 'react'
import { deleteColumn } from '../../store/boardsSlice'
import { createTask }   from '../../store/tasksSlice'
import { updateColumnTaskIds } from '../../store/boardsSlice'
import KanbanCard from './KanbanCard'

export default function KanbanColumn({ column, tasks, members, boardId }) {
  const dispatch = useDispatch()
  const [addingTask, setAddingTask] = useState(false)
  const [taskTitle,  setTaskTitle]  = useState('')

  const { setNodeRef } = useDroppable({ id: column.id })

  const handleAddTask = async () => {
    if (!taskTitle.trim()) return
    const res = await dispatch(createTask({
      title:       taskTitle.trim(),
      columnId:    column.id,
      boardId,
      priority:    'medium',
      assigneeIds: [],
      tags:        [],
      description: '',
      dueDate:     null,
    }))
    if (res.meta.requestStatus === 'fulfilled') {
      const newTaskIds = [...(column.taskIds || []), res.payload.id]
      await dispatch(updateColumnTaskIds({ columnId: column.id, taskIds: newTaskIds }))
      setTaskTitle(''); setAddingTask(false)
    }
  }

  const handleDeleteCol = () => {
    if (window.confirm(`Delete column "${column.title}" and all its tasks?`))
      dispatch(deleteColumn({ columnId: column.id, boardId }))
  }

  return (
    <div className="w-[280px] shrink-0 flex flex-col h-full max-h-full">
      {/* Column Header */}
      <div className="flex items-center justify-between px-1 mb-3">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-surface-variant" />
          <h3 className="font-headline-lg text-headline-lg text-on-surface font-medium">{column.title}</h3>
          <span className="font-label-mono text-label-mono text-on-surface-variant bg-surface-container-high px-1.5 py-0.5 rounded">
            {tasks.length}
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setAddingTask(true)}
            className="p-1 text-on-surface-variant hover:text-primary hover:bg-surface-container-high rounded transition-colors"
          >
            <span className="material-symbols-outlined text-[16px]">add</span>
          </button>
          <button
            onClick={handleDeleteCol}
            className="p-1 text-on-surface-variant hover:text-error hover:bg-surface-container-high rounded transition-colors"
          >
            <span className="material-symbols-outlined text-[16px]">delete</span>
          </button>
        </div>
      </div>

      {/* Droppable task list */}
      <div
        ref={setNodeRef}
        className="flex-1 overflow-y-auto flex flex-col gap-2 pb-4 pr-1"
      >
        <SortableContext items={tasks.map(t => t.id)} strategy={verticalListSortingStrategy}>
          {tasks.map(task => (
            <KanbanCard key={task.id} task={task} members={members} />
          ))}
        </SortableContext>

        {/* Quick-add task inline form */}
        {addingTask ? (
          <div className="bg-surface-container border border-outline-variant rounded p-2 flex flex-col gap-2 mt-1">
            <input
              autoFocus
              type="text"
              value={taskTitle}
              onChange={e => setTaskTitle(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') handleAddTask(); if (e.key === 'Escape') setAddingTask(false) }}
              placeholder="Task title..."
              className="
                bg-surface-container-lowest border border-outline-variant rounded
                px-2 py-1.5 text-on-surface font-body-sm text-body-sm
                focus:outline-none focus:border-primary transition-colors
              "
            />
            <div className="flex gap-2">
              <button onClick={handleAddTask} className="flex-1 py-1 bg-primary text-on-primary text-body-sm rounded hover:bg-primary-fixed transition-colors">
                Add
              </button>
              <button onClick={() => setAddingTask(false)} className="flex-1 py-1 border border-outline-variant text-on-surface-variant text-body-sm rounded hover:bg-surface-container-high transition-colors">
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => setAddingTask(true)}
            className="flex items-center gap-2 p-2 text-on-surface-variant text-body-sm hover:text-primary hover:bg-surface-container-high rounded transition-colors mt-1"
          >
            <span className="material-symbols-outlined text-[16px]">add</span>
            Add task
          </button>
        )}
      </div>
    </div>
  )
}
```

### 8.3 — Create `src/components/Board/AddColumnModal.jsx`

```jsx
import { useState } from 'react'
import { useDispatch } from 'react-redux'
import { addColumn } from '../../store/boardsSlice'
import Modal from '../UI/Modal'

export default function AddColumnModal({ boardId, onClose }) {
  const dispatch = useDispatch()
  const [title, setTitle] = useState('')

  const handleAdd = async () => {
    if (!title.trim()) return
    await dispatch(addColumn({ boardId, title: title.trim() }))
    onClose()
  }

  return (
    <Modal title="Add Column" onClose={onClose}>
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <label className="font-label-mono-bold text-label-mono-bold text-outline uppercase tracking-wider">Column Title</label>
          <input
            autoFocus
            type="text"
            value={title}
            onChange={e => setTitle(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') handleAdd(); if (e.key === 'Escape') onClose() }}
            placeholder="e.g. In Progress"
            className="
              bg-surface-container-lowest border border-outline-variant rounded
              px-3 py-2 text-on-surface font-body-base text-body-base
              focus:outline-none focus:border-primary transition-colors
            "
          />
        </div>
        <div className="flex justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 text-on-surface-variant border border-outline-variant rounded hover:bg-surface-container-high text-body-sm transition-colors">
            Cancel
          </button>
          <button onClick={handleAdd} disabled={!title.trim()} className="px-4 py-2 bg-primary text-on-primary text-body-sm rounded hover:bg-primary-fixed transition-colors disabled:opacity-50">
            Add Column
          </button>
        </div>
      </div>
    </Modal>
  )
}
```

### 8.4 — VERIFICATION for Step 8

```bash
ls ~/DCC/FRONT/src/components/Board/
# Must show: KanbanCard.jsx KanbanColumn.jsx AddColumnModal.jsx
```

✅ Proceed to Step 9.

---

## STEP 9 — Task Detail Panel & Comment Components

### 9.1 — Create `src/components/Task/CommentItem.jsx`

```jsx
import Avatar from '../UI/Avatar'

export default function CommentItem({ comment, authorName }) {
  const date = new Date(comment.createdAt)
  const timeStr = date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }) + ' · ' +
    date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })

  return (
    <div className="flex gap-3">
      <Avatar name={authorName} size="sm" />
      <div className="flex-1">
        <div className="flex items-center gap-2 mb-1">
          <span className="font-body-base font-medium text-on-surface text-body-base">{authorName || 'Unknown'}</span>
          <span className="font-label-mono text-label-mono text-on-surface-variant">{timeStr}</span>
        </div>
        <p className="font-body-base text-body-base text-on-surface-variant leading-relaxed">{comment.text}</p>
      </div>
    </div>
  )
}
```

### 9.2 — Create `src/components/Task/TaskDetailPanel.jsx`

```jsx
import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { clearSelection, updateTask, deleteTask, addComment } from '../../store/tasksSlice'
import { updateColumnTaskIds } from '../../store/boardsSlice'
import CommentItem from './CommentItem'
import Badge       from '../UI/Badge'
import Avatar      from '../UI/Avatar'

const PRIORITIES = ['low', 'medium', 'high']

export default function TaskDetailPanel() {
  const dispatch   = useDispatch()
  const taskId     = useSelector(s => s.tasks.selectedTaskId)
  const task       = useSelector(s => s.tasks.list.find(t => t.id === taskId))
  const members    = useSelector(s => s.teams.users)
  const currentUser = useSelector(s => s.auth.user)
  const columns    = useSelector(s => s.boards.columns)

  const [commentText, setCommentText] = useState('')
  const [editing, setEditing]         = useState(false)
  const [editTitle, setEditTitle]     = useState('')

  if (!task) return null

  const assignees = (task.assigneeIds || []).map(id => members.find(m => m.id === id)).filter(Boolean)

  const handleClose = () => dispatch(clearSelection())

  const handleDelete = async () => {
    if (!window.confirm('Delete this task?')) return
    // Remove from column
    const col = columns.find(c => c.id === task.columnId)
    if (col) await dispatch(updateColumnTaskIds({ columnId: col.id, taskIds: col.taskIds.filter(id => id !== task.id) }))
    await dispatch(deleteTask(task.id))
    dispatch(clearSelection())
  }

  const handleSaveTitle = async () => {
    if (editTitle.trim() && editTitle !== task.title)
      await dispatch(updateTask({ id: task.id, title: editTitle.trim() }))
    setEditing(false)
  }

  const handlePriority = (priority) => dispatch(updateTask({ id: task.id, priority }))

  const handleToggleAssignee = (userId) => {
    const current = task.assigneeIds || []
    const updated = current.includes(userId) ? current.filter(id => id !== userId) : [...current, userId]
    dispatch(updateTask({ id: task.id, assigneeIds: updated }))
  }

  const handleComment = async () => {
    if (!commentText.trim()) return
    await dispatch(addComment({ taskId: task.id, comment: { authorId: currentUser.id, text: commentText.trim() } }))
    setCommentText('')
  }

  return (
    <>
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/40 z-30" onClick={handleClose} />

      {/* Slide-in panel */}
      <div className="absolute right-0 top-0 bottom-0 w-full sm:w-[420px] bg-surface-container z-40 border-l border-outline-variant flex flex-col">

        {/* Panel Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-outline-variant shrink-0">
          <div className="flex items-center gap-2 text-on-surface-variant font-label-mono text-label-mono">
            <span className="material-symbols-outlined text-[16px]">grid_view</span>
            Task Detail
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleDelete}
              className="p-1 text-on-surface-variant hover:text-error rounded transition-colors"
              title="Delete task"
            >
              <span className="material-symbols-outlined text-[18px]">delete</span>
            </button>
            <button
              onClick={handleClose}
              className="p-1 text-on-surface-variant hover:text-on-surface rounded transition-colors"
            >
              <span className="material-symbols-outlined text-[20px]">close</span>
            </button>
          </div>
        </div>

        {/* Panel Body */}
        <div className="flex-1 overflow-y-auto flex flex-col gap-5 px-5 py-5">

          {/* Title */}
          <div>
            {editing ? (
              <div className="flex gap-2">
                <input
                  autoFocus
                  value={editTitle}
                  onChange={e => setEditTitle(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') handleSaveTitle(); if (e.key === 'Escape') setEditing(false) }}
                  className="flex-1 bg-surface-container-lowest border border-primary rounded px-2 py-1 text-on-surface font-body-base text-body-base focus:outline-none"
                />
                <button onClick={handleSaveTitle} className="px-3 py-1 bg-primary text-on-primary text-body-sm rounded hover:bg-primary-fixed transition-colors">Save</button>
              </div>
            ) : (
              <h2
                onClick={() => { setEditing(true); setEditTitle(task.title) }}
                className="font-headline-xl text-headline-xl text-on-surface cursor-text hover:bg-surface-container-high px-1 py-0.5 rounded -mx-1 transition-colors"
                title="Click to edit"
              >
                {task.title}
              </h2>
            )}
          </div>

          {/* Priority */}
          <div className="flex flex-col gap-2">
            <label className="font-label-mono-bold text-label-mono-bold text-outline uppercase tracking-wider">Priority</label>
            <div className="flex gap-2">
              {PRIORITIES.map(p => (
                <button
                  key={p}
                  onClick={() => handlePriority(p)}
                  className={`px-3 py-1 rounded font-label-mono text-label-mono border transition-colors capitalize
                    ${task.priority === p
                      ? 'bg-primary text-on-primary border-primary'
                      : 'border-outline-variant text-on-surface-variant hover:bg-surface-container-high'
                    }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          {/* Description */}
          <div className="flex flex-col gap-2">
            <label className="font-label-mono-bold text-label-mono-bold text-outline uppercase tracking-wider">Description</label>
            <textarea
              defaultValue={task.description}
              onBlur={e => dispatch(updateTask({ id: task.id, description: e.target.value }))}
              placeholder="Add a description..."
              rows={3}
              className="
                bg-surface-container-lowest border border-outline-variant rounded
                px-3 py-2 text-on-surface font-body-base text-body-base resize-none
                focus:outline-none focus:border-primary transition-colors
              "
            />
          </div>

          {/* Assignees */}
          <div className="flex flex-col gap-2">
            <label className="font-label-mono-bold text-label-mono-bold text-outline uppercase tracking-wider">Assignees</label>
            <div className="flex flex-wrap gap-2">
              {members.map(m => {
                const assigned = (task.assigneeIds || []).includes(m.id)
                return (
                  <button
                    key={m.id}
                    onClick={() => handleToggleAssignee(m.id)}
                    className={`flex items-center gap-2 px-2 py-1 rounded border transition-colors text-body-sm
                      ${assigned
                        ? 'border-primary bg-primary/10 text-primary'
                        : 'border-outline-variant text-on-surface-variant hover:bg-surface-container-high'
                      }`}
                  >
                    <Avatar name={m.name} size="sm" />
                    {m.name}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Tags */}
          <div className="flex flex-col gap-2">
            <label className="font-label-mono-bold text-label-mono-bold text-outline uppercase tracking-wider">Tags</label>
            <div className="flex flex-wrap gap-2">
              {(task.tags || []).map(tag => (
                <span key={tag} className="flex items-center gap-1 px-2 py-0.5 bg-secondary-container text-on-secondary-container font-mono text-label-mono rounded">
                  {tag}
                  <button
                    onClick={() => dispatch(updateTask({ id: task.id, tags: task.tags.filter(t => t !== tag) }))}
                    className="text-on-surface-variant hover:text-error"
                  >
                    <span className="material-symbols-outlined text-[12px]">close</span>
                  </button>
                </span>
              ))}
            </div>
          </div>

          {/* Divider */}
          <div className="border-t border-outline-variant" />

          {/* Comments */}
          <div className="flex flex-col gap-3">
            <label className="font-label-mono-bold text-label-mono-bold text-outline uppercase tracking-wider">
              Comments ({task.comments?.length || 0})
            </label>
            {(task.comments || []).map(c => {
              const author = members.find(m => m.id === c.authorId)
              return <CommentItem key={c.id} comment={c} authorName={author?.name} />
            })}
          </div>
        </div>

        {/* Comment Input */}
        <div className="px-5 py-4 border-t border-outline-variant shrink-0">
          <div className="flex gap-2">
            <Avatar name={currentUser?.name} size="sm" />
            <div className="flex-1 flex gap-2">
              <input
                type="text"
                value={commentText}
                onChange={e => setCommentText(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') handleComment() }}
                placeholder="Add a comment..."
                className="
                  flex-1 bg-surface-container-lowest border border-outline-variant rounded
                  px-3 py-2 text-on-surface font-body-base text-body-base
                  focus:outline-none focus:border-primary transition-colors
                "
              />
              <button
                onClick={handleComment}
                disabled={!commentText.trim()}
                className="px-3 py-2 bg-primary text-on-primary rounded hover:bg-primary-fixed transition-colors disabled:opacity-40"
              >
                <span className="material-symbols-outlined text-[18px]">send</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
```

### 9.3 — VERIFICATION for Step 9

```bash
ls ~/DCC/FRONT/src/components/Task/
# Must show: CommentItem.jsx TaskDetailPanel.jsx
```

✅ Proceed to Step 10.

---

## STEP 10 — BoardPage (full Kanban with drag-and-drop)

### 10.1 — Write `src/pages/BoardPage.jsx`

```jsx
import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import {
  DndContext, PointerSensor, useSensor, useSensors,
  closestCorners, DragOverlay,
} from '@dnd-kit/core'
import { arrayMove } from '@dnd-kit/sortable'

import {
  fetchBoards, fetchColumns,
  reorderTasksInColumn, moveTaskBetweenColumns,
  updateColumnTaskIds,
} from '../store/boardsSlice'
import { fetchTasksByBoard, selectTask } from '../store/tasksSlice'
import { fetchTeams } from '../store/teamsSlice'

import KanbanColumn   from '../components/Board/KanbanColumn'
import KanbanCard     from '../components/Board/KanbanCard'
import AddColumnModal from '../components/Board/AddColumnModal'
import TaskDetailPanel from '../components/Task/TaskDetailPanel'
import Spinner from '../components/UI/Spinner'

export default function BoardPage() {
  const { boardId } = useParams()
  const dispatch    = useDispatch()
  const navigate    = useNavigate()

  const board     = useSelector(s => s.boards.list.find(b => b.id === boardId))
  const columns   = useSelector(s => s.boards.columns.filter(c => c.boardId === boardId))
  const allTasks  = useSelector(s => s.tasks.list)
  const members   = useSelector(s => s.teams.users)
  const selectedTaskId = useSelector(s => s.tasks.selectedTaskId)
  const loading   = useSelector(s => s.boards.loading)

  const [showAddCol,    setShowAddCol]    = useState(false)
  const [activeTaskId,  setActiveTaskId]  = useState(null)

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }))

  useEffect(() => {
    dispatch(fetchBoards())
    dispatch(fetchColumns(boardId))
    dispatch(fetchTasksByBoard(boardId))
    dispatch(fetchTeams())
  }, [boardId, dispatch])

  // Sort columns by board.columnOrder
  const orderedColumns = board
    ? (board.columnOrder || []).map(id => columns.find(c => c.id === id)).filter(Boolean)
    : columns

  const getTasksForColumn = (col) =>
    (col.taskIds || []).map(id => allTasks.find(t => t.id === id)).filter(Boolean)

  const findColumnByTaskId = (taskId) =>
    columns.find(c => (c.taskIds || []).includes(taskId))

  const handleDragStart = ({ active }) => setActiveTaskId(active.id)

  const handleDragEnd = async ({ active, over }) => {
    setActiveTaskId(null)
    if (!over) return

    const activeId = active.id   // task id
    const overId   = over.id     // task id OR column id

    const sourceCol = findColumnByTaskId(activeId)
    if (!sourceCol) return

    // Dropped on same column task or same column droppable
    const destCol = findColumnByTaskId(overId) || columns.find(c => c.id === overId)
    if (!destCol) return

    if (sourceCol.id === destCol.id) {
      // Reorder within column
      const taskIds    = [...(sourceCol.taskIds || [])]
      const oldIndex   = taskIds.indexOf(activeId)
      const newIndex   = taskIds.indexOf(overId)
      if (oldIndex === -1 || newIndex === -1 || oldIndex === newIndex) return
      const newTaskIds = arrayMove(taskIds, oldIndex, newIndex)
      dispatch(reorderTasksInColumn({ columnId: sourceCol.id, taskIds: newTaskIds }))
      await dispatch(updateColumnTaskIds({ columnId: sourceCol.id, taskIds: newTaskIds }))
    } else {
      // Move between columns
      const fromTaskIds = (sourceCol.taskIds || []).filter(id => id !== activeId)
      const toTaskIds   = [...(destCol.taskIds || [])]
      // Insert at the position of overId if it's a task, else append
      const overIdx = toTaskIds.indexOf(overId)
      if (overIdx !== -1) toTaskIds.splice(overIdx, 0, activeId)
      else toTaskIds.push(activeId)

      dispatch(moveTaskBetweenColumns({
        fromColumnId: sourceCol.id, toColumnId: destCol.id,
        fromTaskIds, toTaskIds,
      }))
      await Promise.all([
        dispatch(updateColumnTaskIds({ columnId: sourceCol.id, taskIds: fromTaskIds })),
        dispatch(updateColumnTaskIds({ columnId: destCol.id,   taskIds: toTaskIds   })),
      ])
    }
  }

  const activeTask = activeTaskId ? allTasks.find(t => t.id === activeTaskId) : null

  if (loading && !board) {
    return (
      <div className="flex items-center justify-center h-full">
        <Spinner size="lg" />
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full bg-background relative">

      {/* Board Toolbar */}
      <div className="h-14 border-b border-outline-variant bg-surface-container-lowest px-4 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/')}
            className="text-on-surface-variant hover:text-on-surface p-1 rounded transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]">arrow_back</span>
          </button>
          <span className="material-symbols-outlined text-primary text-[20px]">developer_board</span>
          <h1 className="font-headline-lg text-headline-lg font-semibold text-on-surface">
            {board?.title || 'Loading...'}
          </h1>
          <div className="h-4 w-px bg-outline-variant mx-1" />
          <span className="font-label-mono text-label-mono text-on-surface-variant">
            {orderedColumns.length} columns · {allTasks.length} tasks
          </span>
        </div>
        <button
          onClick={() => setShowAddCol(true)}
          className="flex items-center gap-1 px-3 py-1.5 bg-primary text-on-primary text-body-sm rounded hover:bg-primary-fixed transition-colors"
        >
          <span className="material-symbols-outlined text-[16px]">add</span>
          Add Column
        </button>
      </div>

      {/* Kanban Area */}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <div className="flex-1 overflow-x-auto overflow-y-hidden">
          <div className="flex gap-4 p-4 h-full min-w-max">
            {orderedColumns.map(col => (
              <KanbanColumn
                key={col.id}
                column={col}
                tasks={getTasksForColumn(col)}
                members={members}
                boardId={boardId}
              />
            ))}

            {/* Ghost add column */}
            <button
              onClick={() => setShowAddCol(true)}
              className="
                w-[280px] shrink-0 h-14 self-start
                border border-dashed border-outline-variant rounded
                flex items-center justify-center gap-2
                text-on-surface-variant hover:border-primary hover:text-primary
                transition-colors cursor-pointer text-body-sm
              "
            >
              <span className="material-symbols-outlined text-[18px]">add</span>
              Add Column
            </button>
          </div>
        </div>

        {/* Drag overlay */}
        <DragOverlay>
          {activeTask && (
            <div className="rotate-2 opacity-90">
              <KanbanCard task={activeTask} members={members} />
            </div>
          )}
        </DragOverlay>
      </DndContext>

      {/* Task Detail Panel (slide-in from right) */}
      {selectedTaskId && (
        <div className="absolute inset-0 z-30">
          <TaskDetailPanel />
        </div>
      )}

      {/* Add Column Modal */}
      {showAddCol && (
        <AddColumnModal boardId={boardId} onClose={() => setShowAddCol(false)} />
      )}
    </div>
  )
}
```

### 10.2 — VERIFICATION for Step 10

Open `http://localhost:5173/board/b1`:
✅ Topbar shows board name "Core Platform Revamp".
✅ Columns (Backlog, In Progress, Review, Done) are visible with their tasks.
✅ Dragging a card between columns works. It should persist on reload (json-server).
✅ Clicking a card opens the TaskDetailPanel from the right.
✅ Adding a task via the inline form works.
✅ Clicking "Add Column" opens the modal.

---

## STEP 11 — Team Management Page

### 11.1 — Create `src/components/Team/InviteModal.jsx`

```jsx
import { useState } from 'react'
import { useDispatch } from 'react-redux'
import { inviteMember } from '../../store/teamsSlice'
import Modal from '../UI/Modal'

export default function InviteModal({ teamId, onClose }) {
  const dispatch = useDispatch()
  const [email,  setEmail]  = useState('')
  const [status, setStatus] = useState(null)
  const [error,  setError]  = useState(null)

  const handleInvite = async () => {
    if (!email.trim()) return
    setError(null); setStatus(null)
    const res = await dispatch(inviteMember({ teamId, email: email.trim() }))
    if (res.meta.requestStatus === 'fulfilled') { setStatus('success'); setEmail('') }
    else setError(res.payload)
  }

  return (
    <Modal title="Invite Team Member" onClose={onClose}>
      <div className="flex flex-col gap-4">
        {status === 'success' && (
          <div className="px-3 py-2 bg-primary/10 border border-primary/30 rounded text-primary text-body-sm">
            Member invited successfully!
          </div>
        )}
        {error && (
          <div className="px-3 py-2 bg-error-container border border-error/30 rounded text-error text-body-sm">
            {error}
          </div>
        )}
        <div className="flex flex-col gap-2">
          <label className="font-label-mono-bold text-label-mono-bold text-outline uppercase tracking-wider">Email Address</label>
          <input
            autoFocus
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') handleInvite() }}
            placeholder="colleague@company.com"
            className="
              bg-surface-container-lowest border border-outline-variant rounded
              px-3 py-2 text-on-surface font-body-base text-body-base
              focus:outline-none focus:border-primary transition-colors
            "
          />
          <p className="font-label-mono text-label-mono text-on-surface-variant">
            They must already have an account (try: bob@g6.dev or carol@g6.dev)
          </p>
        </div>
        <div className="flex justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 text-on-surface-variant border border-outline-variant rounded hover:bg-surface-container-high text-body-sm transition-colors">Cancel</button>
          <button onClick={handleInvite} disabled={!email.trim()} className="px-4 py-2 bg-primary text-on-primary text-body-sm rounded hover:bg-primary-fixed transition-colors disabled:opacity-50">Invite</button>
        </div>
      </div>
    </Modal>
  )
}
```

### 11.2 — Write `src/pages/TeamPage.jsx`

```jsx
import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { fetchTeams, removeMember } from '../store/teamsSlice'
import Avatar from '../components/UI/Avatar'
import InviteModal from '../components/Team/InviteModal'
import Spinner from '../components/UI/Spinner'

export default function TeamPage() {
  const dispatch  = useDispatch()
  const { list: teams, users, loading } = useSelector(s => s.teams)
  const currentUser = useSelector(s => s.auth.user)
  const [showInvite, setShowInvite] = useState(false)
  const [activeTeam, setActiveTeam] = useState(null)

  useEffect(() => { dispatch(fetchTeams()) }, [dispatch])

  useEffect(() => {
    if (teams.length > 0 && !activeTeam) setActiveTeam(teams[0])
  }, [teams, activeTeam])

  const getMembers = (team) =>
    (team?.memberIds || []).map(id => users.find(u => u.id === id)).filter(Boolean)

  const handleRemove = (teamId, userId) => {
    if (window.confirm('Remove this member?'))
      dispatch(removeMember({ teamId, userId }))
  }

  return (
    <div className="flex flex-col h-full overflow-y-auto px-6 py-6">

      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="font-headline-2xl text-headline-2xl text-on-surface mb-1">Team Management</h2>
          <p className="font-body-sm text-body-sm text-on-surface-variant">Manage members and roles across your workspace.</p>
        </div>
        <button
          onClick={() => { setShowInvite(true) }}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-on-primary text-body-sm rounded hover:bg-primary-fixed transition-colors"
        >
          <span className="material-symbols-outlined text-[16px]">person_add</span>
          Invite Member
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-10"><Spinner /></div>
      ) : (
        <div className="flex flex-col gap-6">
          {teams.map(team => (
            <div key={team.id} className="bg-surface-container border border-outline-variant rounded-lg overflow-hidden">
              {/* Team Header */}
              <div className="px-5 py-4 border-b border-outline-variant flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded bg-primary text-on-primary flex items-center justify-center font-headline-lg">
                    {team.name[0]}
                  </div>
                  <div>
                    <h3 className="font-headline-lg text-headline-lg text-on-surface">{team.name}</h3>
                    <p className="font-label-mono text-label-mono text-on-surface-variant">{team.description}</p>
                  </div>
                </div>
                <span className="font-label-mono text-label-mono text-on-surface-variant bg-surface-container-high px-2 py-0.5 rounded">
                  {team.memberIds.length} members
                </span>
              </div>

              {/* Member List */}
              <div className="divide-y divide-outline-variant">
                {getMembers(team).map(member => (
                  <div key={member.id} className="px-5 py-3 flex items-center justify-between hover:bg-surface-container-high transition-colors">
                    <div className="flex items-center gap-3">
                      <Avatar name={member.name} size="md" />
                      <div>
                        <div className="font-body-base font-medium text-on-surface">{member.name}</div>
                        <div className="font-label-mono text-label-mono text-on-surface-variant">{member.email}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`font-label-mono text-label-mono px-2 py-0.5 rounded capitalize ${
                        member.role === 'admin'
                          ? 'bg-primary/20 text-primary'
                          : 'bg-surface-container-highest text-on-surface-variant'
                      }`}>
                        {member.role}
                      </span>
                      {currentUser?.role === 'admin' && member.id !== currentUser.id && (
                        <button
                          onClick={() => handleRemove(team.id, member.id)}
                          className="p-1 text-on-surface-variant hover:text-error rounded transition-colors"
                          title="Remove member"
                        >
                          <span className="material-symbols-outlined text-[18px]">person_remove</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {showInvite && teams[0] && (
        <InviteModal teamId={teams[0].id} onClose={() => setShowInvite(false)} />
      )}
    </div>
  )
}
```

### 11.3 — VERIFICATION for Step 11

Open `http://localhost:5173/team`:
✅ Shows team card with "G6 Core Team" and 3 members (Alice, Bob, Carol).
✅ Each member shows name, email, role badge.
✅ "Invite Member" button opens the modal.
✅ Inviting an existing user adds them; inviting unknown shows error.

---

## STEP 12 — Notifications Page

### 12.1 — Write `src/pages/NotificationsPage.jsx`

```jsx
import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { fetchNotifications, markAllRead, markOneRead } from '../store/notificationsSlice'
import Spinner from '../components/UI/Spinner'

const TYPE_ICON = {
  assignment: 'assignment',
  comment:    'chat_bubble',
  board:      'grid_view',
}

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime()
  const min  = Math.floor(diff / 60000)
  if (min < 1)   return 'just now'
  if (min < 60)  return `${min}m ago`
  const hr = Math.floor(min / 60)
  if (hr < 24)   return `${hr}h ago`
  return `${Math.floor(hr / 24)}d ago`
}

export default function NotificationsPage() {
  const dispatch  = useDispatch()
  const user      = useSelector(s => s.auth.user)
  const { list, loading } = useSelector(s => s.notifications)

  useEffect(() => {
    if (user?.id) dispatch(fetchNotifications(user.id))
  }, [dispatch, user])

  const unread = list.filter(n => !n.read)

  return (
    <div className="flex flex-col h-full overflow-y-auto">

      {/* Page Header */}
      <div className="px-6 py-5 border-b border-outline-variant flex items-center justify-between shrink-0">
        <div>
          <h2 className="font-headline-xl text-headline-xl text-on-surface">Notifications</h2>
          <p className="font-label-mono text-label-mono text-on-surface-variant mt-1">
            {unread.length} unread
          </p>
        </div>
        {unread.length > 0 && (
          <button
            onClick={() => dispatch(markAllRead(user.id))}
            className="text-primary hover:text-primary-fixed font-body-sm text-body-sm transition-colors"
          >
            Mark all as read
          </button>
        )}
      </div>

      {/* List */}
      {loading ? (
        <div className="flex justify-center py-10"><Spinner /></div>
      ) : list.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-on-surface-variant gap-3">
          <span className="material-symbols-outlined text-[48px]">notifications_off</span>
          <p className="font-body-base text-body-base">No notifications yet</p>
        </div>
      ) : (
        <div className="flex flex-col divide-y divide-outline-variant">
          {list.map(n => (
            <div
              key={n.id}
              onClick={() => !n.read && dispatch(markOneRead(n.id))}
              className={`
                flex items-start gap-4 px-6 py-4 transition-colors cursor-pointer
                ${!n.read
                  ? 'bg-surface border-l-2 border-l-primary hover:bg-surface-container-high'
                  : 'hover:bg-surface-container-high'
                }
              `}
            >
              <div className={`mt-0.5 ${!n.read ? 'text-primary' : 'text-on-surface-variant'}`}>
                <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: !n.read ? "'FILL' 1" : "'FILL' 0" }}>
                  {TYPE_ICON[n.type] || 'notifications'}
                </span>
              </div>
              <div className="flex-1">
                <p className="font-body-base text-body-base text-on-surface leading-tight">{n.message}</p>
                <span className="font-label-mono text-label-mono text-on-surface-variant mt-1 block">
                  {timeAgo(n.createdAt)}
                </span>
              </div>
              {!n.read && (
                <div className="w-2 h-2 rounded-full bg-primary mt-2 shrink-0" />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
```

### 12.2 — VERIFICATION for Step 12

Open `http://localhost:5173/notifications`:
✅ Shows 3 notifications (2 unread with blue left border + dot, 1 read).
✅ "Mark all as read" button visible when unread exist.
✅ Clicking an unread notification marks it read (blue dot disappears).
✅ Topbar bell badge count decreases accordingly.

---

## STEP 13 — Create Custom Hooks

### 13.1 — Create `src/hooks/useAuth.js`

```js
import { useSelector, useDispatch } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { logout } from '../store/authSlice'

export function useAuth() {
  const user     = useSelector(s => s.auth.user)
  const dispatch = useDispatch()
  const navigate = useNavigate()

  const signOut = () => {
    dispatch(logout())
    navigate('/login')
  }

  return { user, isAuthenticated: !!user, signOut }
}
```

### 13.2 — Create `src/hooks/useNotifications.js`

```js
import { useSelector } from 'react-redux'

export function useNotifications() {
  const list = useSelector(s => s.notifications.list)
  return {
    all:    list,
    unread: list.filter(n => !n.read),
    unreadCount: list.filter(n => !n.read).length,
  }
}
```

### 13.3 — VERIFICATION for Step 13

```bash
ls ~/DCC/FRONT/src/hooks/
# Must show: useAuth.js useNotifications.js
```

✅ Proceed to Step 14.

---

## STEP 14 — Final Integration Check

### 14.1 — Start the full stack

```bash
cd ~/DCC/FRONT
docker compose up
```

Wait for both:
- `VITE v5.x.x  ready in xxx ms` at `http://localhost:5173`
- `JSON Server running on port 3001`

### 14.2 — Full Integration Test Checklist

Perform each test manually. Check each box only when confirmed working:

**Authentication**
- [ ] `/login` shows the dark G6 login card with logo, tabs, inputs
- [ ] Wrong credentials show the red error banner
- [ ] Login with `alice@g6.dev` / `password123` redirects to Dashboard
- [ ] Register a new account with a unique email → redirects to Dashboard
- [ ] Refreshing the page keeps the session (localStorage)
- [ ] Clicking the avatar in Topbar logs out and redirects to `/login`

**Dashboard**
- [ ] Dashboard shows 4 stat cards (boards, tasks, unread, members)
- [ ] Board cards are shown with correct titles and left-border accent colors
- [ ] "New Board" opens the creation modal
- [ ] Creating a board navigates to its board page
- [ ] The delete icon (hover) on a board card deletes it

**Board (Kanban)**
- [ ] `/board/b1` shows 4 columns: Backlog, In Progress, Review, Done
- [ ] Tasks appear in the correct columns
- [ ] Dragging a task within a column reorders it
- [ ] Dragging a task to another column moves it (persists on refresh)
- [ ] Clicking a task opens the detail panel from the right
- [ ] Task detail shows title, priority, description, assignees, comments
- [ ] Clicking the title in task detail allows inline editing (Enter to save)
- [ ] Changing priority (Low/Medium/High) updates immediately
- [ ] Adding a comment works (Enter or send button)
- [ ] Deleting a task removes it from the board
- [ ] "Add task" inline form in a column creates a task
- [ ] "Add Column" button opens modal and creates a new column

**Team**
- [ ] `/team` shows G6 Core Team with Alice (admin), Bob, Carol
- [ ] Admin can see remove button on non-self members
- [ ] Invite modal opens; inviting `carol@g6.dev` (if not already member) adds them
- [ ] Inviting unknown email shows error

**Notifications**
- [ ] `/notifications` shows 3 items (2 unread, 1 read)
- [ ] Clicking unread notification marks it read
- [ ] "Mark all as read" clears all unread indicators
- [ ] Topbar bell badge reflects unread count

### 14.3 — Fix any issues before shipping

If any test fails:
1. Open browser DevTools (F12) → Console tab for JS errors
2. Open Network tab and look for failed API calls (red entries)
3. Check `docker compose logs` for server errors
4. Fix the specific file that is failing. **Do not delete other files.**

---

## STEP 15 — Production Build (Optional)

To verify the build compiles without errors:

```bash
docker compose exec app sh -c "npm run build"
```

Build output will be in `dist/`. No errors should appear.

---

## Summary of Ports

| Service     | Port | URL                        |
|-------------|------|----------------------------|
| Vite (React)| 5173 | http://localhost:5173      |
| json-server | 3001 | http://localhost:3001      |

## Demo Accounts

| Email            | Password    | Role  |
|------------------|-------------|-------|
| alice@g6.dev     | password123 | admin |
| bob@g6.dev       | password123 | member|
| carol@g6.dev     | password123 | member|

---

## Agent Failure Prevention Rules (READ BEFORE EVERY STEP)

1. **NEVER run `rm -rf` on any directory without the user explicitly requesting it.**
2. **NEVER move project files (`mv`) to work around a prompt — find a non-destructive solution.**
3. **NEVER run `npm create vite` on a non-empty directory directly — always scaffold to a temp dir and copy.**
4. **NEVER skip a VERIFICATION section — it exists to catch your mistakes before they cascade.**
5. **NEVER write code to a file then overwrite it in the next breath — plan the final version first.**
6. **If a Docker command hangs waiting for stdin (interactive prompt), CTRL+C immediately. Use the temp-dir scaffolding technique from Step 1.2.**
7. **If any file is accidentally deleted, reconstruct it from this plan before continuing. Do not skip ahead.**
8. **All npm installs happen INSIDE the container. Nothing is installed on the host.**
9. **The volume mount `/app/node_modules` in docker-compose.yml MUST stay — removing it breaks everything.**
10. **This plan is authoritative. If something in the plan conflicts with what "feels right," follow the plan.**