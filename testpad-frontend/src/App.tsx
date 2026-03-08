import { useEffect, useState } from 'react';
import { AppRoutes } from "./routes/AppRoutes";
import { sessionService } from "./services/session.service";
import { useAppDispatch } from './app/hooks';
import { setCredentials, type UserRole } from './app/store';
import { apiConfig } from './config/api.config';
import { useSessionHeartbeat } from './hooks/useSessionHeartbeat';

function App() {
  const dispatch = useAppDispatch();
  const [isLoading, setIsLoading] = useState(true);

  // Start session heartbeat to keep session alive
  useSessionHeartbeat();

  const normalizeRole = (role?: string | null): UserRole => {
    if (!role) return 'student';
    const normalizedRole = role.toLowerCase();
    if (normalizedRole === 'admin') return 'admin';
    if (normalizedRole === 'student') return 'student';
    if (normalizedRole === 'mentor') return 'mentor';
    // LMS commonly uses "user" for learners; treat unknown roles as student
    return 'student';
  };

  useEffect(() => {
    let isMounted = true;

    const bootstrapSession = async () => {
      try {
        // Single bootstrap request to avoid auth race conditions on first load.
        const user = await sessionService.getCurrentUser();

        if (isMounted && user) {
          const fullName = `${user.firstName ?? ''} ${user.lastName ?? ''}`.trim();
          dispatch(
            setCredentials({
              user: {
                id: user.id,
                name: fullName || user.email,
                email: user.email
              },
              role: normalizeRole(user.role),
              token: localStorage.getItem(apiConfig.tokenKey) || 'cookie-session',
              refreshToken: localStorage.getItem(apiConfig.refreshTokenKey) || ''
            })
          );
        }
      } catch (error) {
        console.error('Session validation error:', error);
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    bootstrapSession();

    return () => {
      isMounted = false;
    };
  }, [dispatch]);

  if (isLoading) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: '100vh',
        backgroundColor: '#f5f5f5'
      }}>
        <div style={{
          textAlign: 'center',
          padding: '20px',
          backgroundColor: 'white',
          borderRadius: '8px',
          boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)'
        }}>
          <div style={{
            width: '40px',
            height: '40px',
            border: '4px solid #f3f3f3',
            borderTop: '4px solid #007bff',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
            margin: '0 auto 16px'
          }}/>
          <p style={{ margin: '0', fontSize: '16px', color: '#666' }}>Checking session...</p>
          <style>{`
            @keyframes spin {
              0% { transform: rotate(0deg); }
              100% { transform: rotate(360deg); }
            }
          `}</style>
        </div>
      </div>
    );
  }

  // Pass authorization state to routes, let them handle redirects
  return <AppRoutes />;
}

export default App;
