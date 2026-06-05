"use client";
import { io, Socket } from "socket.io-client";

let socket: Socket | null = null;

export function getSocket(): Socket {
  if (!socket) {
    socket = io(process.env.NEXT_PUBLIC_SOCKET_URL || "", {
      autoConnect: true,
      transports: ["websocket"],
    });
  }
  return socket;
}

// Event name constants shared with the server.
export const SOCKET_EVENTS = {
  JOIN_BOARD: "join-board",
  LEAVE_BOARD: "leave-board",
  JOIN_USER: "join-user",
  TASK_MOVED: "task-moved",
  TASK_CREATED: "task-created",
  TASK_UPDATED: "task-updated",
  TASK_DELETED: "task-deleted",
  COLUMN_CREATED: "column-created",
  COMMENT_ADDED: "comment-added",
  NOTIFICATION: "notification",
  TEAM_ADDED: "team-added",
  COLUMNS_CHANGED: "columns-changed",
  LABELS_CHANGED: "labels-changed",
  BOARD_UPDATED: "board-updated",
  BOARD_DELETED: "board-deleted",
  ACTIVITY_ADDED: "activity-added",
  PRESENCE_UPDATE: "presence-update",
} as const;
