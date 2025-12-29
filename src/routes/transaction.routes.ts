import { Router } from 'express';
import { TransactionController } from '../controllers/transaction.controller';

const router = Router();
const controller = new TransactionController();

router.get('/transactions', controller.getAllOrSingle);
router.get('/transactions/search', controller.search);

export default router;
