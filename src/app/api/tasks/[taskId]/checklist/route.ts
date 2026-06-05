import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eq, asc, sql } from "drizzle-orm";
import { db } from "@/db";
import { checklistItems } from "@/db/schema";
import { getUserFromRequest } from "@/lib/auth";
import { canAccessBoard, boardIdForTask } from "@/lib/guards";

async function authorize(userId: string, taskId: string) {
  const boardId = await boardIdForTask(taskId);
  if (!boardId) return null;
  return (await canAccessBoard(userId, boardId)) ? boardId : null;
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ taskId: string }> }
) {
  const me = getUserFromRequest(req);
  if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { taskId } = await params;
  if (!(await authorize(me.userId, taskId)))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const rows = await db.query.checklistItems.findMany({
    where: eq(checklistItems.taskId, taskId),
    orderBy: asc(checklistItems.position),
  });
  return NextResponse.json({ items: rows });
}

const schema = z.object({ text: z.string().min(1).max(300) });

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ taskId: string }> }
) {
  const me = getUserFromRequest(req);
  if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { taskId } = await params;
  const boardId = await authorize(me.userId, taskId);
  if (!boardId) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const [{ count }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(checklistItems)
    .where(eq(checklistItems.taskId, taskId));

  const [item] = await db
    .insert(checklistItems)
    .values({ taskId, text: parsed.data.text, position: count })
    .returning();

  return NextResponse.json({ item, boardId }, { status: 201 });
}
