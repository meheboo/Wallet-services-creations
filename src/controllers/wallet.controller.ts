import { Request, Response } from 'express';
import { WalletService } from '../services/wallet.service';

const service = new WalletService();

export class WalletController {

  createWallet = async (_: Request, res: Response) => {
    try {
      const wallet = await service.createWallet();
      res.json(wallet);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  };

  deposit = async (req: Request, res: Response) => {
    try {
      const { walletId, amount } = req.body;
      const result = await service.deposit(walletId, amount);
      res.json(result);
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  };

  initiateDebit = async (req: Request, res: Response) => {
    try {
      const { walletId, amount } = req.body;
      const result = await service.initiateDebit(walletId, amount);
      res.json(result);
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  };

  processTransaction = async (req: Request, res: Response) => {
    try {
      const { transactionId, status } = req.body;
      const result = await service.processTransactionResult(transactionId, status);
      res.json(result);
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  };
}
