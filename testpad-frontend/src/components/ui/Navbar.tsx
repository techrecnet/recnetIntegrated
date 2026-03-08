import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { appConfig } from "../../config/app.config";
import { useAppDispatch, useAuth } from "../../app/hooks";
import { clearAuth } from "../../app/store";
import { Button } from "./Button";
import { useToast } from "./Toast";
import { notificationsService } from "../../features/notifications/services/notifications.service";
import type { INotification } from "../../features/notifications/types";
import { socketService } from "../../services/socket.service";

interface NavbarProps {
  title?: string;
}

export const Navbar = ({ title }: NavbarProps) => {
  const { user, role } = useAuth();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { addToast } = useToast();
  const [notifications, setNotifications] = useState<INotification[]>([]);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isNotificationsLoading, setIsNotificationsLoading] = useState(false);

  const unreadCount = useMemo(
    () => notifications.filter((notification) => !notification.isRead).length,
    [notifications]
  );

  const loadNotifications = useCallback(async () => {
    if (!user?.id) return;
    try {
      setIsNotificationsLoading(true);
      const data = await notificationsService.getMyNotifications(10);
      setNotifications(data);
    } catch (error: any) {
      addToast(error?.message || "Unable to load notifications.", "error");
    } finally {
      setIsNotificationsLoading(false);
    }
  }, [addToast, user?.id]);

  useEffect(() => {
    if (!user?.id) return;
    loadNotifications();
  }, [loadNotifications, user?.id]);

  useEffect(() => {
    if (!user?.id) return;
    socketService.connect();
    socketService.joinUser(user.id);
    const unsubscribe = socketService.onNotification((payload) => {
      setNotifications((prev) =>
        [{ ...payload, userId: user.id, isRead: false }, ...prev].slice(0, 20)
      );
      addToast(payload.message, "info");
    });

    return () => {
      socketService.leaveUser(user.id);
      unsubscribe();
    };
  }, [addToast, user?.id]);

  const handleLogout = () => {
    dispatch(clearAuth());
    navigate("/auth-redirect");
  };

  return (
    <header className="flex h-16 items-center justify-between border-b border-border-light bg-[#fbf8f3] px-6 shadow-sm">
      <div className="flex items-center gap-3">
        <div className="text-sm font-bold text-text-primary font-heading">
          {title || appConfig.name}
        </div>
        <span className="hidden rounded-full bg-primary-100 px-2 py-1 text-[10px] uppercase text-primary sm:inline">
          {role || "role"}
        </span>
      </div>
      <div className="flex items-center gap-4">
        <div className="relative">
          <button
            type="button"
            className="relative flex h-9 w-9 items-center justify-center rounded-full border border-border-light bg-white text-sm text-text-secondary shadow-sm transition hover:border-border-light"
            onClick={() => {
              setIsNotificationsOpen((prev) => !prev);
              if (!isNotificationsOpen) {
                loadNotifications();
              }
            }}
            aria-label="Notifications"
          >
            🔔
            {unreadCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-semibold text-white">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </button>
          {isNotificationsOpen && (
            <div className="absolute right-0 mt-2 w-80 rounded-lg border border-border-light bg-white p-4 shadow-xl">
              <div className="flex items-center justify-between">
                <div className="text-sm font-bold text-text-primary font-heading">Notifications</div>
                <button
                  type="button"
                  className="text-xs font-semibold text-primary"
                  onClick={async () => {
                    await notificationsService.markAllNotificationsRead();
                    setNotifications((prev) => prev.map((item) => ({ ...item, isRead: true })));
                  }}
                >
                  Mark all read
                </button>
              </div>
              <div className="mt-3 space-y-3">
                {isNotificationsLoading ? (
                  <div className="text-sm text-slate-500">Loading notifications...</div>
                ) : notifications.length === 0 ? (
                  <div className="text-sm text-text-secondary">No notifications yet.</div>
                ) : (
                  notifications.map((item) => (
                    <button
                      type="button"
                      key={item.id}
                      className={`w-full rounded-md border px-3 py-2 text-left text-xs transition ${
                        item.isRead
                          ? "border-border-light bg-white text-text-secondary"
                          : "border-primary-200 bg-primary-50 text-text-primary"
                      }`}
                      onClick={async () => {
                        if (!item.isRead) {
                          await notificationsService.markNotificationRead(item.id);
                          setNotifications((prev) =>
                            prev.map((entry) =>
                              entry.id === item.id ? { ...entry, isRead: true } : entry
                            )
                          );
                        }
                      }}
                    >
                      <div className="font-bold text-text-primary">{item.title}</div>
                      <div className="mt-1 text-[11px] text-text-secondary">{item.message}</div>
                      <div className="mt-2 text-[10px] text-text-secondary opacity-60">
                        {new Date(item.createdAt).toLocaleString()}
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
        <div className="hidden text-right text-xs text-text-secondary sm:block">
          <div className="font-bold text-text-primary">{user?.name || "Guest"}</div>
          <div className="text-[10px] text-text-secondary">{user?.email || "guest@demo.com"}</div>
        </div>
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-sm font-semibold text-white shadow-sm">
          {(user?.name || "G").slice(0, 1).toUpperCase()}
        </div>
        <Button variant="secondary" onClick={handleLogout}>
          Logout
        </Button>
      </div>
    </header>
  );
};
