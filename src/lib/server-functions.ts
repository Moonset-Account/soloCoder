"use server";

import { db } from "~/db/client";
import {
  books,
  priceComparisons,
  priceHistory,
  activityLogs,
  platforms,
  users,
} from "~/db/schema";
import { and, eq, desc, asc, sql, inArray, or, like } from "drizzle-orm";
import type {
  Book,
  NewBook,
  PriceComparison,
  PriceHistory,
  ActivityLog,
  Platform,
  User,
  BookStatus,
} from "~/db/schema";

export async function getBooks(filters?: {
  status?: BookStatus;
  createdBy?: string;
  search?: string;
}): Promise<Book[]> {
  const conditions = [];
  if (filters?.status) {
    conditions.push(eq(books.status, filters.status));
  }
  if (filters?.createdBy) {
    conditions.push(eq(books.createdBy, filters.createdBy));
  }
  if (filters?.search) {
    const searchTerm = `%${filters.search}%`;
    conditions.push(
      or(
        like(books.title, searchTerm),
        like(books.author, searchTerm),
        like(books.isbn, searchTerm)
      )
    );
  }

  return db
    .select()
    .from(books)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(books.updatedAt));
}

export async function getBookById(id: string): Promise<Book | null> {
  const result = await db.select().from(books).where(eq(books.id, id)).limit(1);
  return result[0] || null;
}

export async function createBook(data: NewBook): Promise<Book> {
  const result = await db.insert(books).values(data).returning();
  return result[0];
}

export async function updateBook(
  id: string,
  data: Partial<NewBook>
): Promise<Book | null> {
  const result = await db
    .update(books)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(books.id, id))
    .returning();
  return result[0] || null;
}

export async function updateBookStatus(
  id: string,
  status: BookStatus
): Promise<Book | null> {
  return updateBook(id, { status });
}

export async function deleteBook(id: string): Promise<void> {
  await db.delete(books).where(eq(books.id, id));
}

export async function getPriceComparisons(
  bookId: string
): Promise<(PriceComparison & { platform: Platform })[]> {
  return db
    .select({
      ...priceComparisons,
      platform: platforms,
    })
    .from(priceComparisons)
    .leftJoin(platforms, eq(priceComparisons.platformId, platforms.id))
    .where(eq(priceComparisons.bookId, bookId))
    .orderBy(desc(priceComparisons.comparedAt));
}

export async function getLatestPriceComparison(
  bookId: string
): Promise<(PriceComparison & { platform: Platform }) | null> {
  const result = await db
    .select({
      ...priceComparisons,
      platform: platforms,
    })
    .from(priceComparisons)
    .leftJoin(platforms, eq(priceComparisons.platformId, platforms.id))
    .where(eq(priceComparisons.bookId, bookId))
    .orderBy(desc(priceComparisons.comparedAt))
    .limit(1);
  return result[0] || null;
}

export async function createPriceComparison(
  data: typeof priceComparisons.$inferInsert
): Promise<PriceComparison> {
  const result = await db.insert(priceComparisons).values(data).returning();
  return result[0];
}

export async function getPriceHistory(
  bookId: string
): Promise<
  (PriceHistory & { platform: Platform; changer: User })[]
> {
  return db
    .select({
      ...priceHistory,
      platform: platforms,
      changer: users,
    })
    .from(priceHistory)
    .leftJoin(platforms, eq(priceHistory.platformId, platforms.id))
    .leftJoin(users, eq(priceHistory.changedBy, users.id))
    .where(eq(priceHistory.bookId, bookId))
    .orderBy(desc(priceHistory.changedAt));
}

export async function createPriceHistory(
  data: typeof priceHistory.$inferInsert
): Promise<PriceHistory> {
  const result = await db.insert(priceHistory).values(data).returning();
  return result[0];
}

export async function getPlatforms(): Promise<Platform[]> {
  return db
    .select()
    .from(platforms)
    .where(eq(platforms.isActive, true))
    .orderBy(asc(platforms.name));
}

export async function createActivityLog(
  data: typeof activityLogs.$inferInsert
): Promise<ActivityLog> {
  const result = await db.insert(activityLogs).values(data).returning();
  return result[0];
}

export async function getActivityLogs(limit: number = 50): Promise<
  (ActivityLog & {
    user: User;
  })[]
> {
  return db
    .select({
      ...activityLogs,
      user: users,
    })
    .from(activityLogs)
    .leftJoin(users, eq(activityLogs.userId, users.id))
    .orderBy(desc(activityLogs.createdAt))
    .limit(limit);
}

export async function getDashboardStats() {
  const totalBooks = await db
    .select({ count: sql<number>`count(*)` })
    .from(books);

  const statusCounts = await db
    .select({
      status: books.status,
      count: sql<number>`count(*)`,
    })
    .from(books)
    .groupBy(books.status);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const todayComparisons = await db
    .select({ count: sql<number>`count(*)` })
    .from(priceComparisons)
    .where(sql`compared_at >= ${today}`);

  const totalPurchaseAmount = await db
    .select({
      total: sql<number>`sum(purchase_price)`,
    })
    .from(books);

  const soldBooks = await db
    .select({ count: sql<number>`count(*)` })
    .from(books)
    .where(eq(books.status, "sold"));

  const errorBooks = await db
    .select({ count: sql<number>`count(*)` })
    .from(books)
    .where(eq(books.status, "error"));

  const recentHistory = await db
    .select({
      date: sql<string>`date(changed_at)`,
      count: sql<number>`count(*)`,
    })
    .from(priceHistory)
    .where(sql`changed_at >= date('now', '-7 days')`)
    .groupBy(sql`date(changed_at)`)
    .orderBy(sql`date(changed_at)`);

  const platformStats = await db
    .select({
      platformId: priceComparisons.platformId,
      platformName: platforms.name,
      total: sql<number>`count(*)`,
      lower: sql<number>`sum(case when status = 'lower' then 1 else 0 end)`,
      higher: sql<number>`sum(case when status = 'higher' then 1 else 0 end)`,
      equal: sql<number>`sum(case when status = 'equal' then 1 else 0 end)`,
    })
    .from(priceComparisons)
    .leftJoin(platforms, eq(priceComparisons.platformId, platforms.id))
    .groupBy(priceComparisons.platformId, platforms.name);

  return {
    totalBooks: totalBooks[0]?.count || 0,
    statusCounts: Object.fromEntries(
      statusCounts.map((s) => [s.status, s.count])
    ),
    todayComparisons: todayComparisons[0]?.count || 0,
    totalPurchaseAmount: totalPurchaseAmount[0]?.total || 0,
    soldBooks: soldBooks[0]?.count || 0,
    errorBooks: errorBooks[0]?.count || 0,
    recentHistory,
    platformStats,
  };
}

export async function runPriceComparison(bookId: string): Promise<
  (PriceComparison & {
    platform: Platform;
  })[]
> {
  const book = await getBookById(bookId);
  if (!book) {
    throw new Error("Book not found");
  }

  await updateBookStatus(bookId, "comparing");

  const activePlatforms = await getPlatforms();
  const results: (PriceComparison & {
    platform: Platform;
  })[] = [];

  const basePrice = book.purchasePrice * (1 + (book.targetProfitMargin || 0.3));

  for (const platform of activePlatforms) {
    await new Promise((resolve) => setTimeout(resolve, 100));

    const competitorPrice =
      basePrice + (Math.random() - 0.5) * basePrice * 0.4;
    const ourPrice = basePrice + (Math.random() - 0.5) * basePrice * 0.2;
    const competitorShipping = Math.random() > 0.5 ? 5 : 0;
    const ourShipping = Math.random() > 0.5 ? 5 : 0;
    const competitorTotal = competitorPrice + competitorShipping;
    const ourTotal = ourPrice + ourShipping;

    let status: "higher" | "lower" | "equal" | "error";
    if (Math.random() < 0.05) {
      status = "error";
    } else if (ourTotal < competitorTotal * 0.98) {
      status = "lower";
    } else if (ourTotal > competitorTotal * 1.02) {
      status = "higher";
    } else {
      status = "equal";
    }

    const comparison = await createPriceComparison({
      id: `comp-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
      bookId,
      platformId: platform.id,
      competitorPrice: status === "error" ? null : Math.round(competitorPrice * 100) / 100,
      competitorShipping: status === "error" ? null : competitorShipping,
      competitorTotal: status === "error" ? null : Math.round(competitorTotal * 100) / 100,
      ourPrice: status === "error" ? null : Math.round(ourPrice * 100) / 100,
      ourShipping: status === "error" ? null : ourShipping,
      ourTotal: status === "error" ? null : Math.round(ourTotal * 100) / 100,
      priceDifference:
        status === "error"
          ? null
          : Math.round((ourTotal - competitorTotal) * 100) / 100,
      position: status === "error" ? null : Math.floor(Math.random() * 10) + 1,
      status,
    });

    results.push({ ...comparison, platform });
  }

  const hasError = results.some((r) => r.status === "error");
  await updateBookStatus(
    bookId,
    hasError ? "error" : "price_updated"
  );

  return results;
}

export async function updateBookPrice(
  bookId: string,
  platformId: string,
  newPrice: number,
  reason: string,
  userId: string
): Promise<PriceHistory | null> {
  const book = await getBookById(bookId);
  if (!book) return null;

  const existingComparisons = await getPriceComparisons(bookId);
  const existingComparison = existingComparisons.find(
    (c) => c.platformId === platformId
  );

  const history = await createPriceHistory({
    id: `history-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
    bookId,
    platformId,
    oldPrice: existingComparison?.ourPrice || null,
    newPrice,
    reason,
    changedBy: userId,
  });

  await updateBook(bookId, {
    status: "price_updated",
  });

  return history;
}

export async function markBookAsSold(
  bookId: string,
  userId: string
): Promise<Book | null> {
  const book = await updateBookStatus(bookId, "sold");
  if (book) {
    await createActivityLog({
      id: `log-${Date.now()}`,
      userId,
      action: "sold",
      entityType: "book",
      entityId: bookId,
      details: JSON.stringify({ title: book.title }),
    });
  }
  return book;
}
