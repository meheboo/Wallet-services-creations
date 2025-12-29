import { Request, Response } from 'express';
import { TransactionService } from '../services/transaction.service';

const service = new TransactionService();

export class TransactionController {

  getAllOrSingle = async (req: Request, res: Response) => {
    try {
      const { transactionId } = req.query;
      const result = await service.getTransactions(transactionId as string);
      res.json(result);
    } catch (e: any) {
      res.status(404).json({ error: e.message });
    }
  };

  search = async (req: Request, res: Response) => {
    try {
      const { transactionId, amount } = req.query;
      const result = await service.searchTransactions({
        transactionId: transactionId as string,
        amount: amount ? Number(amount) : undefined
      });
      res.json(result);
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  };
}
