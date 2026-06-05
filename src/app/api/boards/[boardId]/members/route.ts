import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { teamMembers } from "@/db/schema";
import { getUserFromRequest } from "@/lib/auth";
import { canAccessBoard } from "@/lib/guards";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ boardId: string }> }
) {
  const me = getUserFromRequest(req);
  if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { boardId } = await params;
  const board = await canAccessBoard(me.userId, boardId);
  if (!board) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const rows = await db.query.teamMembers.findMany({
    where: eq(teamMembers.teamId, board.teamId),
    with: { user: { columns: { id: true, name: true, email: true } } },
  });
  return NextResponse.json({ members: rows.map((m) => ({ ...m.user, role: m.role })) });
}
