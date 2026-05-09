import { sqliteTable, text, integer, real, index } from "drizzle-orm/sqlite-core";

export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  role: text("role", { enum: ["admin", "user"] }).notNull().default("user"),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const books = sqliteTable(
  "books",
  {
    id: text("id").primaryKey(),
    isbn: text("isbn"),
    title: text("title").notNull(),
    author: text("author"),
    publisher: text("publisher"),
    publishDate: text("publish_date"),
    condition: text("condition", {
      enum: ["new", "like_new", "good", "fair", "poor"],
    })
      .notNull()
      .default("good"),
    purchasePrice: real("purchase_price").notNull(),
    targetProfitMargin: real("target_profit_margin").default(0.3),
    status: text("status", {
      enum: [
        "pending",
        "comparing",
        "price_updated",
        "sold",
        "removed",
        "error",
      ],
    })
      .notNull()
      .default("pending"),
    notes: text("notes"),
    createdBy: text("created_by")
      .notNull()
      .references(() => users.id),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date()),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => ({
    statusIdx: index("books_status_idx").on(table.status),
    createdByIdx: index("books_created_by_idx").on(table.createdBy),
    isbnIdx: index("books_isbn_idx").on(table.isbn),
  })
);

export const platforms = sqliteTable("platforms", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  code: text("code").notNull().unique(),
  baseUrl: text("base_url"),
  feePercentage: real("fee_percentage").default(0),
  isActive: integer("is_active", { mode: "boolean" })
    .notNull()
    .default(true),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const priceComparisons = sqliteTable(
  "price_comparisons",
  {
    id: text("id").primaryKey(),
    bookId: text("book_id")
      .notNull()
      .references(() => books.id, { onDelete: "cascade" }),
    platformId: text("platform_id")
      .notNull()
      .references(() => platforms.id),
    competitorPrice: real("competitor_price"),
    competitorShipping: real("competitor_shipping").default(0),
    competitorTotal: real("competitor_total"),
    ourPrice: real("our_price"),
    ourShipping: real("our_shipping").default(0),
    ourTotal: real("our_total"),
    priceDifference: real("price_difference"),
    position: integer("position"),
    status: text("status", {
      enum: ["higher", "lower", "equal", "not_found", "error"],
    }).notNull(),
    comparedAt: integer("compared_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => ({
    bookIdIdx: index("price_comparisons_book_id_idx").on(table.bookId),
    comparedAtIdx: index("price_comparisons_compared_at_idx").on(
      table.comparedAt
    ),
  })
);

export const priceHistory = sqliteTable(
  "price_history",
  {
    id: text("id").primaryKey(),
    bookId: text("book_id")
      .notNull()
      .references(() => books.id, { onDelete: "cascade" }),
    platformId: text("platform_id")
      .notNull()
      .references(() => platforms.id),
    oldPrice: real("old_price"),
    newPrice: real("new_price").notNull(),
    reason: text("reason"),
    changedBy: text("changed_by")
      .notNull()
      .references(() => users.id),
    changedAt: integer("changed_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => ({
    bookIdIdx: index("price_history_book_id_idx").on(table.bookId),
    changedAtIdx: index("price_history_changed_at_idx").on(table.changedAt),
  })
);

export const activityLogs = sqliteTable(
  "activity_logs",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id),
    action: text("action").notNull(),
    entityType: text("entity_type").notNull(),
    entityId: text("entity_id"),
    details: text("details", { mode: "json" }),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => ({
    userIdIdx: index("activity_logs_user_id_idx").on(table.userId),
    createdAtIdx: index("activity_logs_created_at_idx").on(table.createdAt),
  })
);

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Book = typeof books.$inferSelect;
export type NewBook = typeof books.$inferInsert;
export type Platform = typeof platforms.$inferSelect;
export type NewPlatform = typeof platforms.$inferInsert;
export type PriceComparison = typeof priceComparisons.$inferSelect;
export type NewPriceComparison = typeof priceComparisons.$inferInsert;
export type PriceHistory = typeof priceHistory.$inferSelect;
export type NewPriceHistory = typeof priceHistory.$inferInsert;
export type ActivityLog = typeof activityLogs.$inferSelect;
export type NewActivityLog = typeof activityLogs.$inferInsert;

export type BookStatus = Book["status"];
export type BookCondition = Book["condition"];
export type ComparisonStatus = PriceComparison["status"];
