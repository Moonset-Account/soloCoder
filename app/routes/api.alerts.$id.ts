import { createAPIFileRoute } from "@tanstack/react-start/api";
import { eq } from "drizzle-orm";
import { db } from "~/db";
import { alerts } from "~/db/schema";
import { z } from "zod";

export const Route = createAPIFileRoute("/api/alerts/$id")({
  PATCH: async ({ request, params }) => {
    try {
      const body = await request.json();

      const schema = z.object({
        status: z.enum(["active", "acknowledged", "resolved", "dismissed"]),
        resolutionNote: z.string().optional(),
      });

      const validated = schema.parse(body);

      const updateData: any = {
        status: validated.status,
      };

      if (validated.status === "acknowledged") {
        updateData.acknowledgedAt = new Date();
        updateData.acknowledgedBy = 1;
      }

      if (validated.status === "resolved") {
        updateData.resolvedAt = new Date();
        updateData.resolvedBy = 1;
        updateData.resolutionNote = validated.resolutionNote;
      }

      const [alert] = await db
        .update(alerts)
        .set(updateData)
        .where(eq(alerts.id, parseInt(params.id)))
        .returning();

      if (!alert) {
        return new Response(JSON.stringify({ success: false, error: "告警不存在" }), {
          headers: { "Content-Type": "application/json" },
          status: 404,
        });
      }

      return new Response(JSON.stringify({ success: true, data: alert }), {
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
