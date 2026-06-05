import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { labels } from "@/db/schema";
import { getUserFromRequest } from "@/lib/auth";
import { canAccessBoard } from "@/lib/guards";
import { getIo } from "@/lib/io";

export async function GET(req: NextRequest) {
  const me = getUserFromRequest(req);
  if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const boardId = req.nextUrl.searchParams.get("boardId");
  if (!boardId || !(await canAccessBoard(me.userId, boardId)))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const rows = await db.query.labels.findMany({ where: eq(labels.boardId, boardId) });
  return NextResponse.json({ labels: rows });
}

const schema = z.object({
  boardId: z.string().uuid(),
  name: z.string().min(1).max(60),
  color: z.string().min(1).max(20),
});

export async function POST(req: NextRequest) {
  const me = getUserFromRequest(req);
  if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  if (!(await canAccessBoard(me.userId, parsed.data.boardId)))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const [label] = await db
    .insert(labels)
    .values({ boardId: parsed.data.boardId, name: parsed.data.name, color: parsed.data.color })
    .returning();

  getIo()?.to(`board:${parsed.data.boardId}`).emit("labels-changed", { boardId: parsed.data.boardId });
  return NextResponse.json({ label }, { status: 201 });
}
