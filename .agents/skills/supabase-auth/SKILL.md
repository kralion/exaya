---
name: supabase-auth

description: Standard authentication and application session architecture for React applications using Supabase, Zustand, and TanStack Router.
---

# Supabase Auth & Application Session

## 1. Core Principle

Use Supabase Auth for authentication and a dedicated RPC to retrieve all application-specific user data immediately after authentication.

The goal is to have a centralized application session containing everything the frontend needs.

Supabase Auth provides:

- Authenticated user ID.
- Email and authentication metadata.
- JWT session.
- Token refresh and session persistence.

The application RPC provides:

- User profile information.
- Personal or business-related information.
- Tenant information, when applicable.
- Assigned projects, when applicable.
- Any other application-specific data.

Not every application requires the same data. Keep the architecture generic and let each application's RPC define its own response.

## 2. Architecture

| Component       | Responsibility                                     |
| --------------- | -------------------------------------------------- |
| Supabase Auth   | Authentication and JWT session                     |
| PostgreSQL RPC  | Retrieve application-specific user data            |
| Zustand         | Store the application session                      |
| Auth Lifecycle  | Synchronize Supabase events with application state |
| useAuth         | Expose session data to React components            |
| TanStack Router | Protected routes and redirects                     |

## 3. Required Files

Use the following structure as a reference. Adapt it to existing project conventions.

```
src/
├── lib/
│   └── supabase.ts
├── store/
│   └── auth.ts
├── hooks/
│   └── useAuth.ts
├── auth/
│   ├── auth.types.ts
│   └── auth-lifecycle.ts
└── routes/
```

### `lib/supabase.ts`

Initialize the Supabase client.

Supabase must own session persistence and token refresh.

### `store/auth.ts`

Centralized Zustand store for application authentication state.

Store:

- Supabase authenticated user/session information.
- Application user data returned by the RPC.
- Any additional application-specific data returned by the RPC.
- Authentication and initialization status.
- Initialization errors.

Example:

```
interface AuthState {
  session: Session | null;
  user: AppUser | null;
  tenant?: Tenant | null;
  projects?: Project[];
  isLoading: boolean;
  error: string | null;
}
```

The actual application data types must match the RPC response.

This store is the single source of truth for frontend authentication and application session data.

### `hooks/useAuth.ts`

Provide a convenient React interface to consume the Zustand store.

Example:

```
const {
  session,
  user,
  tenant,
  projects,
  isLoading,
  error,
  signOut,
} = useAuth();
```

Components must not independently fetch data that is already included in the application session.

### `auth/auth.types.ts`

Define TypeScript types for the RPC response and authentication state.

Prefer generated Supabase database types and strongly typed RPC responses.

### `auth/auth-lifecycle.ts`

Handle Supabase authentication events and coordinate application session initialization.

Keep authentication event handling separate from application data retrieval.

## 4. Authentication Flow

When a user authenticates:

1. Supabase Auth establishes the session.
2. The auth lifecycle detects the authenticated user.
3. Execute the application's initialization RPC.
4. The RPC identifies the user using `auth.uid()`.
5. Retrieve all necessary application-specific data.
6. Store the returned data in `store/auth.ts`.
7. Mark the application session as authenticated.
8. Allow access to protected application routes.

The RPC should execute automatically after authentication, not from individual components.

On application reload:

- Restore the existing Supabase session.
- Execute the initialization RPC.
- Restore the application session.

On sign-out:

- Sign out through Supabase Auth.
- Clear the Zustand application session.

## 5. RPC Requirements

Each application may define its own initialization RPC.

Example:

`initialize_session()`

The RPC must:

- Identify the authenticated user using `auth.uid()`.
- Retrieve the application user profile.
- Return all data required by the application.
- Include optional application-specific entities when needed.
- Validate access to any returned tenant or related data.
- Return a predictable response structure.

Do not pass a client-provided user ID as the source of authorization.

Keep the RPC response strongly typed.

Avoid multiple initialization requests when one RPC can efficiently return the required data.

## 6. Session Lifecycle Rules

- Supabase Auth is the source of truth for authentication.
- Zustand is the source of truth for frontend application session data.
- Initialize application data once when establishing or restoring a session.
- Do not reload application data on ordinary route navigation.
- Do not reload application data on TOKEN_REFRESHED.
- Avoid duplicate RPC calls for the same authentication event.
- Clear application state on SIGNED_OUT.
- Support explicit application session refresh when needed.
- Protect against stale initialization requests overwriting newer sessions.
- Do not perform awaited Supabase operations inside onAuthStateChange callbacks.

Use an explicit authentication status to distinguish initialization, unauthenticated, loading, authenticated, and error states.

## 7. Security

- Never expose the Supabase service-role key in frontend code.
- Never trust client-provided user IDs or authorization data.
- Use auth.uid() inside PostgreSQL to identify the authenticated user.
- Treat frontend session data as a representation of authorization, never as the security boundary.

## 8. Implementation Guidelines

- Keep the architecture generic and reusable.
- Let each application's RPC define its own application context.
- Avoid hardcoding tenant, project, company, or other entities into the shared auth architecture.
- Keep all authenticated application data centralized in store/auth.ts.
- Components should consume data through useAuth().
- Avoid redundant requests and duplicated state.
- Avoid unnecessary authentication libraries and abstractions.
- Follow existing project conventions before creating new files or folders.
