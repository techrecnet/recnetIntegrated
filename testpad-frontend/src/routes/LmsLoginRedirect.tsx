import { useEffect, useRef } from 'react';
import { useAuth } from '../app/hooks';
import { useNavigate } from 'react-router-dom';
import { getLoginRedirectUrl } from '../config/app.config';

export const LmsLoginRedirect = () => {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const hasRedirected = useRef(false);

  useEffect(() => {
    // Prevent multiple redirects
    if (hasRedirected.current) return;

    // Check if coming from a test launch page - if so, redirect back to it
    const urlParams = new URLSearchParams(window.location.search);
    const redirectParam = urlParams.get('redirect');

    if (redirectParam && redirectParam.includes('/test/')) {
      // User came from test launch, send them back
      hasRedirected.current = true;
      window.location.href = decodeURIComponent(redirectParam);
      return;
    }

    // Get the original destination that was saved before session expiry
    const savedDestination = sessionStorage.getItem('redirectAfterLogin');
    const isReturningFromLogin = urlParams.has('redirect');

    // If user is authenticated and returning from login, redirect to saved destination
    if (isAuthenticated && isReturningFromLogin && savedDestination) {
      sessionStorage.removeItem('redirectAfterLogin');
      hasRedirected.current = true;
      navigate(savedDestination, { replace: true });
      return;
    }

    // If authenticated but no specific destination, go to dashboard
    if (isAuthenticated) {
      sessionStorage.removeItem('redirectAfterLogin');
      hasRedirected.current = true;
      navigate('/student/dashboard', { replace: true });
      return;
    }

    // Not authenticated - redirect to LMS login immediately
    hasRedirected.current = true;
    const returnUrl = `${window.location.origin}/auth-redirect`;
    const loginUrl = getLoginRedirectUrl(returnUrl);
    window.location.href = loginUrl;
  }, [isAuthenticated, navigate]);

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
        <p style={{ margin: '0', fontSize: '16px', color: '#666' }}>
          {isAuthenticated ? 'Redirecting...' : 'Redirecting to login...'}
        </p>
      </div>
    </div>
  );
};
