import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { invitations, teamMembers } from "@/db/schema";
import { getUserFromRequest } from "@/lib/auth";

const schema = z.object({ token: z.string().uuid() });

export async function POST(req: NextRequest) {
  const me = getUserFromRequest(req);
  if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const invite = await db.query.invitations.findFirst({
    where: eq(invitations.token, parsed.data.token),
  });
  if (!invite || invite.accepted) {
    return NextResponse.json({ error: "Invalid or used invitation" }, { status: 400 });
  }

  await db.transaction(async (tx) => {
    await tx
      .insert(teamMembers)
      .values({ teamId: invite.teamId, userId: me.userId, role: "member" })
      .onConflictDoNothing();
    await tx.update(invitations).set({ accepted: true }).where(eq(invitations.id, invite.id));
  });

  return NextResponse.json({ ok: true, teamId: invite.teamId });
}
