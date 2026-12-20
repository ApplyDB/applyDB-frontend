# ApplyDB frontend: backend integration guide

This document describes the frontend as it exists today so a backend developer or AI can identify the frontend files and contracts needed for an integration. It is based on the checked-in source; proposed backend endpoints are marked as decisions to make, not as existing API requirements.

## Application overview

- React 19 + TypeScript + Vite single-page application.
- React Router defines the screens; TanStack Query loads and caches feature data.
- The UI calls service interfaces in `src/services/contracts.ts`. Those interfaces are the frontend's main API contract.
- Most data still uses localStorage-backed mock services. Authentication has an HTTP implementation, but the service switch currently selects HTTP for authentication only.
- No backend server or API schema is included in this repository.

## Repository structure

```text
applyDB-frontend/
├── public/
│   └── favicon.svg
├── src/
│   ├── App.tsx
│   ├── main.tsx
│   ├── index.css
│   ├── components/
│   │   ├── forms/
│   │   ├── layout/
│   │   ├── navigation/
│   │   └── ui/
│   ├── features/
│   │   ├── applications/
│   │   ├── auth/
│   │   ├── dashboard/
│   │   ├── settings/
│   │   └── templates/
│   ├── hooks/
│   ├── lib/
│   ├── mocks/
│   ├── routes/
│   ├── services/
│   │   ├── api/
│   │   └── mock/
│   └── types/
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## Where backend integration belongs

Start with these files:

1. **`src/types/index.ts`** — frontend entities and request DTOs. Compare the backend JSON shapes against these types.
2. **`src/services/contracts.ts`** — required operations and input/output types for authentication, applications, templates, and user/dashboard data.
3. **`src/services/api/http.ts`** — shared HTTP behavior: base URL, JSON requests, bearer token, refresh-cookie flow, and API error mapping.
4. **`src/services/api/authService.ts`** — the only feature service currently implemented against HTTP.
5. **`src/services/index.ts`** — service selection/export point. Applications, templates, and user services currently remain mocks even when `VITE_API_URL` is set.
6. **`src/lib/config.ts`** — reads `VITE_API_URL`; a non-empty value sets `USE_API`.
7. **`src/hooks/queries.ts`** — query and mutation wrappers consumed by feature pages. Keep cache invalidation and error handling compatible when adding live services.

Feature page components generally should not make `fetch` calls directly. Implement the existing service contracts, then switch the exports in `src/services/index.ts`.

## Frontend domain model

The canonical TypeScript definitions are in `src/types/index.ts`.

- **User:** `id`, `name`, `email`, optional `avatarUrl`.
- **Template:** `id`, `ownerId`, `name`, `description`, `fields`, `createdAt`, `updatedAt`.
- **TemplateField:** a stable `id`, `name`, `type`, `required`, optional `placeholder`, and type-specific constraints/options. Supported types: `TEXT`, `TEXTAREA`, `NUMBER`, `DATE`, `BOOLEAN`, `SELECT`, `MULTI_SELECT`, `URL`, and `FILE`.
- **SelectOption:** `id` and `label`. Selected values are stored using option IDs, not labels.
- **Application:** `id`, `ownerId`, sequential display `index`, company, position, applied date, status, notes, `schema`, `data`, and timestamps.
- **ApplicationSchemaSnapshot:** keeps the source `templateId` and `templateName`, capture timestamp, and a copy of the template fields. Existing applications therefore retain their field structure when a template is later edited or deleted.
- **ApplicationData:** a record keyed by field ID. Values may be strings, numbers, booleans, string arrays, file metadata, or null. A file currently has `id`, `name`, `size`, `mimeType`, and `url`; the mock stores a data URL.
- **Application statuses:** `Applied`, `Assessment`, `Interview`, `Offer`, `Rejected`.
- **Activity / Notification:** owner-scoped records with timestamps; notifications also have a read flag.
- **DashboardStats:** totals, in-progress and offer counts, and counts for every application status.

Dates and timestamps are represented as strings. `appliedDate` is used as a date value; created/updated/activity timestamps are ISO strings in the mocks.

## Service contract and operations

The detailed TypeScript signatures are in `src/services/contracts.ts`; DTO shapes are in `src/types/index.ts`.

| Service | Operations used by the frontend |
| --- | --- |
| `AuthService` | `getCurrentUser`, `login`, `register`, `requestPasswordReset`, `logout` |
| `ApplicationService` | `getAll`, `getById`, `create`, `update`, `delete` |
| `TemplateService` | `getAll`, `getById`, `create`, `update`, `duplicate`, `delete` |
| `UserService` | `updateProfile`, `changePassword`, `getDashboardStats`, `getActivity`, `getNotifications`, `markNotificationsRead` |

Important behavior visible in the mocks:

- Every data operation is scoped to the current user; records have an `ownerId`.
- Application creation takes a `templateId` and field data. The service snapshots the template's current fields into the new application.
- Application updates can include replacement `fields` as well as `data`; values are reconciled against the fields that remain.
- Duplicating a template makes new IDs for its fields. Editing or deleting a template does not update existing application snapshots.
- Dashboard stats can be computed from applications and templates, but the current frontend contract requests them from `UserService`.
- Application list search, status filtering, sorting, and pagination currently happen in the browser (`src/features/applications/ApplicationsPage.tsx`). The list service takes no filter or paging arguments.
- The mock generates activity records for changes and deletes related notifications when an application is removed. Decide whether these behaviors belong in the backend, frontend, or both.
- File values are presently encoded in mock storage as data URLs and limited to 1 MB per the README. A real upload/storage API and a hosted URL/ID format need agreement.

## Existing HTTP behavior and partial auth API

`src/services/api/http.ts` and `src/services/api/authService.ts` already make these backend assumptions:

| Operation | Current request/expectation |
| --- | --- |
| Refresh session | `POST /api/v1/auth/refresh`, `credentials: include`; successful JSON contains `{ "accessToken": "..." }` |
| Login | `POST /api/v1/auth/login` with `{ email, password }`, no bearer auth; JSON contains `{ "accessToken": "..." }` |
| Register | `POST /api/v1/auth/register` with `{ name, email, password }`; frontend then calls login |
| Current user | `GET /api/v1/users/me`; JSON contains `{ id, name, email }` |
| Logout | `POST /api/v1/auth/logout`, with credentials included |
| Google sign-in URL | `/oauth2/authorization/google` appended to `VITE_API_URL` |

Token handling currently expects the access token in the response and keeps it in memory. The refresh token is expected to be an HttpOnly cookie. API calls include credentials; authenticated calls add `Authorization: Bearer <accessToken>`. A 401 triggers one shared refresh attempt and retries the original request once if refresh succeeds.

The HTTP client expects errors in a Problem-Details-like shape: optional `detail` and optional `errors` array, where each error has `field` and `message`. It maps these to `ApiError` (`status`, `message`, `fieldErrors`). A `204` response is treated as an empty result.

These are current frontend assumptions, not a complete or confirmed backend specification:

- Password reset has no HTTP implementation or endpoint yet.
- Google OAuth completion is handled by `src/features/auth/OAuthSuccessPage.tsx`; confirm redirect/cookie/token behavior with the backend.
- Application, template, profile, password-change, dashboard, activity, and notification API implementations do not exist yet.
- Auth service registration assumes registration does not automatically log the user in, since the frontend immediately logs in after registration.
- `getCurrentUser()` tries refresh on page load. Refresh failure means the frontend treats the user as signed out.

## File-by-file source guide

### Application entry and routing

| File | Responsibility |
| --- | --- |
| `src/main.tsx` | Mounts the React application and global stylesheet. |
| `src/App.tsx` | Sets up React Query, toast/confirmation providers, auth provider, and router. |
| `src/routes/router.tsx` | Maps URL paths to auth and application screens. |
| `src/index.css` | Global styles and design tokens. |

### Domain, helpers, hooks, and seed data

| File | Responsibility |
| --- | --- |
| `src/types/index.ts` | Domain interfaces, statuses, service DTO types, and field value types. |
| `src/hooks/queries.ts` | React Query hooks for applications, templates, dashboard, activity, notifications, and mutation feedback/cache refresh. |
| `src/hooks/useUnsavedGuard.ts` | Warns when leaving a dirty form. |
| `src/lib/authEvents.ts` | Shared session-expired event name used by HTTP auth and `AuthContext`. |
| `src/lib/config.ts` | Reads API URL and determines whether API mode is enabled. |
| `src/lib/fields.ts` | Builds dynamic-field validation and reconciles application values with fields. |
| `src/lib/utils.ts` | Shared formatting, IDs, and UI/error utility functions. |
| `src/mocks/applications.ts` | Seed application records and activity. |
| `src/mocks/notifications.ts` | Seed notifications. |
| `src/mocks/templates.ts` | Seed templates and dynamic fields. |
| `src/mocks/users.ts` | Seed users for the demo. |

### Service layer

| File | Responsibility |
| --- | --- |
| `src/services/contracts.ts` | Service interfaces that UI code depends on. |
| `src/services/index.ts` | Exports active services; currently only auth switches to HTTP in API mode. |
| `src/services/api/README.md` | Notes that API contracts/endpoints beyond existing implementation are not assumed. |
| `src/services/api/http.ts` | Shared fetch wrapper, token refresh, credentials, bearer header, and `ApiError` mapping. |
| `src/services/api/authService.ts` | HTTP implementation of the authentication contract with the endpoint assumptions above. |
| `src/services/mock/storage.ts` | localStorage database/session, seed initialization, mock latency, ownership checks, and activity helper. |
| `src/services/mock/auth.service.ts` | Demo login, registration, session, password reset stub, and logout. |
| `src/services/mock/application.service.ts` | Mock application CRUD, template snapshot creation, field reconciliation, and activity. |
| `src/services/mock/template.service.ts` | Mock template CRUD and duplication with new field IDs. |
| `src/services/mock/user.service.ts` | Mock profile/password updates, dashboard stats, activity, and notifications. |

### Screens by feature

| File | Responsibility |
| --- | --- |
| `src/features/auth/AuthContext.tsx` | Provides current user, startup session check, login/register/logout actions, and session-expired handling. |
| `src/features/auth/AuthPages.tsx` | Login, registration, and password-reset forms. |
| `src/features/auth/OAuthSuccessPage.tsx` | Frontend route used after OAuth sign-in. |
| `src/features/dashboard/DashboardPage.tsx` | Dashboard stats, activity, and notifications display. |
| `src/features/applications/ApplicationsPage.tsx` | Application list, browser-side search/filter/sort/pagination, and delete action. |
| `src/features/applications/NewApplicationPage.tsx` | Selects a template and starts application creation. |
| `src/features/applications/ApplicationDetailsPage.tsx` | Displays/edits an application and its saved schema snapshot. |
| `src/features/applications/ApplicationForm.tsx` | Validates and submits core application fields and dynamic field data. |
| `src/features/templates/TemplatesPage.tsx` | Template list and template actions. |
| `src/features/templates/TemplateEditorPage.tsx` | Creates or edits a template and its fields. |
| `src/features/templates/useTemplateActions.ts` | Shared template mutation/action logic. |
| `src/features/settings/SettingsPage.tsx` | Profile, password, and demo-tool settings. Demo tools currently interact with mock storage directly. |

### Shared components

| File | Responsibility |
| --- | --- |
| `src/components/forms/DynamicInput.tsx` | Renders an input control based on a dynamic template field type. |
| `src/components/forms/FieldBuilder.tsx` | UI for configuring dynamic template fields. |
| `src/components/forms/FileInput.tsx` | Mock file selection and file value handling. |
| `src/components/layout/AppLayout.tsx` | Authenticated application shell/layout. |
| `src/components/navigation/GlobalSearch.tsx` | Global application search UI. |
| `src/components/navigation/Logo.tsx` | Brand/logo component. |
| `src/components/navigation/Sidebar.tsx` | Main navigation and account-related navigation. |
| `src/components/ui/button.tsx` | Shared button primitive. |
| `src/components/ui/dialog.tsx` | Dialog and confirmation provider/components. |
| `src/components/ui/input.tsx` | Shared form input, select, textarea, and field components. |
| `src/components/ui/menu.tsx` | Shared menu primitives. |
| `src/components/ui/misc.tsx` | Shared page headers, states, badges, and supporting UI. |
| `src/components/ui/toast.tsx` | Toast notifications/provider. |

## Suggested backend handoff checklist

Ask the backend team to confirm/provide:

1. API base URL and environment setup for `VITE_API_URL`.
2. Authentication lifecycle, cookie attributes, CORS/credentials policy, token response shape, OAuth callback behavior, and whether registration creates a session.
3. API routes, methods, request/response JSON, pagination/filter strategy, and status/error codes for every service operation in the contract table.
4. Ownership/authorization rules and whether the backend enforces all user scoping and validation.
5. Template field validation rules and the persistence strategy for application schema snapshots.
6. File upload limits, allowed file types, upload/download endpoints, and the returned file object shape.
7. Activity and notification creation/read semantics, including whether these are server-generated.
8. Whether the backend returns the frontend's current entity shapes or needs explicit DTO-to-UI mapping.

Once these decisions are confirmed, the frontend files most likely to change are `src/types/index.ts` (if shapes differ), new implementations under `src/services/api/`, `src/services/api/http.ts` (if auth/error behavior differs), and `src/services/index.ts` (to activate those implementations). Feature screens should usually remain unchanged if the service contracts are preserved.

## Local development and verification

```sh
npm install
npm run dev
npm run build
```

The build runs TypeScript checking followed by the production Vite build. With no `VITE_API_URL`, the app uses mock services. Setting it enables the existing HTTP auth service only; it does not yet switch application, template, or user data to the backend.
