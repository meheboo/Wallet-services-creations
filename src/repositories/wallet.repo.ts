import { prisma } from '../db';
import { Prisma } from '@prisma/client';

export class WalletRepository {
  async findById(walletId: string) {
    return prisma.wallet.findUnique({ where: { id: walletId } });
  }

  async createWallet() {
    return prisma.wallet.create({
      data: { mainBalance: 0.0, availableBalance: 0.0 }
    });
  }

  async updateBalances(walletId: string, mainChange: Prisma.Decimal, availableChange: Prisma.Decimal) {
    console.log(`\n🔍 REPO: Updating Wallet [${walletId}]`);
    console.log(`   > Main Change: ${mainChange.toString()}`);
    console.log(`   > Available Change: ${availableChange.toString()}`);

    try {
      // Check if wallet exists first
      const exists = await this.findById(walletId);
      if (!exists) {
        console.error("❌ REPO ERROR: Wallet ID not found in DB!");
        throw new Error("Wallet not found");
      }
      console.log(`   > Current Balance in DB: Main=${exists.mainBalance}, Available=${exists.availableBalance}`);

      // Perform Update
      const updatedWallet = await prisma.wallet.update({
        where: { id: walletId },
        data: {
          mainBalance: { increment: mainChange },
          availableBalance: { increment: availableChange }
        }
      });

      console.log(`✅ REPO SUCCESS: New Balance -> Main=${updatedWallet.mainBalance}, Available=${updatedWallet.availableBalance}\n`);
      return updatedWallet;

    } catch (error) {
      console.error("❌ REPO CRITICAL ERROR:", error);
      throw error;
    }
  }
}