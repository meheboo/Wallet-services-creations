console.log("!!! 🚀 NEW CODE IS LOADING 🚀 !!!"); // <--- Add this at line 1

import express from 'express';
import walletRoutes from './routes/wallet.routes';

const app = express();
app.use(express.json());

// Mount the routes with a prefix
app.use('/api/v1', walletRoutes);

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});