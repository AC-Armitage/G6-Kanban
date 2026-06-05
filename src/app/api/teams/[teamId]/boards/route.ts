import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { boards } from "@/db/schema";
import { getUserFromRequest } from "@/lib/auth";
import { getMembership } from "@/lib/guards";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ teamId: string }> }
) {
  const me = getUserFromRequest(req);
  if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { teamId } = await params;
  if (!(await getMembership(me.userId, teamId)))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const rows = await db.query.boards.findMany({ where: eq(boards.teamId, teamId) });
  return NextResponse.json({ boards: rows });
}
