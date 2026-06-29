import { useEffect } from 'react';
import { useAppSelector } from '../app/hooks';
import { apiConfig } from '../config/api.config';

const HEARTBEAT_INTERVAL = 8 * 60 * 1000; // 8 minutes in milliseconds (increased from 4 to reduce rate limiting)

/**
 * Custom hook to periodically refresh the session by calling the refresh-token endpoint.
 * Keeps the user logged in even during idle periods.
 * Only runs when the user is authenticated.
 * Rate limited to prevent hitting backend rate limits.
 */
export const useSessionHeartbeat = () => {
  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);
  const token = useAppSelector((state) => state.auth.token);

  useEffect(() => {
    if (!isAuthenticated || !token) {
      return; // Don't start heartbeat if not authenticated
    }

    const refreshSession = async () => {
      try {
        const response = await fetch(`${apiConfig.baseUrl}/auth/refresh-token`, {
          method: 'POST',
          credentials: 'include', // Include cookies for cookie-based sessions
          headers: {
            'Content-Type': 'application/json',
          },
        });

        if (response.ok) {
          const data = await response.json();
          // Heartbeat successful, session refreshed
          console.debug('[SessionHeartbeat] Session refreshed successfully');
          return true;
        } else {
          // Log but don't force logout on heartbeat failure
          console.warn('[SessionHeartbeat] Refresh failed with status:', response.status);
          return false;
        }
      } catch (error) {
        // Network error or other issue - log but don't force logout
        console.warn('[SessionHeartbeat] Refresh error:', error);
        return false;
      }
    };

    // Do NOT run refresh immediately on hook mount to avoid rate limiting on app start
    // Only run on the interval

    // Set up interval for periodic refresh
    const intervalId = setInterval(() => {
      refreshSession();
    }, HEARTBEAT_INTERVAL);

    // Cleanup interval on unmount or when auth state changes
    return () => {
      clearInterval(intervalId);
    };
  }, [isAuthenticated, token]);
};
