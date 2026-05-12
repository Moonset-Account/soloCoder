import { sqliteTable, text, integer, real } from "drizzle-orm/sqlite-core";

export const dormitories = sqliteTable("dormitories", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  building: text("building").notNull(),
  roomNumber: text("room_number").notNull(),
  floor: integer("floor").notNull(),
  studentCount: integer("student_count").default(4),
  status: text("status", { enum: ["normal", "warning", "danger"] }).default("normal"),
  lastCheckDate: integer("last_check_date", { mode: "timestamp" }),
});

export const currentRecords = sqliteTable("current_records", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  dormitoryId: integer("dormitory_id")
    .notNull()
    .references(() => dormitories.id),
  timestamp: integer("timestamp", { mode: "timestamp" }).notNull(),
  currentValue: real("current_value").notNull(),
  voltage: real("voltage").default(220),
  power: real("power"),
  powerFactor: real("power_factor"),
  harmonicDistortion: real("harmonic_distortion"),
  isAnomaly: integer("is_anomaly", { mode: "boolean" }).default(false),
  anomalyType: text("anomaly_type", {
    enum: ["overcurrent", "voltage_fluctuation", "harmonic", "unstable", null],
  }),
  status: text("status", { enum: ["pending", "confirmed", "resolved", "false_alarm"] }).default("pending"),
  remark: text("remark"),
  operatorId: integer("operator_id"),
  checkedAt: integer("checked_at", { mode: "timestamp" }),
});

export const alerts = sqliteTable("alerts", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  recordId: integer("record_id")
    .notNull()
    .references(() => currentRecords.id),
  dormitoryId: integer("dormitory_id")
    .notNull()
    .references(() => dormitories.id),
  alertType: text("alert_type", {
    enum: ["overcurrent", "voltage_fluctuation", "harmonic", "unstable"],
  }).notNull(),
  severity: text("severity", { enum: ["low", "medium", "high", "critical"] }).notNull(),
  message: text("message").notNull(),
  status: text("status", { enum: ["active", "acknowledged", "resolved", "dismissed"] }).default("active"),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  acknowledgedAt: integer("acknowledged_at", { mode: "timestamp" }),
  resolvedAt: integer("resolved_at", { mode: "timestamp" }),
  acknowledgedBy: integer("acknowledged_by"),
  resolvedBy: integer("resolved_by"),
  resolutionNote: text("resolution_note"),
});

export const users = sqliteTable("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  username: text("username").unique().notNull(),
  name: text("name").notNull(),
  role: text("role", { enum: ["admin", "operator"] }).notNull(),
  passwordHash: text("password_hash").notNull(),
});

export type Dormitory = typeof dormitories.$inferSelect;
export type CurrentRecord = typeof currentRecords.$inferSelect;
export type Alert = typeof alerts.$inferSelect;
export type User = typeof users.$inferSelect;
