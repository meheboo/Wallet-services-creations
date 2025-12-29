// import { Prisma } from '@prisma/client';
// import { LedgerRepository } from '../repositories/ledger.repo';
// import { WalletRepository } from '../repositories/wallet.repo';
// import { TransactionRepository } from '../repositories/transaction.repo';

// const ledgerRepo = new LedgerRepository();
// const walletRepo = new WalletRepository();
// const transactionRepo = new TransactionRepository();

// export class WalletService {

//   // ✅ ADD THIS METHOD
//   async createWallet() {
//     return walletRepo.createWallet();
//   }

//   async deposit(walletId: string, amount: number) {
//     console.log(`\n🔵 SERVICE: Deposit Request Received`);
//     console.log(`   > Wallet ID: ${walletId}`);
//     console.log(`   > Amount Raw: ${amount} (Type: ${typeof amount})`);

//     const amountDec = new Prisma.Decimal(amount);

//     const tx = await transactionRepo.create({
//       walletId,
//       amount: amountDec,
//       type: 'CREDIT'
//     });

//     const updatedWallet = await walletRepo.updateBalances(
//       walletId,
//       amountDec,
//       amountDec
//     );

//     await transactionRepo.updateStatus(tx.id, 'SUCCESS');

//     await ledgerRepo.recordEntry({
//       walletId,
//       transactionId: tx.id,
//       amount: amountDec,
//       type: 'CREDIT'
//     });

//     return {
//       message: 'Deposit Successful',
//       transactionId: tx.id,
//       wallet: updatedWallet
//     };
//   }

//   async initiateDebit(walletId: string, amount: number) {
//     const amountDec = new Prisma.Decimal(amount);

//     const wallet = await walletRepo.findById(walletId);
//     if (!wallet || wallet.availableBalance.lessThan(amountDec)) {
//       throw new Error('Insufficient Available Balance');
//     }

//     const tx = await transactionRepo.create({
//       walletId,
//       amount: amountDec,
//       type: 'DEBIT'
//     });

//     await walletRepo.updateBalances(
//       walletId,
//       new Prisma.Decimal(0),
//       amountDec.negated()
//     );

//     return { message: 'Debit Initiated', transactionId: tx.id };
//   }

//   async processTransactionResult(
//     transactionId: string,
//     newStatus: 'SUCCESS' | 'FAILED'
//   ) {
//     const tx = await transactionRepo.findById(transactionId);
//     if (!tx) throw new Error('Transaction not found');
//     if (tx.type !== 'DEBIT') {
//       throw new Error('Logic only for Debits in this example');
//     }

//     const amount = tx.amount;
//     const zero = new Prisma.Decimal(0);

//     if (tx.status === 'INITIATED' && newStatus === 'SUCCESS') {
//       await walletRepo.updateBalances(tx.walletId, amount.negated(), zero);
//       await ledgerRepo.recordEntry({
//         walletId: tx.walletId,
//         transactionId: tx.id,
//         amount,
//         type: 'DEBIT'
//       });
//     }

//     if (tx.status === 'INITIATED' && newStatus === 'FAILED') {
//       await walletRepo.updateBalances(tx.walletId, zero, amount);
//     }

//     if (tx.status === 'SUCCESS' && newStatus === 'FAILED') {
//       await walletRepo.updateBalances(tx.walletId, amount, amount);
//     }

//     if (tx.status === 'FAILED' && newStatus === 'SUCCESS') {
//       await walletRepo.updateBalances(
//         tx.walletId,
//         amount.negated(),
//         amount.negated()
//       );
//       await ledgerRepo.recordEntry({
//         walletId: tx.walletId,
//         transactionId: tx.id,
//         amount,
//         type: 'DEBIT'
//       });
//     }

//     await transactionRepo.updateStatus(transactionId, newStatus);

//     return { status: newStatus, message: 'Balances Adjusted' };
//   }
// }


import { Prisma } from '@prisma/client';
import { LedgerRepository } from '../repositories/ledger.repo';
import { WalletRepository } from '../repositories/wallet.repo';
import { TransactionRepository } from '../repositories/transaction.repo';
import redisClient from '../cache/redisClient';

import { transactionQueue } from '../queue/transaction.queue';


const ledgerRepo = new LedgerRepository();
const walletRepo = new WalletRepository();
const transactionRepo = new TransactionRepository();

export class WalletService {

  async createWallet() {
    const wallet = await walletRepo.createWallet();
    await redisClient.setEx(`wallet:${wallet.id}`, 60, JSON.stringify(wallet));
    return wallet;
  }

  async deposit(walletId: string, amount: number) {
    const amountDec = new Prisma.Decimal(amount);

    const tx = await transactionRepo.create({
      walletId,
      amount: amountDec,
      type: 'CREDIT'
    });

    const updatedWallet = await walletRepo.updateBalances(walletId, amountDec, amountDec);

    await transactionRepo.updateStatus(tx.id, 'SUCCESS');

    await ledgerRepo.recordEntry({
      walletId,
      transactionId: tx.id,
      amount: amountDec,
      type: 'CREDIT'
    });

    // Invalidate cache
    await redisClient.del(`wallet:${walletId}`);
    await redisClient.del('transaction:all');
    await redisClient.del(`transaction:${tx.id}`);

    return { message: 'Deposit Successful', transactionId: tx.id, wallet: updatedWallet };
  }

  async initiateDebit(walletId: string, amount: number) {
  if (!walletId || amount <= 0) {
    throw new Error('Invalid walletId or amount');
  }

  const amountDec = new Prisma.Decimal(amount);
  const wallet = await walletRepo.findById(walletId);

  if (!wallet) throw new Error('Wallet not found');
  if (wallet.availableBalance.lessThan(amountDec)) {
    throw new Error('Insufficient Available Balance');
  }

  const tx = await transactionRepo.create({
    walletId,
    amount: amountDec,
    type: 'DEBIT'
  });

  await walletRepo.updateBalances(
    walletId,
    new Prisma.Decimal(0),
    amountDec.negated()
  );

  // 🔥 PUSH TO QUEUE
  await transactionQueue.add(
    'process-debit',
    { transactionId: tx.id },
    { delay: 5000, attempts: 3 }
  );

  // cache cleanup
  await redisClient.del(`wallet:${walletId}`);
  await redisClient.del('transaction:all');

  return {
    message: 'Debit initiated and queued',
    transactionId: tx.id
  };
}


  async processTransactionResult(transactionId: string, newStatus: 'SUCCESS' | 'FAILED') {
    const tx = await transactionRepo.findById(transactionId);
    if (!tx) throw new Error('Transaction not found');
    if (tx.type !== 'DEBIT') throw new Error('Logic only for Debits in this example');

    const amount = tx.amount;
    const zero = new Prisma.Decimal(0);

    if (tx.status === 'INITIATED' && newStatus === 'SUCCESS') {
      await walletRepo.updateBalances(tx.walletId, amount.negated(), zero);
      await ledgerRepo.recordEntry({ walletId: tx.walletId, transactionId: tx.id, amount, type: 'DEBIT' });
    }

    if (tx.status === 'INITIATED' && newStatus === 'FAILED') {
      await walletRepo.updateBalances(tx.walletId, zero, amount);
    }

    if (tx.status === 'SUCCESS' && newStatus === 'FAILED') {
      await walletRepo.updateBalances(tx.walletId, amount, amount);
    }

    if (tx.status === 'FAILED' && newStatus === 'SUCCESS') {
      await walletRepo.updateBalances(tx.walletId, amount.negated(), amount.negated());
      await ledgerRepo.recordEntry({ walletId: tx.walletId, transactionId: tx.id, amount, type: 'DEBIT' });
    }

    await transactionRepo.updateStatus(transactionId, newStatus);

    // Invalidate caches
    await redisClient.del(`wallet:${tx.walletId}`);
    await redisClient.del('transaction:all');
    await redisClient.del(`transaction:${tx.id}`);

    return { status: newStatus, message: 'Balances Adjusted' };
  }
}
