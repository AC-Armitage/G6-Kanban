import { NextRequest, NextResponse } from "next/server";
import { and, eq, desc } from "drizzle-orm";
import { db } from "@/db";
import { activities } from "@/db/schema";
import { getUserFromRequest } from "@/lib/auth";
import { canAccessBoard } from "@/lib/guards";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ boardId: string }> }
) {
  const me = getUserFromRequest(req);
  if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { boardId } = await params;
  if (!(await canAccessBoard(me.userId, boardId)))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const taskId = req.nextUrl.searchParams.get("taskId");
  const where = taskId
    ? and(eq(activities.boardId, boardId), eq(activities.taskId, taskId))
    : eq(activities.boardId, boardId);

  const rows = await db.query.activities.findMany({
    where,
    orderBy: desc(activities.createdAt),
    limit: 50,
    with: { user: { columns: { id: true, name: true } } },
  });
  return NextResponse.json({ activities: rows });
}
