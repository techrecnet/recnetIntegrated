# Shared Authentication Setup for TestPad

This document explains how to implement shared authentication between the LMS Frontend and TestPad applications using httpOnly cookies and session validation.

## Overview

Both applications share the same MongoDB database and use JWT tokens stored in httpOnly cookies with `.recnet.in` domain. This allows:

- Users login once on lms-frontend
- TestPad automatically recognizes the session
- TestPad redirects to LMS login if no valid session exists
- Session tokens are secured with httpOnly cookies (inaccessible to JavaScript)

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                Backend (API Server)                      │
│          http://localhost:4000 (dev)                     │
│       https://api.recnet.in (production)                 │
│                                                           │
│  - POST /api/v1/auth/login     → Sets httpOnly cookies   │
│  - GET /api/v1/auth/me         → Returns current user    │
│  - POST /api/v1/auth/logout    → Clears httpOnly cookies │
│                                                           │
└─────────────────────────────────────────────────────────┘
         ▲                              ▲
         │ Sends token via:             │ Validates token
         │ - Cookie (httpOnly)          │ from:
         │ - Authorization header       │ - Cookie
         │                              │ - Authorization header
         │                              │
┌────────┴──────────────┐  ┌──────────┴────────────────┐
│ LMS Frontend          │  │ TestPad                   │
│ localhost:5173 (dev)  │  │ localhost:5174 (dev)      │
│ lms.recnet.in (prod)  │  │ testpad.recnet.in (prod)  │
│                        │  │                           │
│ 1. Login form         │  │ 1. Check session          │
│ 2. Calls /auth/login  │  │ 2. If valid: show app     │
│ 3. Token stored in:   │  │ 3. If invalid:            │
│    - localStorage     │  │    redirect to LMS login  │
│    - httpOnly cookie  │  │    with return URL        │
└──────────────────────┘  └──────────────────────────┘
```

## Implementation Steps for TestPad

### 1. Install Dependencies

```bash
npm install axios
```

### 2. Create Session Service (testpad/src/services/session.service.ts)

```typescript
import axios, { AxiosInstance } from 'axios';

interface SessionUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: 'admin' | 'user' | 'student' | 'mentor';
  isActive: boolean;
}

class SessionService {
  private apiClient: AxiosInstance;
  private apiBaseUrl: string;
  private lmsUrl: string;

  constructor() {
    const isDev = import.meta.env.DEV;
    this.apiBaseUrl = isDev 
      ? 'http://localhost:4000/api/v1'
      : 'https://api.recnet.in/api/v1';
    
    this.lmsUrl = isDev
      ? 'http://localhost:5173'
      : 'https://lms.recnet.in';

    this.apiClient = axios.create({
      baseURL: this.apiBaseUrl,
      withCredentials: true, // REQUIRED: Send cookies with requests
      timeout: 30000
    });
  }

  /**
   * Check if user has valid session
   * Redirects to LMS login if session is invalid
   */
  async validateSession(redirectOnInvalid = true): Promise<boolean> {
    try {
      const response = await this.apiClient.get<{
        success: boolean;
        data: SessionUser;
      }>('/auth/me');
      
      if (response.data?.success) {
        return true;
      }
      
      if (redirectOnInvalid) {
        this.redirectToLogin();
      }
      return false;
    } catch (error) {
      console.error('Session validation failed:', error);
      if (redirectOnInvalid) {
        this.redirectToLogin();
      }
      return false;
    }
  }

  /**
   * Get current user information
   */
  async getCurrentUser(): Promise<SessionUser | null> {
    try {
      const response = await this.apiClient.get<{
        success: boolean;
        data: SessionUser;
      }>('/auth/me');
      
      return response.data?.data || null;
    } catch (error) {
      console.error('Failed to fetch current user:', error);
      return null;
    }
  }

  /**
   * Redirect to LMS login page with return URL
   */
  private redirectToLogin(): void {
    const returnUrl = encodeURIComponent(window.location.href);
    const loginUrl = `${this.lmsUrl}/login?redirect=${returnUrl}`;
    window.location.href = loginUrl;
  }

  /**
   * Logout and redirect to LMS
   */
  async logout(): Promise<void> {
    try {
      await this.apiClient.post('/auth/logout');
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      // Cookies are cleared by backend
      this.redirectToLogin();
    }
  }
}

export const sessionService = new SessionService();
```

### 3. Create App Entry Point with Session Check

```typescript
// testpad/src/App.tsx
import { useEffect, useState } from 'react';
import { sessionService } from './services/session.service';

export default function App() {
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const checkSession = async () => {
      const valid = await sessionService.validateSession(true);
      setIsAuthorized(valid);
      setIsLoading(false);
    };

    checkSession();
  }, []);

  if (isLoading) {
    return <div>Checking session...</div>;
  }

  if (!isAuthorized) {
    return null; // Will be redirected by validateSession
  }

  // Render TestPad UI here
  return <div>TestPad Application</div>;
}
```

### 4. Add Logout Button

```typescript
import { sessionService } from './services/session.service';

export function LogoutButton() {
  const handleLogout = async () => {
    await sessionService.logout();
  };

  return <button onClick={handleLogout}>Logout</button>;
}
```

## Backend Configuration

The backend is already set up with:

### Cookie Configuration (in `.env`)

```dotenv
# Required for production - set to .recnet.in for domain-wide cookies
COOKIE_DOMAIN=.recnet.in

# Or in development (localhost)
# Cookies won't be cross-domain in development, but can still work
```

### Current Implementation (backend/src/modules/auth/auth.controller.ts)

```typescript
// Login endpoint sets httpOnly cookies
res.cookie('accessToken', accessToken, {
  httpOnly: true,           // Not accessible to JavaScript
  secure: isDev ? false : true,  // HTTPS only in production
  sameSite: 'lax',          // CSRF protection
  domain: '.recnet.in',     // Shared across subdomains
  maxAge: 24 * 60 * 60 * 1000  // 24 hours
});

res.cookie('refreshToken', refreshToken, {
  httpOnly: true,
  secure: isDev ? false : true,
  sameSite: 'lax',
  domain: '.recnet.in',
  maxAge: 7 * 24 * 60 * 60 * 1000  // 7 days
});
```

## Environment Variables

### LMS Frontend (.env)

```dotenv
VITE_API_BASE_URL=http://localhost:4000/api/v1
VITE_LMS_URL=http://localhost:5173
VITE_TESTPAD_URL=http://localhost:5174
```

### TestPad (.env)

```dotenv
VITE_API_BASE_URL=http://localhost:4000/api/v1
VITE_LMS_URL=http://localhost:5173
VITE_TESTPAD_URL=http://localhost:5174
```

### Backend (.env)

```dotenv
COOKIE_DOMAIN=.recnet.in  # In production
# Leave blank or localhost for development
```

## Testing the Shared Session Locally

### Development Setup (localhost)

Since `localhost` doesn't support `.recnet.in` domain cookies:

1. Edit your **hosts file** to add:
   ```
   127.0.0.1  lms.local
   127.0.0.1  testpad.local
   ```

2. Start backend on `localhost:4000`
3. Start lms-frontend on `lms.local:5173`
4. Start testpad on `testpad.local:5174`

5. Login via `lms.local:5173/login`
6. Visit `testpad.local:5174` - should work without login

### Or Use Production Domains (if testing on actual servers)

- Backend: `https://api.recnet.in`
- LMS: `https://lms.recnet.in`
- TestPad: `https://testpad.recnet.in`

## Troubleshooting

### Cookies Not Being Sent

- Ensure `withCredentials: true` in axios client
- Check CORS headers in backend include `Access-Control-Allow-Credentials: true`
- Verify `sameSite` cookie attribute

### Session Valid in LMS but Not in TestPad

- Clear browser cookies and try again
- Check that both apps are on same domain/subdomain
- Verify backend `.env` has correct `COOKIE_DOMAIN`

### Always Redirecting to Login

- Check if HTTP requests to `/auth/me` are returning 401
- Verify token is being sent in cookies (check Network tab in DevTools)
- Ensure backend is returning `success: true` from `/auth/me`

## Security Notes

1. ✅ Tokens are httpOnly - JavaScript cannot access them
2. ✅ Tokens are secure flagged - Only sent over HTTPS in production
3. ✅ SameSite=Lax - CSRF protection enabled
4. ✅ Domain-scoped - Limited to `.recnet.in` in production
5. ⚠️ Never expose tokens in localStorage for production (use for fallback only)

## Available Endpoints

- `POST /api/v1/auth/login` - Login and get tokens
- `GET /api/v1/auth/me` - Get current user (requires valid token)
- `POST /api/v1/auth/logout` - Logout and clear cookies
- `POST /api/v1/auth/refresh-token` - Refresh expired access token

## Related Files

- [API Config](../config/api.config.ts) - URLs and configuration
- [Session Service](../services/session.service.ts) - LMS session utilities
- [Backend Auth Controller](../backend/src/modules/auth/auth.controller.ts) - Server-side auth
