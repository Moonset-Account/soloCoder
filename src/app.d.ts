import type { PrismaClient } from '@prisma/client';
import type { SessionUser } from '$lib/types';

declare global {
  namespace App {
    interface Locals {
      user?: SessionUser;
    }
  }
  var prisma: PrismaClient;
}

export {};
