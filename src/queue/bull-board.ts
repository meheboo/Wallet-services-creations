import { createBullBoard } from '@bull-board/api';
import { BullMQAdapter } from '@bull-board/api/bullMQAdapter';
import { ExpressAdapter } from '@bull-board/express';
import { transactionQueue } from './transaction.queue';

export const serverAdapter = new ExpressAdapter();

createBullBoard({
  queues: [new BullMQAdapter(transactionQueue)],
  serverAdapter
});
