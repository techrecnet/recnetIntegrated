/**
 * Routes Configuration
 * Location: src/routes/
 */

// index.tsx or router.tsx
// - React Router v6 configuration
// - Route definitions
// - Protected routes
// - Lazy loading for pages

// protectedRoute.tsx
// - Auth check
// - Role-based access control (RBAC)
// - Redirect to login if unauthorized
// - Role validation (admin/mentor/student)

// Layout structure:
// Public Routes:
//   - /auth/login
//   - /auth/forgot-password
//   - /auth/reset-password/:token
//   - /test/:shortLink (attempt test)

// Protected Admin Routes:
//   - /admin/dashboard
//   - /admin/users
//   - /admin/users/new
//   - /admin/users/:id/edit
//   - /admin/batches
//   - /admin/batches/new
//   - /admin/batches/:id/edit
//   - /admin/questions
//   - /admin/questions/new
//   - /admin/questions/:id/edit
//   - /admin/tests
//   - /admin/tests/new (test builder)
//   - /admin/tests/:id/edit
//   - /admin/tests/:id/monitor
//   - /admin/reports
//   - /admin/settings

// Protected Student Routes:
//   - /student/dashboard
//   - /student/tests
//   - /student/test/:testId/attempt
//   - /student/attempt/:attemptId/result
//   - /student/history
//   - /student/profile

// Fallback:
//   - /404 (not found)
