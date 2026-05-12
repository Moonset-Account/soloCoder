import { PrismaClient, UserRole } from '@prisma/client';

declare global {
  namespace App {
    interface Locals {
      user: {
        id: string;
        name: string;
        role: UserRole;
      } | null;
    }
  }
  var __prisma: PrismaClient | undefined;
}

export {};
