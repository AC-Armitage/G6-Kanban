import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eq, asc } from "drizzle-orm";
import { db } from "@/db";
import { comments } from "@/db/schema";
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

  const rows = await db.query.comments.findMany({
    where: eq(comments.taskId, taskId),
    orderBy: asc(comments.createdAt),
    with: { author: { columns: { id: true, name: true } } },
  });
  return NextResponse.json({ comments: rows });
}

const schema = z.object({ body: z.string().min(1).max(2000) });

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

  const [comment] = await db
    .insert(comments)
    .values({ taskId, authorId: me.userId, body: parsed.data.body })
    .returning();

  return NextResponse.json({ comment, boardId }, { status: 201 });
}
