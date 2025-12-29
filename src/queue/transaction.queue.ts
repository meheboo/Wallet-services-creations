import { Queue } from 'bullmq';
import { queueConnection } from './queue.connection';

// export const transactionQueue = new Queue('transaction-queue', {
//   connection: queueConnection
// });
export const transactionQueue = new Queue('transaction-queue', {
  connection: {
    url: process.env.REDIS_URL || 'redis://localhost:6379',
    maxRetriesPerRequest: null
  }
});