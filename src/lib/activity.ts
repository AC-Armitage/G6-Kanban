import { db } from "@/db";
import { activities } from "@/db/schema";
import { getIo } from "@/lib/io";

/**
 * Records a board activity row and broadcasts it live to the board room.
 * `type` is a short machine tag (e.g. "task.move"); `message` is human text.
 */
export async function recordActivity(
  boardId: string,
  taskId: string | null,
  userId: string,
  type: string,
  message: string
) {
  const [row] = await db
    .insert(activities)
    .values({ boardId, taskId, userId, type, message })
    .returning();

  getIo()?.to(`board:${boardId}`).emit("activity-added", {
    boardId,
    activity: {
      id: row.id,
      taskId: row.taskId,
      userId: row.userId,
      type: row.type,
      message: row.message,
      createdAt: row.createdAt.toISOString(),
    },
  });

  return row;
}
