import { createAPIFileRoute } from "@tanstack/react-start/api";
import { eq, and, desc, gte } from "drizzle-orm";
import { db } from "~/db";
import { dormitories, currentRecords, alerts } from "~/db/schema";

export const Route = createAPIFileRoute("/api/dormitories")({
  GET: async ({ request }) => {
    const url = new URL(request.url);
    const building = url.searchParams.get("building");
    const floor = url.searchParams.get("floor");

    let query = db.select().from(dormitories);

    if (building) {
      query = query.where(eq(dormitories.building, building));
    }
    if (floor) {
      query = query.where(eq(dormitories.floor, parseInt(floor)));
    }

    const data = await query.orderBy(dormitories.building, dormitories.roomNumber);

    return new Response(JSON.stringify(data), {
      headers: { "Content-Type": "application/json" },
    });
  },
});
