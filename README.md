# Music Bite
An app for effective practice of music through managing tracks and loops

## Status
Under development

## How to run

### Backend

From project root:

```bash
cd server
npm install
```

Create a `.env` file in `server/` that matches the entries in `.env.example`

The backend is developed using Node.js v24.20.0 and the native
`node:sqlite` module.

Set the database path in `server/.env`:

```env
DATABASE_PATH=database/musicbite.db
```

Relative database paths are resolved from the `server/` directory.
Absolute paths are also supported.

Initialize the database from `server/`:

```bash
npm run create-database
```

The initialization script creates missing tables and indexes.
It can be run repeatedly without deleting existing records.

Start the server:

```bash
npm run dev
```

Reach backend at `http://localhost:`PORT

### Frontend

From project root:

```bash
cd client
npm install
npm run dev
```

Reach frontend at `http://localhost:5173`

## Linting and checks

### Backend

From project root:

```bash
cd server
npm run lint
```

### Frontend

From project root:

```bash
cd client
npm run lint
npm run check
npm run build
```
