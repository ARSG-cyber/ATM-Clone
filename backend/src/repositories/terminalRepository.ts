import { prisma } from '../config/prisma.js';

export const terminalRepository = {
  findAll() {
    return prisma.atmTerminal.findMany({
      orderBy: { terminalCode: 'asc' },
    });
  },

  findByCode(terminalCode: string) {
    return prisma.atmTerminal.findUnique({
      where: { terminalCode },
    });
  },
};
