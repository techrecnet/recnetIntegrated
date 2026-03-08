import { configureStore, createSlice, PayloadAction } from "@reduxjs/toolkit";
import questionsReducer from "../features/questions/slice";
import testsReducer from "../features/tests/slice";
import examReducer from "../features/exam/slice";

export type UserRole = "admin" | "student" | "mentor";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
}

export interface AuthState {
  user: AuthUser | null;
  role: UserRole | null;
  token: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
}

// Shared localStorage keys with lms-frontend for session synchronization
const TOKEN_KEY = "accessToken";
const REFRESH_TOKEN_KEY = "refreshToken";
const OLD_AUTH_KEY = "auth"; // Legacy key to clean up

const loadAuthState = (): AuthState => {
  try {
    // Clean up old auth key if it exists
    if (localStorage.getItem(OLD_AUTH_KEY)) {
      localStorage.removeItem(OLD_AUTH_KEY);
    }

    const token = localStorage.getItem(TOKEN_KEY);
    const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);
    
    if (!token) {
      return { user: null, role: null, token: null, refreshToken: null, isAuthenticated: false };
    }

    // Cookie-backed LMS session marker (no JWT in localStorage by design)
    if (token === "cookie-session") {
      return {
        user: null,
        role: null,
        token,
        refreshToken,
        isAuthenticated: true
      };
    }

    // Decode JWT to get user info (basic decode without verification)
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      const rawRole = typeof payload.role === 'string' ? payload.role.toLowerCase() : '';
      const normalizedRole: UserRole | null =
        rawRole === 'admin'
          ? 'admin'
          : rawRole === 'mentor'
            ? 'mentor'
            : rawRole === 'student' || rawRole === 'user'
              ? 'student'
              : null;

      return {
        user: payload.id ? { id: payload.id, name: payload.name || '', email: payload.email || '' } : null,
        role: normalizedRole,
        token,
        refreshToken,
        isAuthenticated: true
      };
    } catch {
      // If token is invalid, clear it
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(REFRESH_TOKEN_KEY);
      return { user: null, role: null, token: null, refreshToken: null, isAuthenticated: false };
    }
  } catch {
    return { user: null, role: null, token: null, refreshToken: null, isAuthenticated: false };
  }
};

const persistAuthState = (state: AuthState) => {
  try {
    if (state.token) {
      localStorage.setItem(TOKEN_KEY, state.token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
    
    if (state.refreshToken) {
      localStorage.setItem(REFRESH_TOKEN_KEY, state.refreshToken);
    } else {
      localStorage.removeItem(REFRESH_TOKEN_KEY);
    }
  } catch {
    // ignore persistence errors
  }
};

const initialAuthState: AuthState = loadAuthState();

const authSlice = createSlice({
  name: "auth",
  initialState: initialAuthState,
  reducers: {
    setCredentials: (
      state,
      action: PayloadAction<{ user: AuthUser; role: UserRole; token: string; refreshToken: string }>
    ) => {
      state.user = action.payload.user;
      state.role = action.payload.role;
      state.token = action.payload.token;
      state.refreshToken = action.payload.refreshToken;
      state.isAuthenticated = true;
    },
    clearAuth: (state) => {
      state.user = null;
      state.role = null;
      state.token = null;
      state.refreshToken = null;
      state.isAuthenticated = false;
    }
  }
});

export const { setCredentials, clearAuth } = authSlice.actions;

export const store = configureStore({
  reducer: {
    auth: authSlice.reducer,
    questions: questionsReducer,
    tests: testsReducer,
    exam: examReducer
  }
});

store.subscribe(() => {
  persistAuthState(store.getState().auth);
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
