import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { sql, eq } from "drizzle-orm";
import { db } from "@/db";
import { tasks, notifications } from "@/db/schema";
import { getUserFromRequest } from "@/lib/auth";
import { canAccessBoard, boardIdForColumn } from "@/lib/guards";
import { getIo } from "@/lib/io";
import { recordActivity } from "@/lib/activity";

const schema = z.object({
  columnId: z.string().uuid(),
  title: z.string().min(1).max(200),
  description: z.string().max(5000).optional(),
  assigneeId: z.string().uuid().nullable().optional(),
  priority: z.enum(["none", "low", "medium", "high", "urgent"]).optional(),
  dueDate: z.string().datetime().nullable().optional(),
});

export async function POST(req: NextRequest) {
  const me = getUserFromRequest(req);
  if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const boardId = await boardIdForColumn(parsed.data.columnId);
  if (!boardId || !(await canAccessBoard(me.userId, boardId))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const [{ count }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(tasks)
    .where(eq(tasks.columnId, parsed.data.columnId));

  const [task] = await db
    .insert(tasks)
    .values({
      columnId: parsed.data.columnId,
      title: parsed.data.title,
      description: parsed.data.description ?? null,
      assigneeId: parsed.data.assigneeId ?? null,
      priority: parsed.data.priority ?? "none",
      dueDate: parsed.data.dueDate ? new Date(parsed.data.dueDate) : null,
      position: count,
    })
    .returning();

  await recordActivity(boardId, task.id, me.userId, "task.create", `created “${task.title}”`);

  // Notify assignee if someone other than themselves was assigned.
  if (task.assigneeId && task.assigneeId !== me.userId) {
    const [notif] = await db
      .insert(notifications)
      .values({ userId: task.assigneeId, message: `You were assigned a task: ${task.title}` })
      .returning();
    getIo()?.to(`user:${task.assigneeId}`).emit("notification", {
      id: notif.id,
      message: notif.message,
      read: false,
      createdAt: notif.createdAt.toISOString(),
    });
  }

  return NextResponse.json({ task, boardId }, { status: 201 });
}
