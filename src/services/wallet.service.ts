import { Prisma } from '@prisma/client'; // 👈 Change import
import { LedgerRepository } from '../repositories/ledger.repo';
import { WalletRepository } from '../repositories/wallet.repo';
import { TransactionRepository } from '../repositories/transaction.repo';

const ledgerRepo = new LedgerRepository();
const walletRepo = new WalletRepository();
const transactionRepo = new TransactionRepository();

export class WalletService {
  
  // src/services/wallet.service.ts
async deposit(walletId: string, amount: number) {
    console.log(`\n🔵 SERVICE: Deposit Request Received`);
    console.log(`   > Wallet ID: ${walletId}`);
    console.log(`   > Amount Raw: ${amount} (Type: ${typeof amount})`);

    const amountDec = new Prisma.Decimal(amount);
    
    // 1. Create Transaction
    const tx = await transactionRepo.create({ walletId, amount: amountDec, type: 'CREDIT' });
    
    // 2. Update Balances
    const updatedWallet = await walletRepo.updateBalances(walletId, amountDec, amountDec);
    
    // 3. Update Status
    await transactionRepo.updateStatus(tx.id, 'SUCCESS');
    await ledgerRepo.recordEntry({ walletId, transactionId: tx.id, amount: amountDec, type: 'CREDIT' });

    return { 
      message: "Deposit Successful", 
      transactionId: tx.id,
      wallet: updatedWallet 
    };
  }

  async initiateDebit(walletId: string, amount: number) {
    const amountDec = new Prisma.Decimal(amount); // 👈 Use Prisma.Decimal
    
    const wallet = await walletRepo.findById(walletId);
    if (!wallet || wallet.availableBalance.lessThan(amountDec)) {
      throw new Error("Insufficient Available Balance");
    }

    const tx = await transactionRepo.create({ walletId, amount: amountDec, type: 'DEBIT' });
    
    // 👇 Use Prisma.Decimal(0)
    await walletRepo.updateBalances(walletId, new Prisma.Decimal(0), amountDec.negated());

    return { message: "Debit Initiated", transactionId: tx.id };
  }

  async processTransactionResult(transactionId: string, newStatus: 'SUCCESS' | 'FAILED') {
    const tx = await transactionRepo.findById(transactionId);
    if (!tx) throw new Error("Transaction not found");
    if (tx.type !== 'DEBIT') throw new Error("Logic only for Debits in this example");
    
    const amount = tx.amount;
    const oldStatus = tx.status;
    const zero = new Prisma.Decimal(0); // 👈 Define zero helper

    if (oldStatus === 'INITIATED' && newStatus === 'SUCCESS') {
        await walletRepo.updateBalances(tx.walletId, amount.negated(), zero);
        await ledgerRepo.recordEntry({ walletId: tx.walletId, transactionId: tx.id, amount, type: 'DEBIT' });
    } 
    
    else if (oldStatus === 'INITIATED' && newStatus === 'FAILED') {
        await walletRepo.updateBalances(tx.walletId, zero, amount);
    }

    else if (oldStatus === 'SUCCESS' && newStatus === 'FAILED') {
        await walletRepo.updateBalances(tx.walletId, amount, amount);
    }

    else if (oldStatus === 'FAILED' && newStatus === 'SUCCESS') {
        await walletRepo.updateBalances(tx.walletId, amount.negated(), amount.negated());
        await ledgerRepo.recordEntry({ walletId: tx.walletId, transactionId: tx.id, amount, type: 'DEBIT' });
    }

    await transactionRepo.updateStatus(transactionId, newStatus);
    return { status: newStatus, message: "Balances Adjusted" };
  }
}