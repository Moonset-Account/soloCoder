import { createAPIFileRoute } from "@tanstack/react-start/api";
import { eq, and, desc, gte, count, sql } from "drizzle-orm";
import { db } from "~/db";
import { currentRecords, alerts, dormitories } from "~/db/schema";

const timeRangeMs: Record<string, number> = {
  "1h": 60 * 60 * 1000,
  "6h": 6 * 60 * 60 * 1000,
  "24h": 24 * 60 * 60 * 1000,
  "7d": 7 * 24 * 60 * 60 * 1000,
  "30d": 30 * 24 * 60 * 60 * 1000,
};

export const Route = createAPIFileRoute("/api/stats")({
  GET: async ({ request }) => {
    const url = new URL(request.url);
    const timeRange = url.searchParams.get("timeRange") || "24h";

    const now = Date.now();
    const startTime = new Date(now - timeRangeMs[timeRange] || timeRangeMs["24h"]);

    const [totalRecords] = await db
      .select({ count: count() })
      .from(currentRecords)
      .where(gte(currentRecords.timestamp, startTime));

    const [anomalyRecords] = await db
      .select({ count: count() })
      .from(currentRecords)
      .where(
        and(
          gte(currentRecords.timestamp, startTime),
          eq(currentRecords.isAnomaly, true)
        )
      );

    const [activeAlerts] = await db
      .select({ count: count() })
      .from(alerts)
      .where(eq(alerts.status, "active"));

    const [dormitoriesCount] = await db.select({ count: count() }).from(dormitories);

    const severityStats = await db
      .select({
        severity: alerts.severity,
        count: count(),
      })
      .from(alerts)
      .where(gte(alerts.createdAt, startTime))
      .groupBy(alerts.severity);

    const hourlyTrend = await db
      .select({
        hour: sql<string>`strftime('%Y-%m-%d %H:00', ${currentRecords.timestamp})`,
        total: count(),
        anomalies: count(sql<boolean>`CASE WHEN ${currentRecords.isAnomaly} THEN 1 END`),
      })
      .from(currentRecords)
      .where(gte(currentRecords.timestamp, startTime))
      .groupBy(sql`strftime('%Y-%m-%d %H:00', ${currentRecords.timestamp})`)
      .orderBy(sql`strftime('%Y-%m-%d %H:00', ${currentRecords.timestamp})`);

    const buildingStats = await db
      .select({
        building: dormitories.building,
        total: count(),
        anomalies: count(sql<boolean>`CASE WHEN ${currentRecords.isAnomaly} THEN 1 END`),
      })
      .from(currentRecords)
      .leftJoin(dormitories, eq(currentRecords.dormitoryId, dormitories.id))
      .where(gte(currentRecords.timestamp, startTime))
      .groupBy(dormitories.building);

    return new Response(
      JSON.stringify({
        totalRecords: totalRecords.count,
        anomalyRecords: anomalyRecords.count,
        activeAlerts: activeAlerts.count,
        dormitoriesCount: dormitoriesCount.count,
        severityStats,
        hourlyTrend,
        buildingStats,
      }),
      {
        headers: { "Content-Type": "application/json" },
      }
    );
  },
});
