import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { boards, columns } from "@/db/schema";
import { getUserFromRequest } from "@/lib/auth";
import { getMembership } from "@/lib/guards";

const createSchema = z.object({
  teamId: z.string().uuid(),
  title: z.string().min(1).max(160),
});

const DEFAULT_COLUMNS = ["To Do", "In Progress", "Done"];

export async function POST(req: NextRequest) {
  const me = getUserFromRequest(req);
  if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = createSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const membership = await getMembership(me.userId, parsed.data.teamId);
  if (!membership) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const board = await db.transaction(async (tx) => {
    const [b] = await tx
      .insert(boards)
      .values({ teamId: parsed.data.teamId, title: parsed.data.title })
      .returning();
    await tx.insert(columns).values(
      DEFAULT_COLUMNS.map((title, i) => ({ boardId: b.id, title, position: i }))
    );
    return b;
  });
  return NextResponse.json({ board }, { status: 201 });
}
