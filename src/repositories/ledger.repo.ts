import { prisma } from '../db';
import { Prisma } from '@prisma/client'; // 👈 Change this import

export class LedgerRepository {
  async recordEntry(data: { 
    walletId: string; 
    transactionId: string; 
    amount: Prisma.Decimal; // 👈 Change type to Prisma.Decimal
    type: 'DEBIT' | 'CREDIT' 
  }) {
    console.log(`📝 LEDGER: Recording ${data.type} of ${data.amount}`);
    return prisma.ledger.create({
      data: {
        walletId: data.walletId,
        transactionId: data.transactionId,
        amount: data.amount,
        type: data.type
      }
    });
  }
}