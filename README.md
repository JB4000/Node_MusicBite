# Music Bite
An app for effective practice of music through managing tracks and loops

## How to run

### Backend

From project root:

```bash
cd server
npm install
```

Create a `.env` file in `server/` that matches the entries in `.env.example`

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
