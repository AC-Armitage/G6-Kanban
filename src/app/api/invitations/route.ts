import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { invitations, users, teams, teamMembers, notifications } from "@/db/schema";
import { getUserFromRequest } from "@/lib/auth";
import { getMembership } from "@/lib/guards";
import { getIo } from "@/lib/io";

const schema = z.object({
  teamId: z.string().uuid(),
  email: z.string().email(),
});

export async function POST(req: NextRequest) {
  const me = getUserFromRequest(req);
  if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const membership = await getMembership(me.userId, parsed.data.teamId);
  if (!membership || membership.role === "member") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const [invite] = await db
    .insert(invitations)
    .values({ teamId: parsed.data.teamId, email: parsed.data.email })
    .returning();

  // Notify the invited user if they already have an account.
  const [invitedUser, inviter, team] = await Promise.all([
    db.query.users.findFirst({ where: eq(users.email, parsed.data.email) }),
    db.query.users.findFirst({ where: eq(users.id, me.userId), columns: { name: true } }),
    db.query.teams.findFirst({ where: eq(teams.id, parsed.data.teamId), columns: { name: true } }),
  ]);

  if (invitedUser) {
    // The invitee already has an account: add them to the team right away and
    // mark the invitation as accepted so it can't be reused.
    await db.transaction(async (tx) => {
      await tx
        .insert(teamMembers)
        .values({ teamId: parsed.data.teamId, userId: invitedUser.id, role: "member" })
        .onConflictDoNothing();
      await tx.update(invitations).set({ accepted: true }).where(eq(invitations.id, invite.id));
    });

    const message = `${inviter?.name ?? "Someone"} added you to "${team?.name ?? "a team"}"`;
    const [notif] = await db
      .insert(notifications)
      .values({ userId: invitedUser.id, message })
      .returning();
    const io = getIo();
    io?.to(`user:${invitedUser.id}`).emit("notification", {
      id: notif.id,
      message: notif.message,
      read: false,
      createdAt: notif.createdAt.toISOString(),
    });
    // Push the new team so the invitee's dashboard updates without a refresh.
    io?.to(`user:${invitedUser.id}`).emit("team-added", {
      id: parsed.data.teamId,
      name: team?.name ?? "",
      role: "member",
    });
  }

  return NextResponse.json({ invitation: invite }, { status: 201 });
}
