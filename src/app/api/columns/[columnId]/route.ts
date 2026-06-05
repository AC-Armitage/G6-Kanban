import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { columns } from "@/db/schema";
import { getUserFromRequest } from "@/lib/auth";
import { canAccessBoard, boardIdForColumn } from "@/lib/guards";
import { getIo } from "@/lib/io";

async function authorize(userId: string, columnId: string) {
  const boardId = await boardIdForColumn(columnId);
  if (!boardId) return null;
  return (await canAccessBoard(userId, boardId)) ? boardId : null;
}

const schema = z.object({
  title: z.string().min(1).max(120).optional(),
  wipLimit: z.number().int().min(0).max(999).nullable().optional(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ columnId: string }> }
) {
  const me = getUserFromRequest(req);
  if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { columnId } = await params;
  const boardId = await authorize(me.userId, columnId);
  if (!boardId) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const [column] = await db
    .update(columns)
    .set(parsed.data)
    .where(eq(columns.id, columnId))
    .returning();

  getIo()?.to(`board:${boardId}`).emit("columns-changed", { boardId });
  return NextResponse.json({ column, boardId });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ columnId: string }> }
) {
  const me = getUserFromRequest(req);
  if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { columnId } = await params;
  const boardId = await authorize(me.userId, columnId);
  if (!boardId) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  await db.delete(columns).where(eq(columns.id, columnId));
  getIo()?.to(`board:${boardId}`).emit("columns-changed", { boardId });
  return NextResponse.json({ ok: true, boardId });
}
