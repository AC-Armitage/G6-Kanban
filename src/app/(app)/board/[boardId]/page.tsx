"use client";
import { useEffect, useState, useRef, use } from "react";
import { useRouter } from "next/navigation";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  closestCorners,
  DragStartEvent,
  DragEndEvent,
  DragOverEvent,
} from "@dnd-kit/core";
import { arrayMove, SortableContext, horizontalListSortingStrategy } from "@dnd-kit/sortable";
import { api } from "@/lib/api";
import { getSocket, SOCKET_EVENTS } from "@/lib/socket";
import { useAppDispatch, useAppSelector } from "@/store";
import {
  fetchBoard,
  moveTask,
  upsertTask,
  removeTask,
  addColumn,
  setLabels,
  setBoardTitle,
  reorderColumns,
  Task,
  Column as ColumnT,
} from "@/store/slices/boardSlice";
import { addToast } from "@/store/slices/uiSlice";
import { Column } from "@/components/Column";
import { TaskCard } from "@/components/TaskCard";
import { TaskModal } from "@/components/TaskModal";
import { CreateTaskModal, NewTaskInput } from "@/components/CreateTaskModal";
import { InputModal } from "@/components/Modal";
import { ConfirmModal } from "@/components/ConfirmModal";
import { Avatar } from "@/components/Avatar";
import { BoardToolbar, Filters, EMPTY_FILTERS, matchesFilters } from "@/components/BoardToolbar";
import { ActivityDrawer, Activity } from "@/components/ActivityDrawer";
import { MoreHorizontal, Pencil, Trash2, Activity as ActivityIcon, Plus } from "lucide-react";

interface Viewer { id: string; name: string }

export default function BoardPage({ params }: { params: Promise<{ boardId: string }> }) {
  const { boardId } = use(params);
  const dispatch = useAppDispatch();
  const router = useRouter();
  const me = useAppSelector((s) => s.auth.user);
  const { columns, tasksByColumn, title, status, labels, members } = useAppSelector((s) => s.board);

  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const [activeColumn, setActiveColumn] = useState<ColumnT | null>(null);
  const [openTask, setOpenTask] = useState<Task | null>(null);
  const [showColumnModal, setShowColumnModal] = useState(false);
  const [taskModalColumn, setTaskModalColumn] = useState<string | null>(null);

  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [viewers, setViewers] = useState<Viewer[]>([]);
  const [showActivity, setShowActivity] = useState(false);
  const [liveActivity, setLiveActivity] = useState<Activity | null>(null);
  const [renamingBoard, setRenamingBoard] = useState(false);
  const [boardTitleInput, setBoardTitleInput] = useState("");
  const [boardMenu, setBoardMenu] = useState(false);
  const [confirmDeleteBoard, setConfirmDeleteBoard] = useState(false);

  const sourceColumnRef = useRef<string | null>(null);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  // Load board + join socket room + subscribe to remote events.
  useEffect(() => {
    dispatch(fetchBoard(boardId));
    const socket = getSocket();

    const onRemoteMove = () => dispatch(fetchBoard(boardId));
    const onRemoteTask = (p: { task: Task }) => dispatch(upsertTask(p.task));
    const onRemoteDelete = (p: { taskId: string; columnId: string }) =>
      dispatch(removeTask({ taskId: p.taskId, columnId: p.columnId }));
    const onColumnsChanged = () => dispatch(fetchBoard(boardId));
    const onLabelsChanged = () => {
      api<{ labels: any[] }>(`/api/labels?boardId=${boardId}`).then((r) => dispatch(setLabels(r.labels))).catch(() => {});
    };
    const onBoardUpdated = (p: { title: string }) => dispatch(setBoardTitle(p.title));
    const onBoardDeleted = () => { dispatch(addToast("This board was deleted", "info")); router.push("/dashboard"); };
    const onPresence = (p: { boardId: string; viewers: Viewer[] }) => {
      if (p.boardId === boardId) setViewers(p.viewers);
    };
    const onActivity = (p: { boardId: string; activity: Activity }) => {
      if (p.boardId === boardId) setLiveActivity(p.activity);
    };

    socket.on(SOCKET_EVENTS.TASK_MOVED, onRemoteMove);
    socket.on(SOCKET_EVENTS.TASK_CREATED, onRemoteTask);
    socket.on(SOCKET_EVENTS.TASK_UPDATED, onRemoteTask);
    socket.on(SOCKET_EVENTS.TASK_DELETED, onRemoteDelete);
    socket.on(SOCKET_EVENTS.COLUMN_CREATED, onColumnsChanged);
    socket.on(SOCKET_EVENTS.COLUMNS_CHANGED, onColumnsChanged);
    socket.on(SOCKET_EVENTS.LABELS_CHANGED, onLabelsChanged);
    socket.on(SOCKET_EVENTS.BOARD_UPDATED, onBoardUpdated);
    socket.on(SOCKET_EVENTS.BOARD_DELETED, onBoardDeleted);
    socket.on(SOCKET_EVENTS.PRESENCE_UPDATE, onPresence);
    socket.on(SOCKET_EVENTS.ACTIVITY_ADDED, onActivity);

    return () => {
      socket.emit(SOCKET_EVENTS.LEAVE_BOARD, boardId);
      socket.off(SOCKET_EVENTS.TASK_MOVED, onRemoteMove);
      socket.off(SOCKET_EVENTS.TASK_CREATED, onRemoteTask);
      socket.off(SOCKET_EVENTS.TASK_UPDATED, onRemoteTask);
      socket.off(SOCKET_EVENTS.TASK_DELETED, onRemoteDelete);
      socket.off(SOCKET_EVENTS.COLUMN_CREATED, onColumnsChanged);
      socket.off(SOCKET_EVENTS.COLUMNS_CHANGED, onColumnsChanged);
      socket.off(SOCKET_EVENTS.LABELS_CHANGED, onLabelsChanged);
      socket.off(SOCKET_EVENTS.BOARD_UPDATED, onBoardUpdated);
      socket.off(SOCKET_EVENTS.BOARD_DELETED, onBoardDeleted);
      socket.off(SOCKET_EVENTS.PRESENCE_UPDATE, onPresence);
      socket.off(SOCKET_EVENTS.ACTIVITY_ADDED, onActivity);
    };
  }, [boardId, dispatch, router]);

  // (Re)join the board room with our identity for presence once known.
  useEffect(() => {
    if (!me) return;
    getSocket().emit(SOCKET_EVENTS.JOIN_BOARD, { boardId, user: { id: me.id, name: me.name } });
  }, [me, boardId]);

  function findColumnOfTask(taskId: string): string | undefined {
    return Object.keys(tasksByColumn).find((col) =>
      tasksByColumn[col].some((t) => t.id === taskId)
    );
  }

  function onDragStart(e: DragStartEvent) {
    const type = e.active.data.current?.type;
    if (type === "column") {
      setActiveColumn(e.active.data.current?.column as ColumnT);
      return;
    }
    const task = e.active.data.current?.task as Task | undefined;
    if (task) {
      setActiveTask(task);
      sourceColumnRef.current = findColumnOfTask(task.id) ?? null;
    }
  }

  function onDragOver(e: DragOverEvent) {
    if (activeColumn) return; // column reordering handled on drop
    const { active, over } = e;
    if (!over) return;
    const activeId = active.id as string;
    const overId = over.id as string;

    const fromColumn = findColumnOfTask(activeId);
    let toColumn = findColumnOfTask(overId);
    if (!toColumn && columns.some((c) => c.id === overId)) toColumn = overId;
    if (!fromColumn || !toColumn || fromColumn === toColumn) return;

    const overTasks = tasksByColumn[toColumn] ?? [];
    const overIndex = overTasks.findIndex((t) => t.id === overId);
    const toIndex = overIndex === -1 ? overTasks.length : overIndex;
    dispatch(moveTask({ taskId: activeId, fromColumn, toColumn, toIndex }));
  }

  async function onDragEnd(e: DragEndEvent) {
    const { active, over } = e;

    // ---- Column reordering ----
    if (activeColumn) {
      setActiveColumn(null);
      if (!over || active.id === over.id) return;
      const oldIndex = columns.findIndex((c) => c.id === active.id);
      const newIndex = columns.findIndex((c) => c.id === over.id);
      if (oldIndex === -1 || newIndex === -1) return;
      const order = arrayMove(columns, oldIndex, newIndex).map((c) => c.id);
      dispatch(reorderColumns(order));
      try {
        await api("/api/columns/reorder", { method: "PATCH", body: JSON.stringify({ boardId, columnIds: order }) });
      } catch (e) { dispatch(addToast("Failed to reorder columns", "error")); dispatch(fetchBoard(boardId)); }
      return;
    }

    // ---- Task move ----
    setActiveTask(null);
    const sourceColumn = sourceColumnRef.current;
    sourceColumnRef.current = null;
    if (!over) return;
    const activeId = active.id as string;
    const overId = over.id as string;

    const currentColumn = findColumnOfTask(activeId);
    if (!currentColumn) return;

    const list = tasksByColumn[currentColumn] ?? [];
    const oldIndex = list.findIndex((t) => t.id === activeId);
    let newIndex = list.findIndex((t) => t.id === overId);
    if (newIndex === -1) newIndex = list.length - 1;

    let finalList = list;
    if (oldIndex !== -1 && newIndex !== -1 && oldIndex !== newIndex) {
      finalList = arrayMove(list, oldIndex, newIndex);
      dispatch(moveTask({ taskId: activeId, fromColumn: currentColumn, toColumn: currentColumn, toIndex: newIndex }));
    }

    const movedAcross = !!sourceColumn && sourceColumn !== currentColumn;
    if (!movedAcross && oldIndex === newIndex) return;

    await persist(
      activeId,
      movedAcross ? sourceColumn! : currentColumn,
      currentColumn,
      finalList.map((t) => t.id),
      movedAcross ? (tasksByColumn[sourceColumn!] ?? []).map((t) => t.id) : undefined
    );
  }

  async function persist(movedTaskId: string, fromColumn: string, toColumn: string, toIds: string[], fromIds?: string[]) {
    const payloadColumns = [{ columnId: toColumn, taskIds: toIds }];
    if (fromIds && fromColumn !== toColumn) payloadColumns.push({ columnId: fromColumn, taskIds: fromIds });
    try {
      await api("/api/tasks/reorder", { method: "PATCH", body: JSON.stringify({ movedTaskId, columns: payloadColumns }) });
      getSocket().emit(SOCKET_EVENTS.TASK_MOVED, { boardId });
    } catch (e) {
      dispatch(addToast("Failed to save move", "error"));
      dispatch(fetchBoard(boardId));
    }
  }

  async function handleAddTask(columnId: string, input: NewTaskInput) {
    const { task } = await api<{ task: Task }>("/api/tasks", {
      method: "POST",
      body: JSON.stringify({ columnId, ...input }),
    });
    dispatch(upsertTask(task));
    getSocket().emit(SOCKET_EVENTS.TASK_CREATED, { boardId, task });
  }

  async function handleAddColumn(colTitle: string) {
    const { column } = await api<{ column: ColumnT }>("/api/columns", {
      method: "POST",
      body: JSON.stringify({ boardId, title: colTitle }),
    });
    dispatch(addColumn(column));
    getSocket().emit(SOCKET_EVENTS.COLUMN_CREATED, { boardId });
  }

  async function renameColumn(columnId: string, newTitle: string) {
    try {
      await api(`/api/columns/${columnId}`, { method: "PATCH", body: JSON.stringify({ title: newTitle }) });
      dispatch(fetchBoard(boardId));
    } catch (e) { dispatch(addToast("Failed to rename column", "error")); }
  }
  async function setColumnWip(columnId: string, limit: number | null) {
    try {
      await api(`/api/columns/${columnId}`, { method: "PATCH", body: JSON.stringify({ wipLimit: limit }) });
      dispatch(fetchBoard(boardId));
    } catch (e) { dispatch(addToast("Failed to set WIP limit", "error")); }
  }
  async function deleteColumn(columnId: string) {
    try {
      await api(`/api/columns/${columnId}`, { method: "DELETE" });
      dispatch(fetchBoard(boardId));
    } catch (e) { dispatch(addToast("Failed to delete column", "error")); }
  }

  async function renameBoard() {
    const v = boardTitleInput.trim();
    setRenamingBoard(false);
    if (!v || v === title) return;
    dispatch(setBoardTitle(v));
    try {
      await api(`/api/boards/${boardId}`, { method: "PATCH", body: JSON.stringify({ title: v }) });
    } catch (e) { dispatch(addToast("Failed to rename board", "error")); }
  }

  async function deleteBoard() {
    await api(`/api/boards/${boardId}`, { method: "DELETE" });
    router.push("/dashboard");
  }

  if (status === "loading" || status === "idle") {
    return (
      <div style={{ padding: "24px 28px" }}>
        <div className="skeleton" style={{ height: 30, width: 220, marginBottom: 24 }} />
        <div style={{ display: "flex", gap: 16 }}>
          {[0, 1, 2].map((i) => <div key={i} className="skeleton" style={{ height: 360, width: 290, flexShrink: 0 }} />)}
        </div>
      </div>
    );
  }
  if (status === "error") return <p style={{ padding: 32, color: "var(--danger)" }}>Failed to load board.</p>;

  return (
    <div style={{ padding: "20px 28px" }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, gap: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
          {renamingBoard ? (
            <input
              className="input" autoFocus value={boardTitleInput}
              onChange={(e) => setBoardTitleInput(e.target.value)}
              onBlur={renameBoard}
              onKeyDown={(e) => { if (e.key === "Enter") renameBoard(); if (e.key === "Escape") setRenamingBoard(false); }}
              style={{ fontSize: 22, fontWeight: 700, width: 320 }}
            />
          ) : (
            <h1 onDoubleClick={() => { setBoardTitleInput(title); setRenamingBoard(true); }}
              style={{ fontSize: 24, cursor: "default" }} title="Double-click to rename">{title}</h1>
          )}
          <div style={{ position: "relative" }}>
            <button className="btn icon" onClick={() => setBoardMenu((o) => !o)} aria-label="Board menu"><MoreHorizontal size={18} /></button>
            {boardMenu && (
              <>
                <div onClick={() => setBoardMenu(false)} style={{ position: "fixed", inset: 0, zIndex: 10 }} />
                <div className="menu" style={{ position: "absolute", left: 0, top: "calc(100% + 6px)", zIndex: 20 }}>
                  <button className="menu-item" onClick={() => { setBoardMenu(false); setBoardTitleInput(title); setRenamingBoard(true); }}><Pencil size={16} /> Rename board</button>
                  <button className="menu-item danger" onClick={() => { setBoardMenu(false); setConfirmDeleteBoard(true); }}><Trash2 size={16} /> Delete board</button>
                </div>
              </>
            )}
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          {viewers.length > 0 && (
            <div style={{ display: "flex", alignItems: "center" }}>
              {viewers.slice(0, 5).map((v, i) => (
                <span key={v.id} style={{ marginLeft: i === 0 ? 0 : -8 }}>
                  <Avatar name={v.name} seed={v.id} size={28} title={`${v.name} is viewing`} />
                </span>
              ))}
              {viewers.length > 5 && <span style={{ marginLeft: 6, fontSize: 12, color: "var(--muted)" }}>+{viewers.length - 5}</span>}
            </div>
          )}
          <button className="btn ghost sm" onClick={() => setShowActivity(true)} style={{ gap: 6 }}><ActivityIcon size={15} /> Activity</button>
          <button className="btn ghost sm" onClick={() => setShowColumnModal(true)} style={{ gap: 6 }}><Plus size={15} /> Column</button>
        </div>
      </header>

      <BoardToolbar filters={filters} setFilters={setFilters} labels={labels} members={members} />

      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={onDragStart}
        onDragOver={onDragOver}
        onDragEnd={onDragEnd}
      >
        <SortableContext items={columns.map((c) => c.id)} strategy={horizontalListSortingStrategy}>
          <div style={{ display: "flex", gap: 16, overflowX: "auto", paddingBottom: 12, alignItems: "flex-start" }}>
            {columns.map((col) => (
              <Column
                key={col.id}
                column={col}
                tasks={(tasksByColumn[col.id] ?? []).filter((t) => matchesFilters(t, filters))}
                labels={labels}
                members={members}
                onAddTaskClick={setTaskModalColumn}
                onOpenTask={setOpenTask}
                onRename={renameColumn}
                onSetWip={setColumnWip}
                onDelete={deleteColumn}
              />
            ))}
          </div>
        </SortableContext>

        <DragOverlay>
          {activeTask ? <TaskCard task={activeTask} labels={labels} members={members} onClick={() => {}} overlay /> : null}
        </DragOverlay>
      </DndContext>

      {openTask && (
        <TaskModal
          task={openTask}
          boardId={boardId}
          onClose={() => setOpenTask(null)}
          onUpdated={(t) => { dispatch(upsertTask(t)); getSocket().emit(SOCKET_EVENTS.TASK_UPDATED, { boardId, task: t }); }}
          onDeleted={(taskId, columnId) => { dispatch(removeTask({ taskId, columnId })); getSocket().emit(SOCKET_EVENTS.TASK_DELETED, { boardId, taskId, columnId }); }}
          onCommentAdded={() => getSocket().emit(SOCKET_EVENTS.COMMENT_ADDED, { boardId })}
        />
      )}

      {showColumnModal && (
        <InputModal title="Add a column" placeholder="Column title" submitLabel="Add"
          onSubmit={handleAddColumn} onClose={() => setShowColumnModal(false)} />
      )}
      {taskModalColumn && (
        <CreateTaskModal
          members={members}
          onSubmit={(input) => handleAddTask(taskModalColumn, input)}
          onClose={() => setTaskModalColumn(null)}
        />
      )}
      {confirmDeleteBoard && (
        <ConfirmModal title="Delete board" message={`Delete “${title}” and everything in it? This cannot be undone.`}
          confirmLabel="Delete" danger onConfirm={deleteBoard} onClose={() => setConfirmDeleteBoard(false)} />
      )}
      {showActivity && (
        <ActivityDrawer boardId={boardId} liveItem={liveActivity} onClose={() => setShowActivity(false)} />
      )}
    </div>
  );
}
