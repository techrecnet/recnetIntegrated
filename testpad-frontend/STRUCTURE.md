# Frontend Structure Complete

## Project Setup

```
frontend/
├── public/
│   ├── favicon.ico
│   └── index.html
├── src/
│   ├── app/
│   │   ├── store.ts                 # Redux store configuration
│   │   ├── apollo.ts                # Apollo GraphQL client
│   │   └── hooks.ts                 # Custom React hooks (useAppDispatch, useAppSelector, etc.)
│   │
│   ├── config/
│   │   └── app.config.ts            # Centralized app configuration (API, pagination, features, etc.)
│   │
│   ├── layouts/
│   │   ├── AuthLayout/              # Login/Register layout
│   │   ├── AdminLayout/             # Admin dashboard layout with sidebar
│   │   └── StudentLayout/           # Student dashboard layout with sidebar
│   │
│   ├── pages/
│   │   ├── auth/
│   │   │   ├── Login.tsx
│   │   │   ├── ForgotPassword.tsx
│   │   │   └── ResetPassword.tsx
│   │   ├── admin/
│   │   │   ├── Dashboard.tsx
│   │   │   ├── Users.tsx
│   │   │   ├── Batches.tsx
│   │   │   ├── Questions.tsx
│   │   │   ├── TestBuilder.tsx       # Multi-step wizard
│   │   │   ├── Tests.tsx
│   │   │   ├── LiveMonitor.tsx
│   │   │   ├── Reports.tsx
│   │   │   └── Settings.tsx
│   │   └── student/
│   │       ├── Dashboard.tsx
│   │       ├── ScheduledTests.tsx
│   │       ├── AttemptTest.tsx       # Fullscreen test interface
│   │       ├── Result.tsx
│   │       ├── History.tsx
│   │       └── Profile.tsx
│   │
│   ├── components/
│   │   ├── ui/                       # Reusable UI components
│   │   │   ├── Table.tsx
│   │   │   ├── Modal.tsx
│   │   │   ├── ConfirmDialog.tsx
│   │   │   ├── FormInput.tsx
│   │   │   ├── Select.tsx
│   │   │   ├── DatePicker.tsx
│   │   │   ├── FileUpload.tsx
│   │   │   ├── Loader.tsx
│   │   │   ├── Toast.tsx
│   │   │   ├── Card.tsx
│   │   │   ├── StatBox.tsx
│   │   │   ├── Pagination.tsx
│   │   │   ├── Badge.tsx
│   │   │   ├── Button.tsx
│   │   │   ├── Sidebar.tsx
│   │   │   └── Navbar.tsx
│   │   │
│   │   └── common/                   # Common components
│   │       ├── Header.tsx
│   │       ├── Footer.tsx
│   │       └── Breadcrumbs.tsx
│   │
│   ├── features/                     # Feature-based modules
│   │   ├── auth/
│   │   │   ├── components/
│   │   │   ├── pages/
│   │   │   ├── services/
│   │   │   ├── slice.ts
│   │   │   ├── types.ts
│   │   │   └── validation.ts
│   │   ├── users/
│   │   │   ├── components/
│   │   │   ├── pages/
│   │   │   ├── services/
│   │   │   ├── slice.ts
│   │   │   ├── types.ts
│   │   │   └── validation.ts
│   │   ├── batches/
│   │   │   ├── components/
│   │   │   ├── pages/
│   │   │   ├── services/
│   │   │   ├── slice.ts
│   │   │   ├── types.ts
│   │   │   └── validation.ts
│   │   ├── questions/
│   │   │   ├── components/
│   │   │   ├── pages/
│   │   │   ├── services/
│   │   │   ├── slice.ts
│   │   │   ├── types.ts
│   │   │   └── validation.ts
│   │   ├── tests/
│   │   │   ├── components/
│   │   │   ├── pages/
│   │   │   ├── services/
│   │   │   ├── slice.ts
│   │   │   ├── types.ts
│   │   │   └── validation.ts
│   │   ├── reports/
│   │   │   ├── components/
│   │   │   ├── pages/
│   │   │   ├── services/
│   │   │   ├── slice.ts
│   │   │   ├── types.ts
│   │   │   └── validation.ts
│   │   └── student/
│   │       ├── components/
│   │       ├── pages/
│   │       ├── services/
│   │       ├── slice.ts
│   │       ├── types.ts
│   │       └── validation.ts
│   │
│   ├── services/
│   │   ├── api.service.ts            # Axios configuration
│   │   ├── graphql.service.ts        # GraphQL helpers
│   │   ├── storage.service.ts        # Local/session storage
│   │   ├── notification.service.ts   # Toast/alert service
│   │   ├── validators.ts
│   │   ├── formatters.ts
│   │   ├── parsers.ts
│   │   └── constants.ts
│   │
│   ├── routes/
│   │   ├── index.tsx                 # Route configuration
│   │   └── protectedRoute.tsx        # RBAC protected routes
│   │
│   ├── types/
│   │   ├── api.types.ts
│   │   ├── common.types.ts
│   │   ├── graphql.types.ts
│   │   └── ui.types.ts
│   │
│   ├── utils/
│   │   ├── formatters.ts
│   │   ├── validators.ts
│   │   ├── parsers.ts
│   │   ├── constants.ts
│   │   ├── errors.ts
│   │   ├── helpers.ts
│   │   ├── storage.ts
│   │   ├── array.ts
│   │   └── object.ts
│   │
│   ├── App.tsx                       # Main app component
│   ├── main.tsx                      # Vite entry point
│   └── index.css                     # Global styles
│
├── .env.example                      # Environment variables example
├── .env.local                        # Local environment variables (not committed)
├── .gitignore
├── index.html                        # HTML template
├── package.json
├── tsconfig.json                     # TypeScript configuration
├── vite.config.ts                    # Vite configuration
├── tailwind.config.js                # Tailwind CSS configuration
└── postcss.config.js                 # PostCSS configuration
```

## Feature Structure Example (Auth)

```
src/features/auth/
├── components/
│   ├── LoginForm.tsx
│   ├── ForgotPasswordForm.tsx
│   └── ResetPasswordForm.tsx
├── pages/
│   ├── Login.tsx
│   ├── ForgotPassword.tsx
│   └── ResetPassword.tsx
├── services/
│   ├── auth.service.ts
│   └── auth.graphql.ts
├── slice.ts                         # Redux slice
├── types.ts                         # TypeScript types
└── validation.ts                    # Yup validation schemas
```

## Key Characteristics

✅ **Centralized Configuration**: All app settings in `src/config/app.config.ts`
✅ **Feature-Based Architecture**: Each domain (auth, users, tests) is self-contained
✅ **Redux + Apollo**: Redux for UI/auth state, Apollo for GraphQL data
✅ **Type Safety**: Full TypeScript with strict mode
✅ **Reusable Components**: All common UI components in `src/components/ui/`
✅ **RBAC**: Protected routes with role-based access control
✅ **Validation**: Yup schemas for all forms
✅ **Dark Mode Ready**: Tailwind CSS with dark mode support
✅ **Responsive**: Mobile-first design with Tailwind
✅ **Modular Services**: Separation of concerns (API, GraphQL, storage, notifications)

## Next Steps

1. Create `vite.config.ts` with alias configuration
2. Create `tsconfig.json` with path aliases
3. Create `package.json` with all dependencies
4. Create `.env.example` with required variables
5. Implement layout components
6. Implement reusable UI components
7. Implement feature pages and components
8. Implement services and GraphQL queries/mutations
9. Implement routing and RBAC
10. Add styling with Tailwind CSS
