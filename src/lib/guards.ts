import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { teamMembers, boards, columns, tasks } from "@/db/schema";

/** Returns the user's membership row for a team, or null. */
export async function getMembership(userId: string, teamId: string) {
  return db.query.teamMembers.findFirst({
    where: and(eq(teamMembers.teamId, teamId), eq(teamMembers.userId, userId)),
  });
}

/** Resolve which team a board belongs to and verify membership. */
export async function canAccessBoard(userId: string, boardId: string) {
  const board = await db.query.boards.findFirst({ where: eq(boards.id, boardId) });
  if (!board) return null;
  const membership = await getMembership(userId, board.teamId);
  return membership ? board : null;
}

/** Find the board id behind a column (for socket room + auth). */
export async function boardIdForColumn(columnId: string) {
  const col = await db.query.columns.findFirst({ where: eq(columns.id, columnId) });
  return col?.boardId ?? null;
}

/** Find the board id behind a task. */
export async function boardIdForTask(taskId: string) {
  const task = await db.query.tasks.findFirst({ where: eq(tasks.id, taskId) });
  if (!task) return null;
  return boardIdForColumn(task.columnId);
}
