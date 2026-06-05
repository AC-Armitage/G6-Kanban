import { createSlice, createAsyncThunk, PayloadAction } from "@reduxjs/toolkit";
import { api } from "@/lib/api";

export type Priority = "none" | "low" | "medium" | "high" | "urgent";

export interface Task {
  id: string;
  columnId: string;
  title: string;
  description: string | null;
  position: number;
  priority: Priority;
  dueDate: string | null;
  assigneeId: string | null;
  labelIds: string[];
  checklist: { total: number; done: number };
}

export interface Column {
  id: string;
  boardId: string;
  title: string;
  position: number;
  wipLimit: number | null;
}

export interface Label {
  id: string;
  boardId: string;
  name: string;
  color: string;
}

export interface Member {
  id: string;
  name: string;
  email: string;
  role: string;
}

interface BoardState {
  boardId: string | null;
  title: string;
  columns: Column[];
  tasksByColumn: Record<string, Task[]>;
  labels: Label[];
  members: Member[];
  status: "idle" | "loading" | "ready" | "error";
  error: string | null;
}

const initialState: BoardState = {
  boardId: null,
  title: "",
  columns: [],
  tasksByColumn: {},
  labels: [],
  members: [],
  status: "idle",
  error: null,
};

interface BoardPayload {
  board: { id: string; title: string; teamId: string; labels: Label[]; members: Member[] };
  columns: Column[];
  tasks: Task[];
}

export const fetchBoard = createAsyncThunk(
  "board/fetch",
  async (boardId: string) => api<BoardPayload>(`/api/boards/${boardId}`)
);

function groupTasks(tasks: Task[]): Record<string, Task[]> {
  const grouped: Record<string, Task[]> = {};
  for (const task of tasks) {
    (grouped[task.columnId] ??= []).push(task);
  }
  for (const colId in grouped) {
    grouped[colId].sort((a, b) => a.position - b.position);
  }
  return grouped;
}

const boardSlice = createSlice({
  name: "board",
  initialState,
  reducers: {
    // Local optimistic move; persistence + socket happen in the component.
    moveTask(
      state,
      action: PayloadAction<{
        taskId: string;
        fromColumn: string;
        toColumn: string;
        toIndex: number;
      }>
    ) {
      const { taskId, fromColumn, toColumn, toIndex } = action.payload;
      const source = state.tasksByColumn[fromColumn] ?? [];
      const idx = source.findIndex((t) => t.id === taskId);
      if (idx === -1) return;
      const [task] = source.splice(idx, 1);
      task.columnId = toColumn;
      const dest = (state.tasksByColumn[toColumn] ??= []);
      dest.splice(toIndex, 0, task);
      source.forEach((t, i) => (t.position = i));
      dest.forEach((t, i) => (t.position = i));
    },
    upsertTask(state, action: PayloadAction<Task>) {
      const task = action.payload;
      // Remove any stale copy that may live in a different column.
      for (const colId in state.tasksByColumn) {
        if (colId !== task.columnId) {
          state.tasksByColumn[colId] = state.tasksByColumn[colId].filter((t) => t.id !== task.id);
        }
      }
      const list = (state.tasksByColumn[task.columnId] ??= []);
      const existing = list.findIndex((t) => t.id === task.id);
      if (existing === -1) list.push(task);
      else list[existing] = { ...list[existing], ...task };
      list.sort((a, b) => a.position - b.position);
    },
    removeTask(state, action: PayloadAction<{ taskId: string; columnId: string }>) {
      const { taskId, columnId } = action.payload;
      const list = state.tasksByColumn[columnId];
      if (list) state.tasksByColumn[columnId] = list.filter((t) => t.id !== taskId);
    },
    addColumn(state, action: PayloadAction<Column>) {
      if (!state.columns.find((c) => c.id === action.payload.id)) {
        state.columns.push(action.payload);
        state.columns.sort((a, b) => a.position - b.position);
        state.tasksByColumn[action.payload.id] ??= [];
      }
    },
    setLabels(state, action: PayloadAction<Label[]>) {
      state.labels = action.payload;
    },
    setBoardTitle(state, action: PayloadAction<string>) {
      state.title = action.payload;
    },
    reorderColumns(state, action: PayloadAction<string[]>) {
      const order = action.payload;
      state.columns = [...state.columns].sort(
        (a, b) => order.indexOf(a.id) - order.indexOf(b.id)
      );
      state.columns.forEach((c, i) => (c.position = i));
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchBoard.pending, (state) => {
        state.status = "loading";
      })
      .addCase(fetchBoard.fulfilled, (state, action: PayloadAction<BoardPayload>) => {
        state.status = "ready";
        state.boardId = action.payload.board.id;
        state.title = action.payload.board.title;
        state.labels = action.payload.board.labels ?? [];
        state.members = action.payload.board.members ?? [];
        state.columns = [...action.payload.columns].sort((a, b) => a.position - b.position);
        state.tasksByColumn = groupTasks(action.payload.tasks);
        for (const col of state.columns) state.tasksByColumn[col.id] ??= [];
      })
      .addCase(fetchBoard.rejected, (state, action) => {
        state.status = "error";
        state.error = action.error.message || "Failed to load board";
      });
  },
});

export const {
  moveTask,
  upsertTask,
  removeTask,
  addColumn,
  setLabels,
  setBoardTitle,
  reorderColumns,
} = boardSlice.actions;
export default boardSlice.reducer;
