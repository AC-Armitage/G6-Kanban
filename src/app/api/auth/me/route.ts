import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const payload = await getCurrentUser();
  if (!payload) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const user = await db.query.users.findFirst({
    where: eq(users.id, payload.userId),
    columns: { id: true, email: true, name: true, theme: true },
  });
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json({ user });
}

const patchSchema = z.object({ theme: z.enum(["light", "dark"]) });

export async function PATCH(req: NextRequest) {
  const payload = await getCurrentUser();
  if (!payload) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const [user] = await db
    .update(users)
    .set({ theme: parsed.data.theme })
    .where(eq(users.id, payload.userId))
    .returning({ id: users.id, email: users.email, name: users.name, theme: users.theme });

  return NextResponse.json({ user });
}
