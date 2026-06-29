import { io, type Socket } from "socket.io-client";
import { appConfig } from "../config/app.config";
import { store } from "../app/store";

let socket: Socket | null = null;

export type TestUpdatePayload = {
  type: "duration-updated" | "questions-updated" | "security-updated" | "extra-time-granted";
  testId: string;
  durationMinutes?: number;
  endDateTime?: string;
  studentId?: string;
  attemptId?: string;
  extraMinutes?: number;
  totalDurationSeconds?: number;
  questionId?: string;
  isLive?: boolean;
  updatedAt?: string;
};

export type NotificationPayload = {
  id: string;
  userId?: string;
  type: string;
  title: string;
  message: string;
  data?: Record<string, any>;
  isRead: boolean;
  createdAt: string;
};

export type LiveMonitorPayload = {
  type: string;
  testId?: string;
  attemptId?: string;
  status?: string;
  updatedAt?: string;
};

export const socketService = {
  connect(): Socket {
    if (socket) return socket;
    const token = store.getState().auth.token;
    socket = io(appConfig.apiBaseUrl, {
      transports: ["websocket"],
      auth: token ? { token } : undefined
    });
    return socket;
  },

  joinTest(testId: string) {
    const client = this.connect();
    client.emit("join-test", testId);
  },

  joinUser(userId: string) {
    const client = this.connect();
    client.emit("join-user", userId);
  },

  leaveTest(testId: string) {
    socket?.emit("leave-test", testId);
  },

  leaveUser(userId: string) {
    socket?.emit("leave-user", userId);
  },

  onTestUpdate(handler: (payload: TestUpdatePayload) => void) {
    socket?.on("test-updated", handler);
    return () => socket?.off("test-updated", handler);
  },

  onNotification(handler: (payload: NotificationPayload) => void) {
    socket?.on("notification", handler);
    return () => socket?.off("notification", handler);
  },

  onLiveMonitor(handler: (payload: LiveMonitorPayload) => void) {
    socket?.on("live-monitor", handler);
    return () => socket?.off("live-monitor", handler);
  },

  disconnect() {
    socket?.disconnect();
    socket = null;
  }
};
