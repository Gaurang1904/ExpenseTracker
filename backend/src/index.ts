import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import expenseRoutes from './routes/expenses';

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

app.use(cors());
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/expenses', expenseRoutes);

app.listen(PORT, () => {
  console.log(`AI Expense Tracker backend running on http://localhost:${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/health`);
});
