export interface Expense {
  id: number;
  amount: number;
  currency: string;
  category: string;
  description: string;
  merchant: string | null;
  original_input: string;
  user_email?: string;
  created_at: string;
}

export interface User {
  name: string;
  email: string;
}

export interface Budget {
  type: 'monthly' | 'weekly';
  amount: number;
}
