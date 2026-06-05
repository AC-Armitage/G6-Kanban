import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { boards, columns, tasks, labels, taskLabels, checklistItems, teamMembers } from "@/db/schema";
import { getUserFromRequest } from "@/lib/auth";
import { canAccessBoard, getMembership } from "@/lib/guards";
import { getIo } from "@/lib/io";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ boardId: string }> }
) {
  const me = getUserFromRequest(req);
  if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { boardId } = await params;
  const board = await canAccessBoard(me.userId, boardId);
  if (!board) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const cols = await db.query.columns.findMany({
    where: (c, { eq }) => eq(c.boardId, boardId),
  });
  const colIds = cols.map((c) => c.id);
  const rawTasks = colIds.length
    ? await db.select().from(tasks).where(inArray(tasks.columnId, colIds))
    : [];
  const taskIds = rawTasks.map((t) => t.id);

  // Labels attached to each task.
  const tls = taskIds.length
    ? await db.select().from(taskLabels).where(inArray(taskLabels.taskId, taskIds))
    : [];
  const labelsByTask: Record<string, string[]> = {};
  for (const tl of tls) (labelsByTask[tl.taskId] ??= []).push(tl.labelId);

  // Checklist progress per task.
  const items = taskIds.length
    ? await db.select().from(checklistItems).where(inArray(checklistItems.taskId, taskIds))
    : [];
  const checklistByTask: Record<string, { total: number; done: number }> = {};
  for (const it of items) {
    const c = (checklistByTask[it.taskId] ??= { total: 0, done: 0 });
    c.total++;
    if (it.done) c.done++;
  }

  const boardLabels = await db.query.labels.findMany({ where: eq(labels.boardId, boardId) });

  const memberRows = await db.query.teamMembers.findMany({
    where: eq(teamMembers.teamId, board.teamId),
    with: { user: { columns: { id: true, name: true, email: true } } },
  });
  const members = memberRows.map((m) => ({ ...m.user, role: m.role }));

  return NextResponse.json({
    board: { id: board.id, title: board.title, teamId: board.teamId, labels: boardLabels, members },
    columns: cols,
    tasks: rawTasks.map((t) => ({
      ...t,
      labelIds: labelsByTask[t.id] ?? [],
      checklist: checklistByTask[t.id] ?? { total: 0, done: 0 },
    })),
  });
}

const patchSchema = z.object({ title: z.string().min(1).max(160) });

/** Rename a board (owner/admin only). */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ boardId: string }> }
) {
  const me = getUserFromRequest(req);
  if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { boardId } = await params;
  const board = await canAccessBoard(me.userId, boardId);
  if (!board) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const membership = await getMembership(me.userId, board.teamId);
  if (!membership || membership.role === "member") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const [updated] = await db
    .update(boards)
    .set({ title: parsed.data.title })
    .where(eq(boards.id, boardId))
    .returning();

  getIo()?.to(`board:${boardId}`).emit("board-updated", { boardId, title: updated.title });
  return NextResponse.json({ board: updated });
}

/** Delete a board (owner/admin only). */
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ boardId: string }> }
) {
  const me = getUserFromRequest(req);
  if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { boardId } = await params;
  const board = await canAccessBoard(me.userId, boardId);
  if (!board) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const membership = await getMembership(me.userId, board.teamId);
  if (!membership || membership.role === "member") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await db.delete(boards).where(eq(boards.id, boardId));
  getIo()?.to(`board:${boardId}`).emit("board-deleted", { boardId });
  return NextResponse.json({ ok: true });
}
