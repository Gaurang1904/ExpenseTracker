# AI Expense Tracker

A full-stack expense tracker that lets users add expenses in natural language and uses AI to parse amount, category, description, and merchant automatically.

Built for the Full Stack React Native Developer assessment with AI-assisted development.

## Tech Stack

- Mobile: React Native, Expo, TypeScript
- Backend: Node.js, Express, TypeScript
- Database: SQLite with `better-sqlite3`
- AI: Groq API (`llama-3.3-70b-versatile`)

## Features

- Add expenses using plain English like `"Spent 850 on lunch at Taj"`
- AI parsing with category extraction and merchant detection
- User-scoped expense history by email
- Monthly summary card on the home screen
- Calendar view to inspect expenses for a specific day
- Day detail sheet showing all expenses for a selected date
- Delete expense action from the transaction rows
- Error handling for invalid or unparseable input

## Project Structure

```text
Assignment/
├── backend/
│   ├── package.json
│   ├── .env.example
│   └── src/
│       ├── index.ts
│       ├── database/db.ts
│       ├── routes/expenses.ts
│       └── services/aiService.ts
├── mobile/
│   ├── package.json
│   ├── App.tsx
│   └── src/
│       ├── components/
│       ├── screens/
│       ├── services/
│       ├── theme.ts
│       └── types/
└── data/
    └── expenses.db
```

## Setup

### Prerequisites

- Node.js 18+
- npm
- Expo Go or a simulator
- A Groq API key

### Backend

```bash
cd backend
npm install
cp .env.example .env
# add GROQ_API_KEY to .env
npm run dev
```

The backend runs on `http://localhost:3000`.

Health check:

```bash
curl http://localhost:3000/health
```

Example request:

```bash
curl -X POST http://localhost:3000/api/expenses ^
  -H "Content-Type: application/json" ^
  -d "{\"input\":\"Spent 850 on lunch at Taj\",\"userEmail\":\"demo@example.com\"}"
```

### Mobile

```bash
cd mobile
npm install
npm start -- --clear
```

Update `BASE_URL` in [`mobile/src/services/api.ts`](/c:/Users/ASUS/VSCODE/Assignment/mobile/src/services/api.ts) if needed:

- Android emulator: `http://10.0.2.2:3000`
- iOS simulator: `http://localhost:3000`
- Physical device: `http://<your-lan-ip>:3000`

## API

### `POST /api/expenses`

Request:

```json
{
  "input": "Spent 850 on lunch at Taj",
  "userEmail": "demo@example.com"
}
```

### `GET /api/expenses?userEmail=demo@example.com`

Returns all expenses for that user, newest first.

### `DELETE /api/expenses/:id?userEmail=demo@example.com`

Deletes an expense for that user.

## Notes

- The SQLite database file is stored in `data/expenses.db`.
- If `data/expenses.json` exists from the earlier file-based version, the backend imports it into SQLite one time on first run.
- The current mobile app includes extra UX polish beyond the minimum assessment flow, including calendar-based browsing.

## AI Prompt Design

The backend uses a strict system prompt that:

- forces one of eight supported categories
- defaults currency to INR
- returns JSON only
- returns a clear error when no amount can be extracted

This keeps the parsing flow simple and predictable for backend validation.

## What I’d Add With More Time

- Edit expense support
- Better transaction filters
- Proper toast notifications
- Offline queueing and retry
- Automated tests for backend parsing and database flows
