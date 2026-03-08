# TestPad Frontend - Shared Authentication Setup

## Configuration Status

✅ **Session Service**: Implemented in `src/services/session.service.ts`
- Pure fetch API (no axios dependency)
- Session validation with `GET /api/v1/auth/me`
- Auto-redirect to LMS login if invalid
- Token parsing and role utilities

✅ **App Config**: Updated `src/config/app.config.ts`
- API URLs configured for dev/production
- LMS and TestPad URLs defined
- getLoginRedirectUrl() helper function

✅ **App.tsx**: Integrated session check
- Validates session on app mount
- Shows loading spinner during validation
- Auto-redirects if session invalid
- Renders AppRoutes only if authorized

✅ **Environment**: Created `.env` file
- VITE_API_BASE_URL: http://localhost:4000/api/v1
- VITE_LMS_URL: http://localhost:5173
- VITE_TESTPAD_URL: http://localhost:5174

## Running the Application

### Prerequisites
- Backend running: `cd backend && npm run dev` (port 4000)
- LMS Frontend running: `cd lms-frontend && npm run dev` (port 5173)

### Start TestPad Development Server

```bash
cd testpad-frontend
npm install  # If dependencies not installed
npm run dev  # Starts on port 5174
```

## Testing Shared Session

### Test Flow 1: Login → Auto-authorize TestPad
1. Open `http://localhost:5173` (LMS)
2. Login with: `admin@recnet.com` / `Admin@123`
3. Open new browser tab
4. Navigate to `http://localhost:5174` (TestPad)
5. ✅ Should load app without redirect (session is shared via httpOnly cookies)

### Test Flow 2: Access TestPad without LMS login
1. Open `http://localhost:5174` (TestPad) in fresh browser/incognito
2. ❌ Should redirect to `http://localhost:5173/login?returnUrl=...`
3. Login on LMS
4. Return to TestPad → ✅ Should have access now

### Test Flow 3: Logout flow
1. Login on LMS → Navigate to TestPad
2. Both apps functional
3. Logout from TestPad (triggers `/auth/logout`)
4. Refresh TestPad → ❌ redirects to LMS login
5. Check LMS → ✅ Also logged out

## How It Works

### Authentication Flow
```
User → Login (LMS)
           ↓
   Backend sets httpOnly cookies
   domain: .recnet.in (prod) / localhost (dev)
   maxAge: 24h (access), 7d (refresh)
           ↓
   Cookies stored by browser
           ↓
User → TestPad (5174)
           ↓
   App.tsx mounts → sessionService.isSessionValid(true)
           ↓
   Fetch /api/v1/auth/me with credentials: 'include'
   (Browser auto-sends cookies)
           ↓
   ✅ Valid response → User authorized
   ❌ 401/Unauthorized → Auto-redirect to LMS login
```

### Key Configuration Details

**Backend Auth Endpoints** (in backend/src/routes/auth.routes.ts):
- `POST /api/v1/auth/login` - Sets httpOnly cookies
- `GET /api/v1/auth/me` - Validates token from cookie
- `POST /api/v1/auth/logout` - Clears cookies

**Cookie Settings** (production):
```javascript
res.cookie('accessToken', token, {
  httpOnly: true,
  secure: true,
  domain: '.recnet.in',
  maxAge: 24 * 60 * 60 * 1000,
  sameSite: 'lax'
});
```

**Development Notes**:
- In development, cookies are bound to localhost:port directly
- The session is shared because both apps make requests to the same backend on port 4000
- Backend sets cookies with domain `.recnet.in`, which works in production when both apps are under that domain

## Troubleshooting

### "Redirecting to login..." stays indefinitely
- **Cause**: Backend not running or `/auth/me` endpoint failing
- **Fix**: Verify `backend npm run dev` is running on port 4000
- Check browser Network tab for `/auth/me` response
- Check backend console for errors

### Session not shared between tabs
- **Cause**: Cookies not being sent with request
- **Fix**: Verify `credentials: 'include'` in sessionService fetch calls
- Check browser DevTools → Application → Cookies
- Ensure cookies are set for localhost (dev) or .recnet.in (prod)

### CORS errors when accessing TestPad
- **Cause**: Backend CORS not allowing TestPad origin
- **Fix**: Check [lms-frontend/SHARED_AUTH_SETUP.md](../lms-frontend/SHARED_AUTH_SETUP.md) for CORS configuration
- Ensure `credentials: 'include'` is set in all API calls

### Session expires after refresh
- **Cause**: Token expired or refresh token issue
- **Fix**: Check `/auth/me` response status code
- If 401/403: Token expired, need to use refresh token endpoint
- Check backend JWT_SECRET and token expiry settings

## Files Created/Modified

```
testpad-frontend/
├── .env (NEW) - Environment variables
├── src/
│   ├── App.tsx (MODIFIED) - Added session validation on mount
│   ├── config/
│   │   └── app.config.ts (MODIFIED) - Added API URLs and helpers
│   ├── services/
│   │   └── session.service.ts (NEW) - Session validation service
│   └── routes/
│       └── AppRoutes.tsx - Protected routes with session check
└── TESTPAD_SETUP.md (NEW) - This file
```

## Next Steps

After verifying session sharing works:

1. **Implement Protected Routes** (if not already):
   - All routes should check user role/permissions
   - Use `sessionService.getUserRole()` in route guards

2. **Add Loading States**:
   - Show spinner while validating session
   - Already implemented in App.tsx

3. **Session Refresh Logic** (optional):
   - Implement auto-refresh of tokens before expiry
   - Call `/auth/refresh-token` periodically

4. **Error Handling**:
   - Handle network errors gracefully
   - Show appropriate error messages to user

## Reference Documentation

- **Shared Auth Architecture**: [lms-frontend/SHARED_AUTH_SETUP.md](../lms-frontend/SHARED_AUTH_SETUP.md)
- **Session Service**: [testpad-frontend/src/services/session.service.ts](./src/services/session.service.ts)
- **App Config**: [testpad-frontend/src/config/app.config.ts](./src/config/app.config.ts)

---

**Status**: ✅ All components configured. Ready for testing.
