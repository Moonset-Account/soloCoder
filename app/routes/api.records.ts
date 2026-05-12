import { createAPIFileRoute } from "@tanstack/react-start/api";
import { eq, and, desc, gte, between, inArray } from "drizzle-orm";
import { db } from "~/db";
import { currentRecords, dormitories } from "~/db/schema";
import { z } from "zod";

const timeRangeMs: Record<string, number> = {
  "1h": 60 * 60 * 1000,
  "6h": 6 * 60 * 60 * 1000,
  "24h": 24 * 60 * 60 * 1000,
  "7d": 7 * 24 * 60 * 60 * 1000,
  "30d": 30 * 24 * 60 * 60 * 1000,
};

export const Route = createAPIFileRoute("/api/records")({
  GET: async ({ request }) => {
    const url = new URL(request.url);
    const timeRange = url.searchParams.get("timeRange") || "24h";
    const dormitoryId = url.searchParams.get("dormitoryId");
    const isAnomaly = url.searchParams.get("isAnomaly");
    const status = url.searchParams.get("status");
    const limit = url.searchParams.get("limit");

    const now = Date.now();
    const startTime = new Date(now - timeRangeMs[timeRange] || timeRangeMs["24h"]);

    let query = db
      .select({
        record: currentRecords,
        dormitory: {
          building: dormitories.building,
          roomNumber: dormitories.roomNumber,
        },
      })
      .from(currentRecords)
      .leftJoin(dormitories, eq(currentRecords.dormitoryId, dormitories.id))
      .where(gte(currentRecords.timestamp, startTime));

    if (dormitoryId) {
      query = query.where(eq(currentRecords.dormitoryId, parseInt(dormitoryId)));
    }

    if (isAnomaly === "true") {
      query = query.where(eq(currentRecords.isAnomaly, true));
    }

    if (status) {
      query = query.where(eq(currentRecords.status, status));
    }

    query = query.orderBy(desc(currentRecords.timestamp));

    if (limit) {
      query = query.limit(parseInt(limit));
    }

    const data = await query;

    return new Response(JSON.stringify(data), {
      headers: { "Content-Type": "application/json" },
    });
  },

  POST: async ({ request }) => {
    try {
      const body = await request.json();

      const schema = z.object({
        dormitoryId: z.number(),
        currentValue: z.number().positive(),
        voltage: z.number().optional(),
        power: z.number().optional(),
        powerFactor: z.number().optional(),
        harmonicDistortion: z.number().optional(),
        isAnomaly: z.boolean().default(false),
        anomalyType: z.enum(["overcurrent", "voltage_fluctuation", "harmonic", "unstable"]).optional(),
        remark: z.string().optional(),
      });

      const validated = schema.parse(body);

      const [record] = await db
        .insert(currentRecords)
        .values({
          ...validated,
          timestamp: new Date(),
          status: "pending",
        })
        .returning();

      return new Response(JSON.stringify({ success: true, data: record }), {
        headers: { "Content-Type": "application/json" },
        status: 201,
      });
    } catch (error) {
      return new Response(
        JSON.stringify({ success: false, error: (error as Error).message }),
        {
          headers: { "Content-Type": "application/json" },
          status: 400,
        }
      );
    }
  },
});
