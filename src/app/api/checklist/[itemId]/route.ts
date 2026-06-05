import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { checklistItems } from "@/db/schema";
import { getUserFromRequest } from "@/lib/auth";
import { canAccessBoard, boardIdForTask } from "@/lib/guards";

async function authorize(userId: string, itemId: string) {
  const item = await db.query.checklistItems.findFirst({ where: eq(checklistItems.id, itemId) });
  if (!item) return null;
  const boardId = await boardIdForTask(item.taskId);
  if (!boardId || !(await canAccessBoard(userId, boardId))) return null;
  return { item, boardId };
}

const schema = z.object({
  text: z.string().min(1).max(300).optional(),
  done: z.boolean().optional(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ itemId: string }> }
) {
  const me = getUserFromRequest(req);
  if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { itemId } = await params;
  const ctx = await authorize(me.userId, itemId);
  if (!ctx) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const [item] = await db
    .update(checklistItems)
    .set(parsed.data)
    .where(eq(checklistItems.id, itemId))
    .returning();

  return NextResponse.json({ item, boardId: ctx.boardId, taskId: ctx.item.taskId });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ itemId: string }> }
) {
  const me = getUserFromRequest(req);
  if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { itemId } = await params;
  const ctx = await authorize(me.userId, itemId);
  if (!ctx) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  await db.delete(checklistItems).where(eq(checklistItems.id, itemId));
  return NextResponse.json({ ok: true, boardId: ctx.boardId, taskId: ctx.item.taskId });
}
