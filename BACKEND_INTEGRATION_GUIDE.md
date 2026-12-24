# ApplyDB frontend: backend integration guide

How the frontend works today and how it connects to the ApplyDB backend. The backend side is documented in the backend repository (`README.md`, `SECURITY.md`, `auth.md`, `user.md`, `template.md`, `application.md`, `file.md`, `dashboard.md`).

## Overview

- React 19, TypeScript, Vite single-page application.
- React Router defines the screens; TanStack Query loads and caches data.
- The UI calls the interfaces in `src/services/contracts.ts`.
- Every service has an HTTP implementation (`src/services/api`) and a mock (`src/services/mock`). `src/services/index.ts` picks HTTP when `VITE_API_URL` is set.

## Where integration belongs

1. `src/types/index.ts`: entities and DTOs. The backend returns exactly these shapes.
2. `src/services/contracts.ts`: operations and their types.
3. `src/services/api/http.ts`: base URL, JSON and multipart, bearer token, refresh flow, error mapping.
4. `src/services/api/*.ts`: one implementation per service.
5. `src/services/index.ts`: the switch between HTTP and mock.
6. `src/lib/config.ts`: reads `VITE_API_URL` and sets `USE_API`.
7. `src/hooks/queries.ts`: query hooks and `useSave`, which refreshes cached data after a change.

Pages do not call `fetch` for the API. They use the services.

## Domain model

- **User:** `id`, `name`, `email`, optional `avatarUrl` and `hasPassword`. `hasPassword` is false for Google-only accounts; the mock leaves it out.
- **UpdateProfileDto:** `name`, `email`, optional `avatarUrl` and `currentPassword` (needed when the email changes).
- **Template:** `id`, `ownerId`, `name`, `description`, `fields`, timestamps. The backend also sends `defaultTemplate` and `version`, which the UI ignores.
- **TemplateField:** stable `id`, `name`, `type`, `required`, optional `placeholder` and type settings. Types: `TEXT`, `TEXTAREA`, `NUMBER`, `DATE`, `BOOLEAN`, `SELECT`, `MULTI_SELECT`, `URL`, `FILE`.
- **SelectOption:** `id`, `label`. Values store option IDs.
- **Application:** `id`, `ownerId`, `index`, company, position, applied date, status, notes, `schema`, `data`, timestamps.
- **ApplicationSchemaSnapshot:** `templateId`, `templateName`, capture time and a copy of the fields.
- **ApplicationData:** keyed by field ID. The backend returns every field, with `''`, `false`, `[]` or `null` when empty.
- **ApplicationFile:** `id`, `name`, `size`, `mimeType`, `url`.
- **ApplicationSearchParams:** optional `q`, `company`, `status` (list), `date`, `from`, `to`, `sort`, `dir`, `page`, `size`.
- **ApplicationPage:** `items`, `page`, `size`, `total`, `totalPages`.
- **Statuses:** `Applied`, `Assessment`, `Interview`, `Offer`, `Rejected`.
- **DashboardStats:** totals, in-progress and offer counts, counts per status.
- **Activity, Notification:** unused.

`appliedDate` is `yyyy-MM-dd`; timestamps are ISO strings.

## Service operations

| Service | Operations |
|---|---|
| `AuthService` | `getCurrentUser`, `login`, `register`, `requestPasswordReset`, `logout` |
| `ApplicationService` | `search`, `getById`, `create`, `update`, `delete` |
| `TemplateService` | `getAll`, `getById`, `create`, `update`, `duplicate`, `delete` |
| `UserService` | `updateProfile`, `changePassword`, `getDashboardStats` |
| `FileService` | `upload`, `maxBytes` |

## Backend behavior

- Data is scoped to the signed-in user. Missing records and other users' records return 404.
- Creating an application copies the template's name and fields into its snapshot.
- `PATCH` leaves missing properties unchanged and can replace `fields`.
- The backend validates every value and enforces template limits.
- The application `index` is never reused.
- Editing or deleting a template does not change existing applications.
- Deleting an application removes it and its files.
- Applications are searched, filtered, sorted and paged on the server.

## Application search

- `useApplicationSearch(params, enabled)` calls `search`. The query key is `['applications', 'search', params]`, and the previous page stays visible while the next one loads.
- **Applications page:** filters live in the page URL, 8 rows per page. Changing a filter returns to page 1. Typing is debounced with `useDebounce`.
- **Dates:** "On a date" sends `date`; "Date range" sends `from` and `to`. An invalid range is not sent.
- **Status tabs:** "In progress" sends `Applied`, `Assessment` and `Interview`. Tab counts come from the dashboard statistics and ignore the other filters.
- **Dashboard:** recent applications are `sort=appliedDate`, `dir=desc`, `size=5`.
- **Global search:** asks for 8 applications, highest index first. Templates are filtered in the browser.
- **Breadcrumbs:** load the one application with `useApplication`.
- The mock follows the same rules.

## What stays in the frontend

- Duplicating a template.
- Template search.
- Form validation with zod, repeated by the backend.
- File and picture size checks, repeated by the backend.

## HTTP requests

| Area | Operation | Request |
|---|---|---|
| Auth | Refresh | `POST /api/v1/auth/refresh`, cookie only |
| Auth | Login | `POST /api/v1/auth/login` `{ email, password }` |
| Auth | Register | `POST /api/v1/auth/register` `{ name, email, password }`, then login |
| Auth | Logout | `POST /api/v1/auth/logout` |
| Auth | Google | `/oauth2/authorization/google` on `VITE_API_URL` |
| Auth | Change email | `PUT /api/v1/auth/email` `{ email, currentPassword }` |
| Auth | Change password | `PUT /api/v1/auth/password` `{ currentPassword, newPassword }` |
| User | Current user | `GET /api/v1/users/me` |
| User | Change name | `PATCH /api/v1/users/me` `{ name }` |
| User | Upload picture | `PUT /api/v1/users/me/picture`, multipart, field `file` |
| User | Remove picture | `DELETE /api/v1/users/me/picture` |
| Templates | List, get | `GET /api/v1/templates`, `/{id}` |
| Templates | Create, replace | `POST /api/v1/templates`, `PUT /{id}` |
| Templates | Delete | `DELETE /api/v1/templates/{id}` |
| Applications | Search | `GET /api/v1/applications?q=&company=&status=&date=&from=&to=&sort=&dir=&page=&size=` (empty values are left out) |
| Applications | Get | `GET /api/v1/applications/{id}` |
| Applications | Create, update | `POST /api/v1/applications`, `PATCH /{id}` |
| Applications | Delete | `DELETE /api/v1/applications/{id}` |
| Dashboard | Statistics | `GET /api/v1/dashboard/stats` |
| Files | Upload | `POST /api/v1/files`, multipart, field `file` |

The access token stays in memory. The refresh token is an HttpOnly cookie. A 401 triggers one shared refresh and one retry. A failed refresh signs the user out.

Errors use `detail` and an optional `errors` list of `{ field, message }`, mapped to `ApiError`. `204` is an empty result. A network failure has status `0`.

## Profile and password

- `updateProfile` compares the form with `GET /users/me` and sends only what changed: email, then name, then picture. These are separate requests, so a later failure leaves earlier changes saved.
- A newly picked picture is a data URL in the form. The service turns it into a file and uploads it. An empty `avatarUrl` removes the current picture.
- A wrong current password returns 400, not 401, so it does not trigger a refresh.
- `MAX_PICTURE_BYTES` in `SettingsPage.tsx` must match `app.profile-picture.max-size`.
- Google accounts see a read-only email and no password section.
- The mock does not ask for a current password when the email changes.

## Files

- A file uploads as soon as it is picked (`FileInput.tsx`).
- Saving sends the file object; the backend reads only `id`.
- Signed links work for about 30 minutes and are refreshed by refetching.
- Allowed: PDF, DOC, DOCX, TXT, PNG, JPG, JPEG, WEBP, up to 5 MB (mock: 1 MB).
- `MAX_BYTES` in `api/fileService.ts` must match `app.files.max-size`.

## Not integrated yet

- **Password reset:** no HTTP implementation or endpoint.
- **Demo tools** in Settings affect only mock storage.

## Removed from the UI

The notification bell, the recent activity section, and their service methods and hooks. The `Activity` and `Notification` types, seed data and mock database fields remain unused.

## Source guide

| Path | Responsibility |
|---|---|
| `src/main.tsx`, `App.tsx` | Mounting and providers |
| `src/routes/router.tsx` | Routes |
| `src/index.css` | Global styles |
| `src/types/index.ts` | Domain and DTO types |
| `src/hooks/queries.ts` | Query hooks and `useSave` |
| `src/hooks/useDebounce.ts` | Delays search input |
| `src/hooks/useUnsavedGuard.ts` | Warns on leaving a dirty form |
| `src/lib/` | Config, auth events, field validation, utilities |
| `src/mocks/` | Seed data |
| `src/services/contracts.ts`, `index.ts` | Interfaces and the switch |
| `src/services/api/` | `http.ts` and the `auth`, `template`, `application`, `user`, `file` services |
| `src/services/mock/` | `storage.ts` and the mock services |
| `src/features/auth/` | Auth context, login and register pages, OAuth success |
| `src/features/dashboard/` | Dashboard |
| `src/features/applications/` | List, create, details and form |
| `src/features/templates/` | List, editor and actions |
| `src/features/settings/SettingsPage.tsx` | Profile, picture, password, demo tools, logout |
| `src/components/forms/` | Dynamic input, field builder, file input |
| `src/components/layout/`, `navigation/` | App shell, sidebar, search, logo |
| `src/components/ui/` | Shared UI primitives, including `Avatar` in `misc.tsx` |

## Adding a backend-connected service

1. Build and test the backend endpoints.
2. Add `src/services/api/<feature>Service.ts` implementing the contract.
3. Switch the export in `src/services/index.ts`.
4. If shapes differ from `src/types/index.ts`, change the backend first.
5. Test in the browser and check the Network tab.

## Local development

```sh
npm install
npm run dev
npm run build
```

Restart the dev server after changing `VITE_API_URL`. The backend's `FRONTEND_URL` must match the dev server address.