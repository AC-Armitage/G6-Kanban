import { createServer } from "http";
import next from "next";
import { Server, Socket } from "socket.io";
import { setIo } from "./src/lib/io";

const dev = process.env.NODE_ENV !== "production";
const hostname = "localhost";
const port = parseInt(process.env.PORT || "3000", 10);

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

const EVENTS = {
  JOIN_BOARD: "join-board",
  LEAVE_BOARD: "leave-board",
  JOIN_USER: "join-user",
  TASK_MOVED: "task-moved",
  TASK_CREATED: "task-created",
  TASK_UPDATED: "task-updated",
  TASK_DELETED: "task-deleted",
  COLUMN_CREATED: "column-created",
  COLUMNS_CHANGED: "columns-changed",
  COMMENT_ADDED: "comment-added",
  NOTIFICATION: "notification",
  PRESENCE_UPDATE: "presence-update",
} as const;

const room = (boardId: string) => `board:${boardId}`;

interface Viewer { id: string; name: string }

// boardId -> (socketId -> viewer). Tracks who is currently looking at each board.
const presence = new Map<string, Map<string, Viewer>>();

function viewersOf(boardId: string): Viewer[] {
  const map = presence.get(boardId);
  if (!map) return [];
  // De-dupe by user id (a user may have multiple tabs open).
  const byUser = new Map<string, Viewer>();
  for (const v of map.values()) byUser.set(v.id, v);
  return [...byUser.values()];
}

app.prepare().then(() => {
  const httpServer = createServer((req, res) => handle(req, res));

  const io = new Server(httpServer, {
    cors: { origin: process.env.NEXT_PUBLIC_SOCKET_URL || "*" },
  });

  // Expose the io instance so Next.js API routes can emit events.
  setIo(io);

  io.on("connection", (socket: Socket) => {
    const joinedBoards = new Set<string>();

    function emitPresence(boardId: string) {
      io.to(room(boardId)).emit(EVENTS.PRESENCE_UPDATE, { boardId, viewers: viewersOf(boardId) });
    }

    function leaveBoard(boardId: string) {
      socket.leave(room(boardId));
      joinedBoards.delete(boardId);
      presence.get(boardId)?.delete(socket.id);
      if (presence.get(boardId)?.size === 0) presence.delete(boardId);
      emitPresence(boardId);
    }

    socket.on(EVENTS.JOIN_BOARD, (payload: { boardId: string; user?: Viewer } | string) => {
      // Accept both the new {boardId,user} shape and a bare boardId string.
      const boardId = typeof payload === "string" ? payload : payload?.boardId;
      const user = typeof payload === "string" ? undefined : payload?.user;
      if (!boardId) return;
      socket.join(room(boardId));
      joinedBoards.add(boardId);
      if (user) {
        if (!presence.has(boardId)) presence.set(boardId, new Map());
        presence.get(boardId)!.set(socket.id, user);
      }
      emitPresence(boardId);
    });

    socket.on(EVENTS.LEAVE_BOARD, (boardId: string) => {
      if (boardId) leaveBoard(boardId);
    });

    // Each authenticated user joins a personal room for targeted notifications.
    socket.on(EVENTS.JOIN_USER, (userId: string) => {
      socket.join(`user:${userId}`);
    });

    socket.on("disconnect", () => {
      for (const boardId of joinedBoards) {
        presence.get(boardId)?.delete(socket.id);
        if (presence.get(boardId)?.size === 0) presence.delete(boardId);
        emitPresence(boardId);
      }
    });

    // Re-broadcast board mutations to every other client in the same board room.
    // The emitting client has already applied an optimistic update.
    const relay = (event: string) => {
      socket.on(event, (payload: { boardId: string } & Record<string, unknown>) => {
        if (payload?.boardId) {
          socket.to(room(payload.boardId)).emit(event, payload);
        }
      });
    };

    relay(EVENTS.TASK_MOVED);
    relay(EVENTS.TASK_CREATED);
    relay(EVENTS.TASK_UPDATED);
    relay(EVENTS.TASK_DELETED);
    relay(EVENTS.COLUMN_CREATED);
    relay(EVENTS.COLUMNS_CHANGED);
    relay(EVENTS.COMMENT_ADDED);
  });

  httpServer.listen(port, () => {
    console.log(`> Ready on http://${hostname}:${port}`);
  });
});
