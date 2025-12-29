// import { TransactionRepository } from '../repositories/transaction.repo';
// import { Prisma } from '@prisma/client';
// const transactionRepo = new TransactionRepository();

// export class TransactionService {

//   async getTransactions(transactionId?: string) {
//     // Case 1: single transaction
//     if (transactionId) {
//       const transaction = await transactionRepo.findById(transactionId);
//       if (!transaction) {
//         throw new Error('Transaction not found');
//       }
//       return transaction;
//     }

//     // Case 2: all transactions
//     return transactionRepo.findAll();
//   }


// // Search transactions dynamically by ID or Amount
//   async searchTransactions(query: { transactionId?: string; amount?: number }) {
//     const { transactionId, amount } = query;

//     if (!transactionId && amount === undefined) {
//       throw new Error('Provide transactionId or amount');
//     }

//     const result = await transactionRepo.search({
//       id: transactionId,
//       amount
//     });

//     if (result.length === 0) throw new Error('Transaction not found');

//     return result;
//   }
// }

import { TransactionRepository } from '../repositories/transaction.repo';
import redisClient from '../cache/redisClient';

const transactionRepo = new TransactionRepository();

export class TransactionService {

  async getTransactions(transactionId?: string) {
    const cacheKey = transactionId ? `transaction:${transactionId}` : 'transaction:all';

    const cached = await redisClient.get(cacheKey);
    if (cached) return JSON.parse(cached);

    let result;
    if (transactionId) {
      const tx = await transactionRepo.findById(transactionId);
      if (!tx) throw new Error('Transaction not found');
      result = tx;
    } else {
      result = await transactionRepo.findAll();
    }

    await redisClient.setEx(cacheKey, 60, JSON.stringify(result));
    return result;
  }

  async searchTransactions(query: { transactionId?: string; amount?: number }) {
    const { transactionId, amount } = query;

    if (!transactionId && amount === undefined) {
      throw new Error('Provide transactionId or amount');
    }

    const cacheKey = `transaction:search:${transactionId || 'all'}:${amount || 'all'}`;
    const cached = await redisClient.get(cacheKey);
    if (cached) return JSON.parse(cached);

    const result = await transactionRepo.search({ id: transactionId, amount });
    if (result.length === 0) throw new Error('Transaction not found');

    await redisClient.setEx(cacheKey, 60, JSON.stringify(result));
    return result;
  }

  // 🔐 INITIATED VALIDATION ENTRY POINT
  async validateInitiatedTransaction(transactionId: string) {
    const tx = await transactionRepo.findById(transactionId);

    if (!tx) {
      throw new Error('Transaction not found');
    }

    if (tx.type !== 'DEBIT') {
      throw new Error('Only DEBIT transactions are processed asynchronously');
    }

    if (tx.status !== 'INITIATED') {
      throw new Error(
        `Transaction already processed. Current status: ${tx.status}`
      );
    }

    return tx;
  }

  async invalidateCache(transactionId?: string) {
    if (transactionId) {
      await redisClient.del(`transaction:${transactionId}`);
      await redisClient.del(`transaction:search:${transactionId}:all`);
    }
    await redisClient.del('transaction:all');
  }
}
