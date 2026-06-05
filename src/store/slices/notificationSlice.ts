import { createSlice, createAsyncThunk, PayloadAction } from "@reduxjs/toolkit";
import { api } from "@/lib/api";

export interface Notification {
  id: string;
  message: string;
  read: boolean;
  createdAt: string;
}

interface NotificationState {
  items: Notification[];
}

const initialState: NotificationState = { items: [] };

export const fetchNotifications = createAsyncThunk("notifications/fetch", async () =>
  api<{ notifications: Notification[] }>("/api/notifications")
);

const notificationSlice = createSlice({
  name: "notifications",
  initialState,
  reducers: {
    pushNotification(state, action: PayloadAction<Notification>) {
      state.items.unshift(action.payload);
    },
    markAllRead(state) {
      state.items.forEach((n) => (n.read = true));
    },
  },
  extraReducers: (builder) => {
    builder.addCase(
      fetchNotifications.fulfilled,
      (state, action: PayloadAction<{ notifications: Notification[] }>) => {
        state.items = action.payload.notifications;
      }
    );
  },
});

export const { pushNotification, markAllRead } = notificationSlice.actions;
export default notificationSlice.reducer;
