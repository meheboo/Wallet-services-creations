import { Router } from 'express';
import { WalletController } from '../controllers/wallet.controller';

const router = Router();
const controller = new WalletController();

router.post('/wallet', controller.createWallet);
router.post('/wallet/deposit', controller.deposit);
router.post('/transaction/initiate', controller.initiateDebit);
router.post('/transaction/process', controller.processTransaction);

export default router;
