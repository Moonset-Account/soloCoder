import { createAPIFileRoute } from "@tanstack/react-start/api";
import { eq } from "drizzle-orm";
import { db } from "~/db";
import { currentRecords } from "~/db/schema";
import { z } from "zod";

export const Route = createAPIFileRoute("/api/records/$id")({
  PATCH: async ({ request, params }) => {
    try {
      const body = await request.json();

      const schema = z.object({
        status: z.enum(["pending", "confirmed", "resolved", "false_alarm"]).optional(),
        isAnomaly: z.boolean().optional(),
        anomalyType: z.enum(["overcurrent", "voltage_fluctuation", "harmonic", "unstable"]).optional().nullable(),
        remark: z.string().optional(),
      });

      const validated = schema.parse(body);

      const [record] = await db
        .update(currentRecords)
        .set({
          ...validated,
          checkedAt: new Date(),
        })
        .where(eq(currentRecords.id, parseInt(params.id)))
        .returning();

      if (!record) {
        return new Response(JSON.stringify({ success: false, error: "记录不存在" }), {
          headers: { "Content-Type": "application/json" },
          status: 404,
        });
      }

      return new Response(JSON.stringify({ success: true, data: record }), {
        headers: { "Content-Type": "application/json" },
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
