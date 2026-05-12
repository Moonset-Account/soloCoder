import { createAPIFileRoute } from "@tanstack/react-start/api";
import { eq, and, desc, gte } from "drizzle-orm";
import { db } from "~/db";
import { alerts, dormitories } from "~/db/schema";
import { z } from "zod";

export const Route = createAPIFileRoute("/api/alerts")({
  GET: async ({ request }) => {
    const url = new URL(request.url);
    const status = url.searchParams.get("status");
    const severity = url.searchParams.get("severity");
    const limit = url.searchParams.get("limit");

    let query = db
      .select({
        alert: alerts,
        dormitory: {
          building: dormitories.building,
          roomNumber: dormitories.roomNumber,
        },
      })
      .from(alerts)
      .leftJoin(dormitories, eq(alerts.dormitoryId, dormitories.id));

    if (status) {
      query = query.where(eq(alerts.status, status));
    }

    if (severity) {
      query = query.where(eq(alerts.severity, severity));
    }

    query = query.orderBy(desc(alerts.createdAt));

    if (limit) {
      query = query.limit(parseInt(limit));
    }

    const data = await query;

    return new Response(JSON.stringify(data), {
      headers: { "Content-Type": "application/json" },
    });
  },
});
