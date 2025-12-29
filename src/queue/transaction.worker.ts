import { Worker } from 'bullmq';
import { queueConnection } from './queue.connection';
import { WalletService } from '../services/wallet.service';
import { TransactionService } from '../services/transaction.service';

const walletService = new WalletService();
const transactionService = new TransactionService();

export const transactionWorker = new Worker(
  'transaction-queue',
  async (job) => {
    const { transactionId } = job.data;

    console.log(`⚙️ Processing transaction ${transactionId}`);

    // 🔐 Validate INITIATED state
    await transactionService.validateInitiatedTransaction(transactionId);

    // simulate external payment gateway delay
    await new Promise(res => setTimeout(res, 5000));

    const status = Math.random() > 0.5 ? 'SUCCESS' : 'FAILED';

    await walletService.processTransactionResult(transactionId, status);

    // clear cache
    await transactionService.invalidateCache(transactionId);

    return { status };
  },
  { connection: queueConnection }
);

transactionWorker.on('completed', job => {
  console.log(`✅ Job completed: ${job.id}`);
});

transactionWorker.on('failed', (job, err) => {
  console.error(`❌ Job failed: ${job?.id}`, err.message);
});
