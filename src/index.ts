console.log("!!! 🚀 NEW CODE IS LOADING 🚀 !!!");

import express from 'express';
import walletRoutes from './routes/wallet.routes';
import transactionRoutes from './routes/transaction.routes';

// 🔥 these MUST be imported
import './queue/transaction.worker';
import { serverAdapter } from './queue/bull-board';

const app = express();
app.use(express.json());

// API routes
app.use('/api/v1', walletRoutes);
app.use('/api/v1', transactionRoutes);

// ✅ Bull Board mount (correct place)
serverAdapter.setBasePath('/admin/queues');
app.use('/admin/queues', serverAdapter.getRouter());

console.log('🧭 Bull Board mounted at /admin/queues');

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});
