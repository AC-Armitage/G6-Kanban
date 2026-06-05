import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { columns } from "@/db/schema";
import { getUserFromRequest } from "@/lib/auth";
import { canAccessBoard } from "@/lib/guards";
import { getIo } from "@/lib/io";

const schema = z.object({
  boardId: z.string().uuid(),
  columnIds: z.array(z.string().uuid()),
});

export async function PATCH(req: NextRequest) {
  const me = getUserFromRequest(req);
  if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  if (!(await canAccessBoard(me.userId, parsed.data.boardId)))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  await db.transaction(async (tx) => {
    for (let i = 0; i < parsed.data.columnIds.length; i++) {
      await tx
        .update(columns)
        .set({ position: i })
        .where(eq(columns.id, parsed.data.columnIds[i]));
    }
  });

  getIo()?.to(`board:${parsed.data.boardId}`).emit("columns-changed", { boardId: parsed.data.boardId });
  return NextResponse.json({ ok: true });
}
