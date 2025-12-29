import { prisma } from '../db';
import { Prisma } from '@prisma/client'; // 👈 Change import

export class TransactionRepository {
  // 👇 Change type here
  async create(data: { walletId: string, amount: Prisma.Decimal, type: 'DEBIT' | 'CREDIT' }) {
    return prisma.transaction.create({
      data: {
        walletId: data.walletId,
        amount: data.amount,
        type: data.type,
        status: 'INITIATED'
      }
    });
  }

  async updateStatus(id: string, status: 'SUCCESS' | 'FAILED') {
    return prisma.transaction.update({
      where: { id },
      data: { status }
    });
  }
  
  async findById(id: string) {
    return prisma.transaction.findUnique({ where: { id }});
  }


  async findAll() {
    return prisma.transaction.findMany({
      orderBy: { createdAt: 'desc' }
    });
  }


  async search(filters: { id?: string; amount?: number }) {
  const where: any = {};

  if (filters.id) {
    where.id = filters.id;
  }

  if (filters.amount !== undefined) {
    const amt = new Prisma.Decimal(filters.amount);

    where.amount = {
      gte: amt,
      lte: amt
    };
  }

  return prisma.transaction.findMany({
    where,
    orderBy: { createdAt: 'desc' }
  });
}


}