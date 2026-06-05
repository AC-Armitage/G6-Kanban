import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { taskLabels } from "@/db/schema";
import { getUserFromRequest } from "@/lib/auth";
import { canAccessBoard, boardIdForTask } from "@/lib/guards";

async function authorize(userId: string, taskId: string) {
  const boardId = await boardIdForTask(taskId);
  if (!boardId) return null;
  return (await canAccessBoard(userId, boardId)) ? boardId : null;
}

const schema = z.object({ labelId: z.string().uuid() });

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

  await db
    .insert(taskLabels)
    .values({ taskId, labelId: parsed.data.labelId })
    .onConflictDoNothing();

  return NextResponse.json({ ok: true, boardId }, { status: 201 });
}

export async function DELETE(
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

  await db
    .delete(taskLabels)
    .where(and(eq(taskLabels.taskId, taskId), eq(taskLabels.labelId, parsed.data.labelId)));

  return NextResponse.json({ ok: true, boardId });
}
