# Frontend Folder Structure - Complete ✅

## Summary

The complete frontend folder structure for the Online Examination Management System has been created with a **feature-based modular architecture**.

---

## Directory Tree Overview

```
frontend/
├── public/                          # Static assets
│   └── (favicon, images, etc.)
│
├── src/
│   ├── app/
│   │   ├── store.ts                 # Redux store with all slices
│   │   ├── apollo.ts                # Apollo GraphQL client + auth link
│   │   └── hooks.ts                 # Custom React hooks (useAppDispatch, useAuth, etc.)
│   │
│   ├── config/
│   │   └── app.config.ts            # ⭐ CENTRALIZED APP CONFIGURATION
│   │       - API endpoints (baseUrl, graphqlUrl, uploadUrl)
│   │       - App metadata (name, version, isDevelopment)
│   │       - Pagination defaults (pageSize, maxPageSize)
│   │       - Date/time formats
│   │       - Feature flags (darkMode, notifications, autoSave)
│   │       - Upload settings (maxFileSize, allowedFormats)
│   │
│   ├── layouts/
│   │   ├── AuthLayout/              # Two-column layout for auth pages
│   │   ├── AdminLayout/             # Sidebar + header layout for admin
│   │   └── StudentLayout/           # Sidebar + header layout for students
│   │
│   ├── pages/
│   │   ├── auth/
│   │   │   ├── Login.tsx
│   │   │   ├── ForgotPassword.tsx
│   │   │   └── ResetPassword.tsx
│   │   ├── admin/                   # Admin panel pages
│   │   │   ├── Dashboard.tsx        # Stats + charts
│   │   │   ├── Users.tsx            # CRUD + CSV import
│   │   │   ├── Batches.tsx          # CRUD + CSV import
│   │   │   ├── Questions.tsx        # Question bank + search/filters
│   │   │   ├── TestBuilder.tsx      # 4-step wizard
│   │   │   ├── Tests.tsx            # Test management
│   │   │   ├── LiveMonitor.tsx      # Real-time test monitoring
│   │   │   ├── Reports.tsx          # Analytics + charts + export
│   │   │   └── Settings.tsx         # App configuration
│   │   └── student/                 # Student panel pages
│   │       ├── Dashboard.tsx        # Upcoming tests + summaries
│   │       ├── ScheduledTests.tsx   # List of all tests
│   │       ├── AttemptTest.tsx      # ⭐ Fullscreen test interface
│   │       ├── Result.tsx           # Score + performance charts
│   │       ├── History.tsx          # Past attempts
│   │       └── Profile.tsx          # User profile + settings
│   │
│   ├── components/
│   │   ├── ui/                      # ⭐ REUSABLE UI COMPONENTS
│   │   │   ├── Table.tsx            # Sortable, searchable, paginated
│   │   │   ├── Modal.tsx            # Dialog with header/body/footer
│   │   │   ├── ConfirmDialog.tsx    # Yes/No confirmation
│   │   │   ├── FormInput.tsx        # Text/email/password inputs
│   │   │   ├── Select.tsx           # Dropdown + multi-select
│   │   │   ├── DatePicker.tsx       # Single/range date picker
│   │   │   ├── FileUpload.tsx       # Drag-drop + click upload
│   │   │   ├── Loader.tsx           # Spinner + skeleton
│   │   │   ├── Toast.tsx            # Success/error/warning/info
│   │   │   ├── Card.tsx             # Container with padding/border
│   │   │   ├── StatBox.tsx          # Icon + title + value
│   │   │   ├── Pagination.tsx       # Page navigation
│   │   │   ├── Badge.tsx            # Status badge
│   │   │   ├── Button.tsx           # Primary/secondary/danger
│   │   │   ├── Sidebar.tsx          # Collapsible navigation
│   │   │   └── Navbar.tsx           # Header with profile/search/theme
│   │   │
│   │   └── common/
│   │       ├── Header.tsx
│   │       ├── Footer.tsx
│   │       └── Breadcrumbs.tsx
│   │
│   ├── features/                    # ⭐ FEATURE-BASED MODULES
│   │   ├── auth/                    # Authentication feature
│   │   │   ├── components/          # Login form, reset form, etc.
│   │   │   ├── pages/               # Login, ForgotPassword, ResetPassword
│   │   │   ├── services/            # Auth API calls
│   │   │   ├── slice.ts             # Redux state (token, user, loading, error)
│   │   │   ├── types.ts             # ILoginPayload, IAuthState, ICurrentUser
│   │   │   └── validation.ts        # Yup schemas for login/reset
│   │   │
│   │   ├── users/                   # User management feature
│   │   │   ├── components/          # UserTable, UserForm, etc.
│   │   │   ├── pages/               # Users list page
│   │   │   ├── services/            # User API calls
│   │   │   ├── slice.ts             # Redux state (users[], total, page, filters)
│   │   │   ├── types.ts             # IUser, IUserFormData, IUserFilters
│   │   │   └── validation.ts        # Yup schema for user form
│   │   │
│   │   ├── batches/                 # Batch management feature
│   │   │   ├── components/
│   │   │   ├── pages/
│   │   │   ├── services/
│   │   │   ├── slice.ts             # Redux state
│   │   │   ├── types.ts             # IBatch, IBatchFormData
│   │   │   └── validation.ts        # Yup schema
│   │   │
│   │   ├── questions/               # Question bank feature
│   │   │   ├── components/          # QuestionForm (with rich editor), QuestionTable
│   │   │   ├── pages/               # Question bank page
│   │   │   ├── services/            # Question API calls
│   │   │   ├── slice.ts             # Redux state
│   │   │   ├── types.ts             # IQuestion, IQuestionOption, IQuestionFormData
│   │   │   └── validation.ts        # Yup schema
│   │   │
│   │   ├── tests/                   # Test creation & management
│   │   │   ├── components/          # TestBuilder (4-step), TestTable
│   │   │   ├── pages/               # Tests list page
│   │   │   ├── services/            # Test API calls
│   │   │   ├── slice.ts             # Redux state
│   │   │   ├── types.ts             # ITest, ITestSection, ITestSettings
│   │   │   └── validation.ts        # Yup schema
│   │   │
│   │   ├── reports/                 # Analytics & reports feature
│   │   │   ├── components/          # Charts, Leaderboard, ExportButton
│   │   │   ├── pages/               # Reports page
│   │   │   ├── services/            # Report API calls
│   │   │   ├── slice.ts             # Redux state
│   │   │   ├── types.ts             # IReport, IReportStatistics, ITopicPerformance
│   │   │   └── validation.ts        # Yup schema
│   │   │
│   │   └── student/                 # Student portal feature
│   │       ├── components/          # AttemptTest, QuestionPalette, Timer, etc.
│   │       ├── pages/               # Dashboard, ScheduledTests, AttemptTest, Result, History
│   │       ├── services/            # Student API calls
│   │       ├── slice.ts             # Redux state
│   │       ├── types.ts             # IAttempt, IScheduledTest, IAttemptAnswer
│   │       └── validation.ts        # Yup schema
│   │
│   ├── services/                    # ⭐ SHARED SERVICES LAYER
│   │   ├── api.service.ts           # Axios instance + interceptors
│   │   ├── graphql.service.ts       # GraphQL helpers
│   │   ├── storage.service.ts       # localStorage/sessionStorage wrappers
│   │   ├── notification.service.ts  # Toast/alert service
│   │   ├── validators.ts            # Email, phone, password validators
│   │   ├── formatters.ts            # Date, number, currency formatters
│   │   ├── parsers.ts               # Response parsers
│   │   └── constants.ts             # ROLES, STATUS, DIFFICULTY enums
│   │
│   ├── routes/
│   │   ├── index.tsx                # Route configuration with lazy loading
│   │   └── protectedRoute.tsx       # RBAC protected route wrapper
│   │
│   ├── types/
│   │   ├── api.types.ts             # API response types
│   │   ├── common.types.ts          # Common types (Pagination, Filter, Sort)
│   │   ├── graphql.types.ts         # GraphQL schema types
│   │   └── ui.types.ts              # Component prop types
│   │       (Feature-specific types in src/features/*/types.ts)
│   │
│   ├── utils/
│   │   ├── formatters.ts            # Date, time, number formatting
│   │   ├── validators.ts            # Email, phone, URL validators
│   │   ├── parsers.ts               # JWT parser, error parser
│   │   ├── constants.ts             # App constants
│   │   ├── errors.ts                # Custom error classes
│   │   ├── helpers.ts               # sleep, debounce, throttle, getInitials
│   │   ├── storage.ts               # localStorage wrapper
│   │   ├── array.ts                 # groupBy, sortBy, uniq, flatten
│   │   └── object.ts                # pick, omit, merge, deepClone
│   │
│   ├── App.tsx                      # Main app wrapper
│   ├── main.tsx                     # Vite entry point
│   └── index.css                    # Global Tailwind styles
│
├── .env.example                     # Environment variables template
├── .gitignore
├── index.html                       # HTML template
├── package.json
├── tsconfig.json                    # TypeScript config with path aliases
├── vite.config.ts                   # Vite config with alias + plugins
├── tailwind.config.js               # Tailwind CSS config
├── postcss.config.js                # PostCSS config
├── STRUCTURE.md                     # This file
└── README.md                        # Setup instructions (to create next)
```

---

## Created Files Summary

### ✅ Core Application Files
- `src/app/store.ts` - Redux store with all 7 slices
- `src/app/apollo.ts` - Apollo client with auth link
- `src/app/hooks.ts` - Custom React hooks for Redux

### ✅ Configuration
- `src/config/app.config.ts` - Centralized app configuration

### ✅ Feature Modules (7 features × 3 files each = 21 files)

Each feature has:
1. **types.ts** - TypeScript interfaces and types
2. **validation.ts** - Yup validation schemas
3. **slice.ts** - Redux Toolkit slice with actions

Features:
1. **auth** - Authentication (login, register, password reset)
   - Types: ILoginPayload, IAuthState, ICurrentUser
   - Validation: login, forgotPassword, resetPassword schemas
   - Actions: setCredentials, clearAuth, setError, updateUser

2. **users** - User management (CRUD + CSV import)
   - Types: IUser, IUserFormData, IUserFilters
   - Validation: userValidationSchema
   - Actions: setUsers, addUser, updateUser, deleteUser, setFilters

3. **batches** - Batch/group management
   - Types: IBatch, IBatchFormData, IBatchFilters
   - Validation: batchValidationSchema
   - Actions: setBatches, addBatch, updateBatch, deleteBatch

4. **questions** - Question bank
   - Types: IQuestion, IQuestionOption, IQuestionFormData
   - Validation: questionValidationSchema
   - Actions: setQuestions, addQuestion, updateQuestion, deleteQuestion

5. **tests** - Test creation & management
   - Types: ITest, ITestSection, ITestSettings, ITestFormData
   - Validation: testValidationSchema
   - Actions: setTests, addTest, updateTest, deleteTest

6. **reports** - Analytics & reporting
   - Types: IReport, IReportStatistics, ITopicPerformance, IDifficultyPerformance
   - Validation: reportFilterValidationSchema
   - Actions: setReports, setFilters

7. **student** - Student portal
   - Types: IAttempt, IAttemptAnswer, IScheduledTest
   - Validation: submitAttemptValidationSchema
   - Actions: setScheduledTests, setAttempts, addAttempt, updateAttempt

### ✅ Directory Structure
- 30+ directories created
- All feature subdirectories: components/, pages/, services/
- Layout directories: AuthLayout/, AdminLayout/, StudentLayout/
- Component directories: ui/, common/
- Root structure: config/, services/, routes/, types/, utils/

### ✅ Documentation
- `frontend/STRUCTURE.md` - Complete folder structure with descriptions

---

## Key Features of This Architecture

### 1. **Centralized Configuration** ⭐
```
src/config/app.config.ts - Single source of truth for:
- API endpoints
- App metadata
- Pagination settings
- Date formats
- Feature flags
- Upload settings
```

### 2. **Feature-Based Architecture** ⭐
```
Each domain (auth, users, tests, etc.) is self-contained with:
- components/   - Feature-specific UI components
- pages/        - Feature pages
- services/     - API/GraphQL calls
- slice.ts      - Redux state management
- types.ts      - TypeScript interfaces
- validation.ts - Input validation schemas
```

### 3. **Redux + Apollo** ⭐
```
Redux for:
- Authentication state
- User session
- UI state (pagination, filters)
- Caching lists

Apollo for:
- GraphQL queries
- GraphQL mutations
- Real-time subscriptions
```

### 4. **Reusable Components** ⭐
```
src/components/ui/ - 15+ reusable components:
- Table (with search, filter, pagination)
- Modal, ConfirmDialog
- FormInput, Select, DatePicker
- FileUpload, Loader, Toast
- Card, StatBox, Badge
- Button, Sidebar, Navbar
```

### 5. **Type Safety** ⭐
```
Full TypeScript implementation:
- Feature-specific types in src/features/*/types.ts
- Common types in src/types/
- API response types
- GraphQL schema types
- Component prop types
```

### 6. **RBAC (Role-Based Access Control)** ⭐
```
src/routes/protectedRoute.tsx:
- Admin routes (dashboard, users, batches, questions, tests, reports)
- Mentor routes (dashboard, tests, reports)
- Student routes (dashboard, tests, history, profile)
- Public routes (login, forgot password)
```

### 7. **Form Validation** ⭐
```
Yup schemas in each feature's validation.ts:
- Login, Registration
- User management
- Batch creation
- Question creation
- Test builder
- Filter forms
```

---

## File Count Summary

| Category | Count |
|----------|-------|
| Directories | 30+ |
| Feature slices (types.ts, validation.ts, slice.ts) | 21 |
| App core files (store, apollo, hooks, config) | 4 |
| Documentation files | 1 |
| **Total Created** | **26+** |

---

## Next Steps (Ready for Implementation)

### Phase 1: Project Setup ⏭️
- Create `vite.config.ts` with alias configuration
- Create `tsconfig.json` with path aliases (`@features`, `@components`, etc.)
- Create `package.json` with dependencies (React 18, Redux Toolkit, Apollo Client, Tailwind, etc.)
- Create `.env.example` with required environment variables

### Phase 2: Layout Components
- Implement `AuthLayout` (responsive login form container)
- Implement `AdminLayout` (sidebar + header + main content)
- Implement `StudentLayout` (similar to AdminLayout but with student menu)

### Phase 3: Reusable UI Components
- Implement 15+ UI components in `src/components/ui/`
- Each component fully styled with Tailwind CSS
- All components are TypeScript + fully typed
- Support dark mode

### Phase 4: Feature Components & Pages
- Implement feature-specific components and pages
- Wire up Redux slices
- Implement GraphQL queries/mutations
- Integrate form validation

### Phase 5: Routing & Navigation
- Implement route configuration with lazy loading
- Implement protected routes with RBAC
- Setup navigation and breadcrumbs

### Phase 6: Services & Utilities
- Implement API service (Axios)
- Implement GraphQL helpers
- Implement formatters, validators, parsers
- Implement storage service

### Phase 7: Styling & Polish
- Tailwind CSS configuration
- Dark mode implementation
- Responsive design
- Theme customization

---

## Architecture Benefits

✅ **Scalability** - Feature-based structure scales with codebase
✅ **Maintainability** - Clear separation of concerns
✅ **Testability** - Isolated slices, services, and components
✅ **Reusability** - Centralized UI components and utilities
✅ **Type Safety** - Full TypeScript with strict mode
✅ **Performance** - Redux caching + Apollo client-side cache
✅ **Developer Experience** - Clear conventions and patterns
✅ **Modularity** - Features can be developed independently

---

## Environment Variables Needed

```env
VITE_API_URL=http://localhost:4000
VITE_GRAPHQL_URL=http://localhost:4000/graphql
VITE_UPLOAD_URL=http://localhost:4000/api/upload
VITE_APP_NAME=Online Examination System
VITE_ENABLE_DARK_MODE=true
```

---

**Status**: ✅ Folder structure complete and ready for implementation
**Next Action**: Create `vite.config.ts`, `tsconfig.json`, and `package.json`
