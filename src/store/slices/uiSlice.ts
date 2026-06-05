import { createSlice, PayloadAction, nanoid } from "@reduxjs/toolkit";

export type Theme = "light" | "dark";
export type ToastKind = "success" | "error" | "info";
export interface Toast {
  id: string;
  message: string;
  kind: ToastKind;
}

interface UiState {
  theme: Theme;
  toasts: Toast[];
}

const initialState: UiState = { theme: "dark", toasts: [] };

const uiSlice = createSlice({
  name: "ui",
  initialState,
  reducers: {
    setTheme(state, action: PayloadAction<Theme>) {
      state.theme = action.payload;
      if (typeof document !== "undefined") {
        document.documentElement.dataset.theme = action.payload;
        try { localStorage.setItem("theme", action.payload); } catch {}
      }
    },
    addToast: {
      reducer(state, action: PayloadAction<Toast>) {
        state.toasts.push(action.payload);
      },
      prepare(message: string, kind: ToastKind = "info") {
        return { payload: { id: nanoid(), message, kind } };
      },
    },
    dismissToast(state, action: PayloadAction<string>) {
      state.toasts = state.toasts.filter((t) => t.id !== action.payload);
    },
  },
});

export const { setTheme, addToast, dismissToast } = uiSlice.actions;
export default uiSlice.reducer;
