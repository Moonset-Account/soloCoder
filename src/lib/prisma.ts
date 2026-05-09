import { PrismaClient as PrismaClientValue } from '../generated/prisma';

type PrismaClient = InstanceType<typeof PrismaClientValue>;

let prisma: PrismaClient;

if (import.meta.env.PROD) {
  prisma = new PrismaClientValue();
} else {
  if (!(global as any).prisma) {
    (global as any).prisma = new PrismaClientValue();
  }
  prisma = (global as any).prisma;
}

export default prisma;
