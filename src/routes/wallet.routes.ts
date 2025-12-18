import { Router, Request, Response } from 'express';
import { WalletService } from '../services/wallet.service';
import { WalletRepository } from '../repositories/wallet.repo';

const router = Router();
const walletService = new WalletService();
const walletRepo = new WalletRepository();

// --- ROUTE: Create a Wallet ---
router.post('/wallet', async (req: Request, res: Response): Promise<any> => {
  try {
    const wallet = await walletRepo.createWallet();
    return res.json(wallet);
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

// --- ROUTE: Deposit Money ---
router.post('/wallet/deposit', async (req: Request, res: Response): Promise<any> => {
  try {
    const { walletId, amount } = req.body;
    const result = await walletService.deposit(walletId, amount);
    return res.json(result);
  } catch (error: any) {
    return res.status(400).json({ error: error.message });
  }
});

// --- ROUTE: Initiate Transaction (Debit) ---
router.post('/transaction/initiate', async (req: Request, res: Response): Promise<any> => {
  try {
    const { walletId, amount } = req.body;
    const result = await walletService.initiateDebit(walletId, amount);
    return res.json(result);
  } catch (error: any) {
    return res.status(400).json({ error: error.message });
  }
});

// --- ROUTE: Process Transaction (Success/Fail) ---
router.post('/transaction/process', async (req: Request, res: Response): Promise<any> => {
  try {
    const { transactionId, status } = req.body;
    const result = await walletService.processTransactionResult(transactionId, status);
    return res.json(result);
  } catch (error: any) {
    return res.status(400).json({ error: error.message });
  }
});

export default router;