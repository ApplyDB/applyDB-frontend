# ApplyDB frontend: backend integration guide

This document describes the frontend as it exists today and how it is connected to the ApplyDB backend. It is based on the checked-in source. The backend side is documented in the backend repository (`README.md`, `application.md`, `file.md`, `template.md`, `dashboard.md`, `SECURITY.md`).

## Application overview

- React 19 + TypeScript + Vite single-page application.
- React Router defines the screens; TanStack Query loads and caches feature data.
- The UI calls service interfaces in `src/services/contracts.ts`. Those interfaces are the frontend's main API contract.
- Every service has two implementations: an HTTP one in `src/services/api` and a localStorage-backed mock in `src/services/mock`. When `VITE_API_URL` is set, `src/services/index.ts` selects the HTTP implementations. When it is not set, the whole app runs on the mocks.
- With `VITE_API_URL` set, authentication, templates, applications, dashboard statistics and file uploads use the backend. Profile editing and password change do not (see "Not integrated yet").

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

1. **`src/types/index.ts`**: frontend entities and request DTOs. The backend returns exactly these shapes.
2. **`src/services/contracts.ts`**: required operations and input/output types for authentication, applications, templates, user data and files.
3. **`src/services/api/http.ts`**: shared HTTP behavior: base URL, JSON and multipart requests, bearer token, refresh-cookie flow, and API error mapping.
4. **`src/services/api/*.ts`**: one HTTP implementation per service (`authService`, `templateService`, `applicationService`, `userService`, `fileService`).
5. **`src/services/index.ts`**: the single switch between HTTP and mock implementations.
6. **`src/lib/config.ts`**: reads `VITE_API_URL`; a non-empty value sets `USE_API`.
7. **`src/hooks/queries.ts`**: query and mutation wrappers consumed by feature pages. `useSave` invalidates all cached data after a successful change.

Feature page components should not make `fetch` calls directly. Implement the service contract, then switch the export in `src/services/index.ts`.

## Frontend domain model

The canonical TypeScript definitions are in `src/types/index.ts`.

- **User:** `id`, `name`, `email`, optional `avatarUrl`.
- **Template:** `id`, `ownerId`, `name`, `description`, `fields`, `createdAt`, `updatedAt`. The backend also sends `defaultTemplate` and `version`, which the UI ignores.
- **TemplateField:** a stable `id`, `name`, `type`, `required`, optional `placeholder`, and type-specific constraints/options. Supported types: `TEXT`, `TEXTAREA`, `NUMBER`, `DATE`, `BOOLEAN`, `SELECT`, `MULTI_SELECT`, `URL`, and `FILE`.
- **SelectOption:** `id` and `label`. Selected values are stored using option IDs, not labels.
- **Application:** `id`, `ownerId`, sequential display `index`, company, position, applied date, status, notes, `schema`, `data`, and timestamps.
- **ApplicationSchemaSnapshot:** keeps the source `templateId` and `templateName`, capture timestamp, and a copy of the template fields. Existing applications therefore retain their field structure when a template is later edited or deleted.
- **ApplicationData:** a record keyed by field ID. Values may be strings, numbers, booleans, string arrays, a file object, or null. The backend always returns every field ID of the snapshot, with `''`, `false`, `[]` or `null` for empty values.
- **ApplicationFile:** `id`, `name`, `size`, `mimeType`, `url`. With the backend, `url` is a signed link that stops working after about 30 minutes, and it is new on every response. In mock mode it is a data URL.
- **Application statuses:** `Applied`, `Assessment`, `Interview`, `Offer`, `Rejected`.
- **DashboardStats:** totals, in-progress and offer counts, and counts for every application status.
- **Activity / Notification:** these types still exist, but nothing uses them any more. See "Removed from the UI".

Dates and timestamps are represented as strings. `appliedDate` is a `yyyy-MM-dd` date; created/updated timestamps are ISO strings.

## Service contract and operations

The detailed TypeScript signatures are in `src/services/contracts.ts`; DTO shapes are in `src/types/index.ts`.

| Service | Operations used by the frontend |
| --- | --- |
| `AuthService` | `getCurrentUser`, `login`, `register`, `requestPasswordReset`, `logout` |
| `ApplicationService` | `getAll`, `getById`, `create`, `update`, `delete` |
| `TemplateService` | `getAll`, `getById`, `create`, `update`, `duplicate`, `delete` |
| `UserService` | `updateProfile`, `changePassword`, `getDashboardStats` |
| `FileService` | `upload`, and the `maxBytes` limit |

### What the backend does

- Every data operation is scoped to the signed-in user. The user ID comes from the access token, never from the request.
- Another user's records, and missing records, both return 404.
- Application creation takes a `templateId` and field data. The backend copies the template's name and fields into the application's snapshot.
- Application updates (`PATCH`) can include replacement `fields` as well as `data`. A missing property means "leave unchanged". Values are reconciled against the fields that remain.
- The backend validates every value against the snapshot (required, types, `min`/`max`, `maxLength`, option IDs, files) and enforces the template limits.
- The application `index` is handed out by the backend, and it is never reused after a delete.
- Editing or deleting a template does not change existing applications.
- Deleting an application removes it permanently, and its files are removed from storage shortly after.

### What stays in the frontend

- Duplicating a template: the frontend reads a template and creates a copy with new field IDs and "(copy)" in the name. There is no backend endpoint.
- Application list search, status filtering, sorting and pagination happen in the browser (`src/features/applications/ApplicationsPage.tsx`). The list service takes no filter or paging arguments, and the backend returns every application.
- Form validation with zod (`src/lib/fields.ts`). It gives instant feedback, but the backend repeats every rule.
- The frontend file limit (`maxBytes`) saves a pointless upload. The backend checks the size again.

## HTTP behavior

`src/services/api/http.ts` sends requests with `credentials: include`. A plain object body is sent as JSON. A `FormData` body is sent as it is, so the browser sets the multipart boundary itself.

| Area | Operation | Request |
| --- | --- | --- |
| Auth | Refresh session | `POST /api/v1/auth/refresh`, cookie only. Returns `{ "accessToken": "..." }` |
| Auth | Login | `POST /api/v1/auth/login` with `{ email, password }`, no bearer. Returns `{ "accessToken": "..." }` |
| Auth | Register | `POST /api/v1/auth/register` with `{ name, email, password }`. The frontend then calls login |
| Auth | Logout | `POST /api/v1/auth/logout` |
| Auth | Google sign-in | `/oauth2/authorization/google` appended to `VITE_API_URL` |
| User | Current user | `GET /api/v1/users/me`. Returns `{ id, name, email }` |
| Templates | List, get | `GET /api/v1/templates`, `GET /api/v1/templates/{id}` |
| Templates | Create, replace | `POST /api/v1/templates`, `PUT /api/v1/templates/{id}` with `{ name, description, fields }` |
| Templates | Delete | `DELETE /api/v1/templates/{id}` (soft delete) |
| Applications | List, get | `GET /api/v1/applications`, `GET /api/v1/applications/{id}` |
| Applications | Create | `POST /api/v1/applications` with `{ templateId, company, position, appliedDate, status, notes, data }` |
| Applications | Update | `PATCH /api/v1/applications/{id}` with any subset of `company`, `position`, `appliedDate`, `status`, `notes`, `data`, `fields` |
| Applications | Delete | `DELETE /api/v1/applications/{id}` |
| Dashboard | Statistics | `GET /api/v1/dashboard/stats` |
| Files | Upload | `POST /api/v1/files`, multipart, field `file`. Returns `{ id, name, size, mimeType, url }` |

Token handling: the access token stays in memory only. The refresh token is an HttpOnly cookie. Authenticated calls add `Authorization: Bearer <accessToken>`. A 401 triggers one shared refresh attempt and retries the original request once if refresh succeeds. `getCurrentUser()` tries a refresh on page load. A failed refresh means the frontend treats the user as signed out.

The HTTP client expects errors in a Problem-Details-like shape: optional `detail` and optional `errors` array, where each error has `field` and `message`. It maps these to `ApiError` (`status`, `message`, `fieldErrors`). A `204` response is treated as an empty result. A network failure becomes an `ApiError` with status `0`.

### Files

- A file is uploaded as soon as the user picks it (`FileInput.tsx` calls `fileService.upload`), with an "Uploading…" state. The form then holds the returned file object.
- Saving an application sends the file object as the field value. The backend reads only the `id`, and ignores the rest.
- The `url` works for about 30 minutes. A page that stays open longer shows links that no longer work until the data is refetched, which happens when the user returns to the tab.
- The preview dialog uses the link directly. It also shows an "Open in a new tab" fallback for hosted links.
- With the backend, files up to 5 MB are allowed (PDF, DOC, DOCX, TXT, PNG, JPG, JPEG, WEBP). In mock mode the limit is 1 MB and files are kept as data URLs.
- The limit in `src/services/api/fileService.ts` (`MAX_BYTES`) must stay equal to `app.files.max-size` on the backend.

## Not integrated yet

- **Profile editing and password change** (`SettingsPage.tsx`). The backend has no endpoints for them. In API mode `src/services/api/userService.ts` rejects both operations with "… is not available yet".
- **Profile pictures.** The Settings form turns a chosen picture into a data URL, and nothing stores it on the backend.
- **Password reset.** `requestPasswordReset` has no HTTP implementation or backend endpoint.
- **Demo tools** in Settings (simulated errors, reset demo data) only affect the mock storage, so they do nothing useful in API mode.

## Removed from the UI

ApplyDB is a single-user app, so there is nothing to notify a user about, and an activity feed would need its own backend table.

- The notification bell is gone from `AppLayout.tsx`.
- The "Recent activity" section is gone from `DashboardPage.tsx`.
- `getActivity`, `getNotifications` and `markNotificationsRead` are gone from `UserService`, and `useActivity` and `useNotifications` from `src/hooks/queries.ts`.
- The `Activity` and `Notification` types, `src/mocks/notifications.ts`, the activity seed data, and the matching fields in the mock database are still in the source but unused.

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
| `src/hooks/queries.ts` | React Query hooks for applications, templates and dashboard statistics, plus `useSave` for mutations with toasts and cache refresh. |
| `src/hooks/useUnsavedGuard.ts` | Warns when leaving a dirty form. |
| `src/lib/authEvents.ts` | Shared session-expired event name used by HTTP auth and `AuthContext`. |
| `src/lib/config.ts` | Reads API URL and determines whether API mode is enabled. |
| `src/lib/fields.ts` | Builds dynamic-field validation and reconciles application values with fields. |
| `src/lib/utils.ts` | Shared formatting, IDs, file helpers, and UI/error utility functions. |
| `src/mocks/applications.ts` | Seed application records (and unused activity). |
| `src/mocks/notifications.ts` | Seed notifications. Unused. |
| `src/mocks/templates.ts` | Seed templates and dynamic fields. |
| `src/mocks/users.ts` | Seed users for the demo. |

### Service layer

| File | Responsibility |
| --- | --- |
| `src/services/contracts.ts` | Service interfaces that UI code depends on. |
| `src/services/index.ts` | Chooses the HTTP or the mock implementation of every service, based on `VITE_API_URL`. |
| `src/services/api/README.md` | Notes about the HTTP layer. Check that it matches this guide. |
| `src/services/api/http.ts` | Shared fetch wrapper: JSON or multipart bodies, token refresh, credentials, bearer header, and `ApiError` mapping. |
| `src/services/api/authService.ts` | HTTP implementation of the authentication contract. |
| `src/services/api/templateService.ts` | HTTP implementation for templates. Duplicate is done in the client. |
| `src/services/api/applicationService.ts` | HTTP implementation for applications. Update is a `PATCH`. |
| `src/services/api/userService.ts` | Dashboard statistics over HTTP. Profile and password reject with "not available yet". |
| `src/services/api/fileService.ts` | Uploads a file as multipart and returns the file object. |
| `src/services/mock/storage.ts` | localStorage database/session, seed initialization, mock latency, ownership checks, and activity helper. |
| `src/services/mock/auth.service.ts` | Demo login, registration, session, password reset stub, and logout. |
| `src/services/mock/application.service.ts` | Mock application CRUD, template snapshot creation, and field reconciliation. |
| `src/services/mock/template.service.ts` | Mock template CRUD and duplication with new field IDs. |
| `src/services/mock/user.service.ts` | Mock profile/password updates and dashboard stats. |
| `src/services/mock/file.service.ts` | Mock upload: keeps the file as a data URL, 1 MB limit. |

### Screens by feature

| File | Responsibility |
| --- | --- |
| `src/features/auth/AuthContext.tsx` | Provides current user, startup session check, login/register/logout actions, and session-expired handling. |
| `src/features/auth/AuthPages.tsx` | Login, registration, and password-reset forms. |
| `src/features/auth/OAuthSuccessPage.tsx` | Frontend route used after OAuth sign-in. |
| `src/features/dashboard/DashboardPage.tsx` | Dashboard statistics, recent applications, templates and quick actions. |
| `src/features/applications/ApplicationsPage.tsx` | Application list, browser-side search/filter/sort/pagination, and delete action. |
| `src/features/applications/NewApplicationPage.tsx` | Selects a template and starts application creation. |
| `src/features/applications/ApplicationDetailsPage.tsx` | Displays/edits an application and its saved schema snapshot. |
| `src/features/applications/ApplicationForm.tsx` | Validates and submits core application fields and dynamic field data. |
| `src/features/templates/TemplatesPage.tsx` | Template list and template actions. |
| `src/features/templates/TemplateEditorPage.tsx` | Creates or edits a template and its fields. |
| `src/features/templates/useTemplateActions.ts` | Shared template mutation/action logic. |
| `src/features/settings/SettingsPage.tsx` | Profile, password, and demo-tool settings. Profile and password are not connected to the backend yet. Demo tools interact with mock storage directly. |

### Shared components

| File | Responsibility |
| --- | --- |
| `src/components/forms/DynamicInput.tsx` | Renders an input control based on a dynamic template field type. |
| `src/components/forms/FieldBuilder.tsx` | UI for configuring dynamic template fields. |
| `src/components/forms/FileInput.tsx` | File picker that uploads on selection, the file card with preview and download, and the preview frame. |
| `src/components/layout/AppLayout.tsx` | Authenticated application shell/layout with breadcrumbs, search and the account menu. |
| `src/components/navigation/GlobalSearch.tsx` | Global application search UI. |
| `src/components/navigation/Logo.tsx` | Brand/logo component. |
| `src/components/navigation/Sidebar.tsx` | Main navigation and account-related navigation. |
| `src/components/ui/button.tsx` | Shared button primitive. |
| `src/components/ui/dialog.tsx` | Dialog and confirmation provider/components. |
| `src/components/ui/input.tsx` | Shared form input, select, textarea, and field components. |
| `src/components/ui/menu.tsx` | Shared menu primitives. |
| `src/components/ui/misc.tsx` | Shared page headers, states, badges, and supporting UI. |
| `src/components/ui/toast.tsx` | Toast notifications/provider. |

## Integration status

| Area | Status |
| --- | --- |
| Authentication and Google sign-in | Backend |
| Templates | Backend |
| Applications | Backend |
| Dashboard statistics | Backend |
| File uploads | Backend |
| Profile editing, password change, profile pictures | Not built on the backend |
| Password reset | Not built on the backend |
| Notifications and activity feed | Removed (single-user app) |

## Adding a new backend-connected service

1. Build and test the backend endpoints by request.
2. Add `src/services/api/<feature>Service.ts` that implements the interface from `contracts.ts`.
3. Switch the export in `src/services/index.ts`.
4. If the backend returns a different shape from `src/types/index.ts`, change the backend first. The frontend types are the contract.
5. Test in the browser, and check the Network tab if a call fails: the status code and the response body are the most useful details.

Feature screens should usually stay unchanged if the service contract is preserved.

## Local development and verification

```sh
npm install
npm run dev
npm run build
```

The build runs TypeScript checking followed by the production Vite build.

- With no `VITE_API_URL`, the app uses the mock services only.
- With `VITE_API_URL` set (for example `http://localhost:8080`), the app uses the backend for everything listed under "Integration status". Restart `npm run dev` after changing the variable, because Vite reads environment variables only at startup.
- The backend must be running, and its `FRONTEND_URL` must match the address of the dev server (default `http://localhost:5173`), because CORS and the refresh cookie depend on it.