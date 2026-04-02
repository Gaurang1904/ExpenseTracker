import { Expense } from '../types';

/**
 * Backend URL configuration:
 * - Android emulator: use "http://10.0.2.2:3000"
 * - iOS simulator: use "http://localhost:3000"
 * - Physical device: use your LAN IP, e.g. "http://192.168.1.100:3000"
 *   (run `ipconfig` on Windows or `ifconfig` on Mac/Linux to find your LAN IP)
 */
const BASE_URL = 'http://192.168.29.181:3000';

const TIMEOUT_MS = 10000;

async function fetchWithTimeout(url: string, options: RequestInit = {}): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(url, { ...options, signal: controller.signal });
    return response;
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('Request timed out. Check your connection.');
    }
    throw new Error('Cannot connect to server. Make sure the backend is running.');
  } finally {
    clearTimeout(timer);
  }
}

export async function addExpense(input: string, userEmail: string): Promise<Expense> {
  const response = await fetchWithTimeout(`${BASE_URL}/api/expenses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ input, userEmail }),
  });

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.error ?? 'Failed to add expense.');
  }

  return data.expense as Expense;
}

export async function getExpenses(userEmail: string): Promise<Expense[]> {
  const response = await fetchWithTimeout(
    `${BASE_URL}/api/expenses?userEmail=${encodeURIComponent(userEmail)}`
  );
  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.error ?? 'Failed to fetch expenses.');
  }

  return data.expenses as Expense[];
}

export async function deleteExpense(id: number, userEmail: string): Promise<void> {
  const response = await fetchWithTimeout(
    `${BASE_URL}/api/expenses/${id}?userEmail=${encodeURIComponent(userEmail)}`,
    {
    method: 'DELETE',
    }
  );

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.error ?? 'Failed to delete expense.');
  }
}
