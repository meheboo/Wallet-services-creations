import { Router, Request, Response } from 'express';
import { WalletService } from '../services/wallet.service';
import { WalletRepository } from '../repositories/wallet.repo';
import { prisma } from '../db';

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

// Get single transaction by ID
const getTransactionsHandler = async (req: Request, res: Response) => {
  try {
    const { transactionId } = req.params;

    // Case 1: get single transaction
    if (transactionId) {
      const transaction = await prisma.transaction.findUnique({
        where: { id: transactionId }
      });

      if (!transaction) {
        return res.status(404).json({ error: 'Transaction not found' });
      }

      return res.json(transaction);
    }

    // Case 2: get all transactions
    const transactions = await prisma.transaction.findMany({
      orderBy: { createdAt: 'desc' }
    });

    return res.json(transactions);

  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
};

// ✅ Route 1: all transactions
router.get('/transactions', getTransactionsHandler);

// ✅ Route 2: single transaction
router.get('/transactions/:transactionId', getTransactionsHandler);

const getLedgerHandler = async (req: Request, res: Response) => {
  try {
    const { ledgerId } = req.params;

    // Case 1: get single ledger
    if (ledgerId) {
      const ledger = await prisma.ledger.findUnique({
        where: { id: ledgerId }
      });

      if (!ledger) {
        return res.status(404).json({ error: 'Ledger not found' });
      }

      return res.json(ledger);
    }

    // Case 2: get all ledgers
    const ledgers = await prisma.ledger.findMany({
      orderBy: { createdAt: 'desc' }
    });

    return res.json(ledgers);

  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
};

// ✅ Route 1: all ledgers
router.get('/ledgers', getLedgerHandler);

// ✅ Route 2: single ledger
router.get('/ledgers/:ledgerId', getLedgerHandler);


export default router;