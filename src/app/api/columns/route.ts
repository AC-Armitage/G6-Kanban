import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { sql, eq } from "drizzle-orm";
import { db } from "@/db";
import { columns } from "@/db/schema";
import { getUserFromRequest } from "@/lib/auth";
import { canAccessBoard } from "@/lib/guards";

const schema = z.object({
  boardId: z.string().uuid(),
  title: z.string().min(1).max(120),
});

export async function POST(req: NextRequest) {
  const me = getUserFromRequest(req);
  if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const board = await canAccessBoard(me.userId, parsed.data.boardId);
  if (!board) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const [{ count }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(columns)
    .where(eq(columns.boardId, parsed.data.boardId));

  const [column] = await db
    .insert(columns)
    .values({ boardId: parsed.data.boardId, title: parsed.data.title, position: count })
    .returning();

  return NextResponse.json({ column }, { status: 201 });
}
