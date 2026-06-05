import type { Server } from "socket.io";

const g = globalThis as unknown as { __io?: Server };

/** Called once from server.ts after the io instance is created. */
export function setIo(io: Server) {
  g.__io = io;
}

/**
 * Returns the Socket.io Server instance, or null if not running inside
 * the custom server (e.g. during `next build`).
 */
export function getIo(): Server | null {
  return g.__io ?? null;
}
