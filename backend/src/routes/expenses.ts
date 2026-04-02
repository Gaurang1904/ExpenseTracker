import { Router, Request, Response } from 'express';
import { parseExpense } from '../services/aiService';
import { createExpense, getAllExpenses, deleteExpense } from '../database/db';

const router = Router();

// POST /api/expenses — Add new expense via natural language
router.post('/', async (req: Request, res: Response): Promise<void> => {
  const { input, userEmail } = req.body;

  if (!input || typeof input !== 'string' || input.trim().length < 2) {
    res.status(400).json({ success: false, error: 'Input text is required (min 2 characters).' });
    return;
  }

  if (!userEmail || typeof userEmail !== 'string' || !userEmail.includes('@')) {
    res.status(400).json({ success: false, error: 'A valid user email is required.' });
    return;
  }

  if (input.trim().length > 500) {
    res.status(400).json({ success: false, error: 'Input text is too long (max 500 characters).' });
    return;
  }

  try {
    const parsed = await parseExpense(input.trim());
    const expense = createExpense({
      ...parsed,
      original_input: input.trim(),
      user_email: userEmail.trim().toLowerCase(),
    });
    res.status(201).json({ success: true, expense });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to process expense.';
    // 422 for AI parse failures, 500 for unexpected errors
    const isParseError =
      message.includes('parse') || message.includes('amount') || message.includes('invalid');
    res.status(isParseError ? 422 : 500).json({ success: false, error: message });
  }
});

// GET /api/expenses — Get all expenses
router.get('/', (req: Request, res: Response): void => {
  const userEmail = req.query.userEmail;

  if (!userEmail || typeof userEmail !== 'string' || !userEmail.includes('@')) {
    res.status(400).json({ success: false, error: 'A valid user email is required.' });
    return;
  }

  try {
    const expenses = getAllExpenses(userEmail.trim().toLowerCase());
    res.status(200).json({ success: true, expenses });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to fetch expenses.' });
  }
});

// DELETE /api/expenses/:id — Delete expense by ID
router.delete('/:id', (req: Request, res: Response): void => {
  const id = parseInt(req.params.id, 10);
  const userEmail = req.query.userEmail;

  if (isNaN(id) || id <= 0) {
    res.status(400).json({ success: false, error: 'Invalid expense ID.' });
    return;
  }

  if (!userEmail || typeof userEmail !== 'string' || !userEmail.includes('@')) {
    res.status(400).json({ success: false, error: 'A valid user email is required.' });
    return;
  }

  try {
    const deleted = deleteExpense(id, userEmail.trim().toLowerCase());
    if (!deleted) {
      res.status(404).json({ success: false, error: 'Expense not found.' });
      return;
    }
    res.status(200).json({ success: true, message: 'Expense deleted successfully.' });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to delete expense.' });
  }
});

export default router;
