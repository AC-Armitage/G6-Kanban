import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { labels } from "@/db/schema";
import { getUserFromRequest } from "@/lib/auth";
import { canAccessBoard } from "@/lib/guards";
import { getIo } from "@/lib/io";

async function authorize(userId: string, labelId: string) {
  const label = await db.query.labels.findFirst({ where: eq(labels.id, labelId) });
  if (!label) return null;
  return (await canAccessBoard(userId, label.boardId)) ? label : null;
}

const schema = z.object({
  name: z.string().min(1).max(60).optional(),
  color: z.string().min(1).max(20).optional(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ labelId: string }> }
) {
  const me = getUserFromRequest(req);
  if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { labelId } = await params;
  const label = await authorize(me.userId, labelId);
  if (!label) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const [updated] = await db.update(labels).set(parsed.data).where(eq(labels.id, labelId)).returning();
  getIo()?.to(`board:${label.boardId}`).emit("labels-changed", { boardId: label.boardId });
  return NextResponse.json({ label: updated });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ labelId: string }> }
) {
  const me = getUserFromRequest(req);
  if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { labelId } = await params;
  const label = await authorize(me.userId, labelId);
  if (!label) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  await db.delete(labels).where(eq(labels.id, labelId));
  getIo()?.to(`board:${label.boardId}`).emit("labels-changed", { boardId: label.boardId });
  return NextResponse.json({ ok: true });
}
