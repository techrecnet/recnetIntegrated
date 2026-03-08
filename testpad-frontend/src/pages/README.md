/**
 * Pages Structure
 */

// AUTH PAGES (src/pages/auth/)
// - Login.tsx
// - ForgotPassword.tsx
// - ResetPassword.tsx

// ADMIN PAGES (src/pages/admin/)
// - Dashboard.tsx
//   - Stats cards
//   - Charts (active tests, user registrations, etc.)
//
// - Users.tsx (CRUD)
//   - User table with search, filter, pagination
//   - Add/Edit user modal
//   - CSV bulk import
//   - Delete with confirmation
//
// - Batches.tsx (CRUD)
//   - Batch table
//   - Add/Edit batch modal
//   - Assign students modal
//   - CSV bulk import
//
// - Questions.tsx (Question Bank)
//   - Questions list with filters (difficulty, tags)
//   - Search
//   - Pagination
//   - Edit question with rich text editor
//   - Add question modal
//   - Bulk import
//
// - TestBuilder.tsx (Multi-step wizard)
//   - Step 1: Test details (title, description, dates, duration)
//   - Step 2: Sections (create sections, set marks, duration)
//   - Step 3: Questions (select questions per section)
//   - Step 4: Settings (fullscreen, negative marking, etc.)
//   - Review & Publish
//
// - Tests.tsx
//   - Tests list/table
//   - View/Edit/Delete
//   - Publish test
//   - View attempts
//
// - LiveMonitor.tsx
//   - Real-time test monitor
//   - Students currently taking test
//   - Time remaining
//   - Activity status
//
// - Reports.tsx
//   - Filters (test, date range, batch)
//   - Leaderboard
//   - Performance charts
//   - Export options
//
// - Settings.tsx
//   - App settings
//   - Email configuration
//   - Upload settings

// STUDENT PAGES (src/pages/student/)
// - Dashboard.tsx
//   - Upcoming tests
//   - Recent attempts
//   - Performance summary
//
// - ScheduledTests.tsx
//   - All scheduled tests
//   - Status badges (scheduled/live/closed)
//   - Start test button
//
// - AttemptTest.tsx
//   - Fullscreen mode
//   - Timer
//   - Question palette
//   - Navigation (next/previous)
//   - Autosave
//   - Mark for review
//   - Submit confirmation
//
// - Result.tsx
//   - Score display
//   - Percentage
//   - Rank/Percentile
//   - Topic-wise performance
//   - Difficulty-wise performance
//   - View detailed answers
//   - Download certificate (if passed)
//
// - History.tsx
//   - All past attempts
//   - Filter by test
//   - Date-wise grouping
//   - View detailed results
//
// - Profile.tsx
//   - User info (name, email, phone)
//   - Edit profile
//   - Change password
//   - Profile image upload
//   - Batch info
