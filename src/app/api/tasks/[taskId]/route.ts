import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { tasks, notifications } from "@/db/schema";
import { getUserFromRequest } from "@/lib/auth";
import { canAccessBoard, boardIdForTask } from "@/lib/guards";
import { getIo } from "@/lib/io";
import { recordActivity } from "@/lib/activity";

const patchSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().max(5000).nullable().optional(),
  assigneeId: z.string().uuid().nullable().optional(),
  priority: z.enum(["none", "low", "medium", "high", "urgent"]).optional(),
  dueDate: z.string().datetime().nullable().optional(),
});

async function authorize(userId: string, taskId: string) {
  const boardId = await boardIdForTask(taskId);
  if (!boardId) return null;
  const board = await canAccessBoard(userId, boardId);
  return board ? boardId : null;
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ taskId: string }> }
) {
  const me = getUserFromRequest(req);
  if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { taskId } = await params;
  const boardId = await authorize(me.userId, taskId);
  if (!boardId) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const { dueDate, ...rest } = parsed.data;
  const updates: Record<string, unknown> = { ...rest };
  if (dueDate !== undefined) updates.dueDate = dueDate ? new Date(dueDate) : null;

  const [task] = await db
    .update(tasks)
    .set(updates)
    .where(eq(tasks.id, taskId))
    .returning();

  // Record a human-readable activity describing what changed.
  const changes: string[] = [];
  if (rest.title !== undefined) changes.push(`renamed the task`);
  if (rest.priority !== undefined) changes.push(`set priority to ${rest.priority}`);
  if (dueDate !== undefined) changes.push(dueDate ? `set a due date` : `cleared the due date`);
  if (rest.assigneeId !== undefined) changes.push(rest.assigneeId ? `changed the assignee` : `unassigned the task`);
  if (changes.length) {
    await recordActivity(boardId, taskId, me.userId, "task.update", `${changes.join(", ")} on “${task.title}”`);
  }

  if (parsed.data.assigneeId && parsed.data.assigneeId !== me.userId) {
    const [notif] = await db
      .insert(notifications)
      .values({ userId: parsed.data.assigneeId, message: `You were assigned a task: ${task.title}` })
      .returning();
    getIo()?.to(`user:${parsed.data.assigneeId}`).emit("notification", {
      id: notif.id,
      message: notif.message,
      read: false,
      createdAt: notif.createdAt.toISOString(),
    });
  }

  return NextResponse.json({ task, boardId });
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

  const existing = await db.query.tasks.findFirst({ where: eq(tasks.id, taskId), columns: { title: true } });
  await db.delete(tasks).where(eq(tasks.id, taskId));
  // taskId FK is set-null on delete, so the activity row survives.
  await recordActivity(boardId, null, me.userId, "task.delete", `deleted “${existing?.title ?? "a task"}”`);
  return NextResponse.json({ ok: true, boardId });
}
