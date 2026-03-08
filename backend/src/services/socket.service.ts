import { Server } from 'socket.io';
import type { Server as HttpServer } from 'http';
import { appConfig } from '../config/app.config.js';

let io: Server | null = null;

const allowedOrigins = [
  appConfig.frontendUrl,
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:5175',
];

export const socketService = {
  init(httpServer: HttpServer) {
    io = new Server(httpServer, {
      cors: {
        origin: allowedOrigins,
        methods: ['GET', 'POST'],
      },
    });

    io.on('connection', (socket) => {
      socket.on('join-test', (testId: string) => {
        if (!testId) return;
        socket.join(`test:${testId}`);
      });

      socket.on('leave-test', (testId: string) => {
        if (!testId) return;
        socket.leave(`test:${testId}`);
      });

      socket.on('join-user', (userId: string) => {
        if (!userId) return;
        socket.join(`user:${userId}`);
      });

      socket.on('leave-user', (userId: string) => {
        if (!userId) return;
        socket.leave(`user:${userId}`);
      });
    });

    return io;
  },

  emitTestUpdate(testId: string, payload: Record<string, any>) {
    if (!io) return;
    io.to(`test:${testId}`).emit('test-updated', payload);
  },

  emitUserNotification(userId: string, payload: Record<string, any>) {
    if (!io) return;
    io.to(`user:${userId}`).emit('notification', payload);
  },

  emitLiveMonitorUpdate(testId: string, payload: Record<string, any>) {
    if (!io) return;
    io.to(`test:${testId}`).emit('live-monitor', payload);
  }
};
