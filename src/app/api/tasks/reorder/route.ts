import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { tasks, columns } from "@/db/schema";
import { getUserFromRequest } from "@/lib/auth";
import { canAccessBoard, boardIdForTask } from "@/lib/guards";
import { recordActivity } from "@/lib/activity";

// Persists the full ordering after a drag-and-drop operation.
// Client sends the affected columns and their ordered task ids.
const schema = z.object({
  movedTaskId: z.string().uuid(),
  columns: z.array(
    z.object({
      columnId: z.string().uuid(),
      taskIds: z.array(z.string().uuid()),
    })
  ),
});

export async function PATCH(req: NextRequest) {
  const me = getUserFromRequest(req);
  if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const boardId = await boardIdForTask(parsed.data.movedTaskId);
  if (!boardId || !(await canAccessBoard(me.userId, boardId))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await db.transaction(async (tx) => {
    for (const col of parsed.data.columns) {
      for (let i = 0; i < col.taskIds.length; i++) {
        await tx
          .update(tasks)
          .set({ columnId: col.columnId, position: i })
          .where(eq(tasks.id, col.taskIds[i]));
      }
    }
  });

  // Only log cross-column moves (two columns in the payload) to avoid noise.
  if (parsed.data.columns.length > 1) {
    const moved = await db.query.tasks.findFirst({
      where: eq(tasks.id, parsed.data.movedTaskId),
      columns: { title: true, columnId: true },
    });
    const dest = await db.query.columns.findFirst({
      where: eq(columns.id, moved?.columnId ?? ""),
      columns: { title: true },
    });
    if (moved && dest) {
      await recordActivity(boardId, parsed.data.movedTaskId, me.userId, "task.move", `moved “${moved.title}” to ${dest.title}`);
    }
  }

  return NextResponse.json({ ok: true, boardId });
}
