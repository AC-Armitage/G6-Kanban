import { createSlice, createAsyncThunk, PayloadAction } from "@reduxjs/toolkit";
import { api } from "@/lib/api";

export interface User {
  id: string;
  email: string;
  name: string;
  theme?: "light" | "dark";
}

interface AuthState {
  user: User | null;
  status: "idle" | "loading" | "authenticated" | "error";
  error: string | null;
}

const initialState: AuthState = { user: null, status: "idle", error: null };

export const register = createAsyncThunk(
  "auth/register",
  async (body: { name: string; email: string; password: string }) =>
    api<{ user: User }>("/api/auth/register", { method: "POST", body: JSON.stringify(body) })
);

export const login = createAsyncThunk(
  "auth/login",
  async (body: { email: string; password: string }) =>
    api<{ user: User }>("/api/auth/login", { method: "POST", body: JSON.stringify(body) })
);

export const fetchMe = createAsyncThunk("auth/me", async () =>
  api<{ user: User }>("/api/auth/me")
);

export const logout = createAsyncThunk("auth/logout", async () => {
  await api("/api/auth/logout", { method: "POST" });
});

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setUser(state, action: PayloadAction<User | null>) {
      state.user = action.payload;
      state.status = action.payload ? "authenticated" : "idle";
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(logout.fulfilled, (state) => {
        state.user = null;
        state.status = "idle";
      });
    for (const thunk of [register, login, fetchMe]) {
      builder
        .addCase(thunk.pending, (state) => {
          state.status = "loading";
          state.error = null;
        })
        .addCase(thunk.fulfilled, (state, action: PayloadAction<{ user: User }>) => {
          state.user = action.payload.user;
          state.status = "authenticated";
        })
        .addCase(thunk.rejected, (state, action) => {
          state.status = "error";
          state.error = action.error.message || "Something went wrong";
        });
    }
  },
});

export const { setUser } = authSlice.actions;
export default authSlice.reducer;
