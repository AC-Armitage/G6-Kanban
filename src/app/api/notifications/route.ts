import { NextRequest, NextResponse } from "next/server";
import { eq, desc } from "drizzle-orm";
import { db } from "@/db";
import { notifications } from "@/db/schema";
import { getUserFromRequest } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const me = getUserFromRequest(req);
  if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rows = await db.query.notifications.findMany({
    where: eq(notifications.userId, me.userId),
    orderBy: desc(notifications.createdAt),
    limit: 50,
  });
  return NextResponse.json({ notifications: rows });
}

export async function PATCH(req: NextRequest) {
  const me = getUserFromRequest(req);
  if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  await db
    .update(notifications)
    .set({ read: true })
    .where(eq(notifications.userId, me.userId));
  return NextResponse.json({ ok: true });
}
