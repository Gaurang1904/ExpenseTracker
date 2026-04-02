import fs from 'fs';
import path from 'path';
import Database from 'better-sqlite3';

const DATA_DIR = path.join(__dirname, '../../../data');
const SQLITE_PATH = process.env.DB_PATH
  ? path.resolve(__dirname, '../../', process.env.DB_PATH)
  : path.join(DATA_DIR, 'expenses.db');
const LEGACY_JSON_PATH = path.join(DATA_DIR, 'expenses.json');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const db = new Database(SQLITE_PATH);

export interface Expense {
  id: number;
  amount: number;
  currency: string;
  category: string;
  description: string;
  merchant: string | null;
  original_input: string;
  user_email: string;
  created_at: string;
}

export interface ExpenseInput {
  amount: number;
  currency: string;
  category: string;
  description: string;
  merchant: string | null;
  original_input: string;
  user_email: string;
}

interface LegacyExpense extends Expense {
  id: number;
}

interface LegacyDbState {
  nextId: number;
  expenses: LegacyExpense[];
}

function normalizeRow(row: Record<string, unknown>): Expense {
  return {
    id: Number(row.id),
    amount: Number(row.amount),
    currency: String(row.currency),
    category: String(row.category),
    description: String(row.description),
    merchant: row.merchant === null ? null : String(row.merchant),
    original_input: String(row.original_input),
    user_email: String(row.user_email),
    created_at: String(row.created_at),
  };
}

function initializeDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      amount REAL NOT NULL,
      currency TEXT NOT NULL DEFAULT 'INR',
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      merchant TEXT,
      original_input TEXT NOT NULL,
      user_email TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_expenses_user_email_created_at
      ON expenses (user_email, created_at DESC);
  `);
}

function migrateLegacyJsonIfNeeded(): void {
  if (!fs.existsSync(LEGACY_JSON_PATH)) return;

  const existingCount = db.prepare('SELECT COUNT(*) as count FROM expenses').get() as { count: number };
  if (existingCount.count > 0) return;

  const raw = fs.readFileSync(LEGACY_JSON_PATH, 'utf-8');
  const legacyState = JSON.parse(raw) as LegacyDbState;
  if (!Array.isArray(legacyState.expenses) || legacyState.expenses.length === 0) return;

  const insert = db.prepare(`
    INSERT INTO expenses (
      id, amount, currency, category, description, merchant, original_input, user_email, created_at
    ) VALUES (
      @id, @amount, @currency, @category, @description, @merchant, @original_input, @user_email, @created_at
    )
  `);

  const transaction = db.transaction((expenses: LegacyExpense[]) => {
    for (const expense of expenses) {
      insert.run({
        id: expense.id,
        amount: expense.amount,
        currency: expense.currency || 'INR',
        category: expense.category,
        description: expense.description,
        merchant: expense.merchant,
        original_input: expense.original_input,
        user_email: expense.user_email ?? 'legacy@local',
        created_at: expense.created_at,
      });
    }
  });

  transaction(legacyState.expenses);
}

initializeDatabase();
migrateLegacyJsonIfNeeded();

export function createExpense(input: ExpenseInput): Expense {
  const stmt = db.prepare(`
    INSERT INTO expenses (
      amount, currency, category, description, merchant, original_input, user_email, created_at
    ) VALUES (
      @amount, @currency, @category, @description, @merchant, @original_input, @user_email, @created_at
    )
  `);

  const createdAt = new Date().toISOString();
  const result = stmt.run({
    ...input,
    created_at: createdAt,
  });

  return {
    id: Number(result.lastInsertRowid),
    ...input,
    created_at: createdAt,
  };
}

export function getAllExpenses(userEmail: string): Expense[] {
  const rows = db
    .prepare(
      `
        SELECT id, amount, currency, category, description, merchant, original_input, user_email, created_at
        FROM expenses
        WHERE user_email = ?
        ORDER BY datetime(created_at) DESC, id DESC
      `
    )
    .all(userEmail) as Record<string, unknown>[];

  return rows.map(normalizeRow);
}

export function deleteExpense(id: number, userEmail: string): boolean {
  const result = db
    .prepare('DELETE FROM expenses WHERE id = ? AND user_email = ?')
    .run(id, userEmail);

  return result.changes > 0;
}
