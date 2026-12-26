# ApplyDB — frontend

ApplyDB is a job application tracker. Instead of a messy spreadsheet, you design a template with the fields you care about, then create one record for each job you apply to.

## What you can do
- **Design templates** with your own fields.
- **Track applications** through Applied, Assessment, Interview, Offer and Rejected.
- **Search, filter and sort** your applications.
- **Attach files** such as your resume (PDF, Word, text or image, up to 5 MB).
- **See statistics** on your dashboard.

Each application keeps its own copy of the template's fields, so editing a template never changes existing applications.

## How to use it
1. Sign in or create an account.
2. Create a template.
3. Add an application from that template.
4. Update its status as you progress.

## Run the whole app (easiest)
To run the frontend, backend and database together with Docker, see [applydb-docker](https://github.com/applydb/applydb-docker).

## Run the frontend for development
    npm install
    npm run dev        # http://localhost:5173
    npm run build      # type-check and production build

### Mock mode (default)
No backend needed. Data stays in your browser's localStorage.

Demo login: `demo@applydb.dev` / `password123`

Passwords are stored in plain text here, so don't use a real one. Files are limited to 1 MB and pictures to 512 KB.

### Backend mode
Start the backend, then create `.env.local`:

    VITE_API_URL=http://localhost:8080

Restart `npm run dev`. The backend's `FRONTEND_URL` must be `http://localhost:5173`.

| Variable | Purpose |
|---|---|
| `VITE_API_URL` | Backend address |
| `VITE_GOOGLE_ONLY` | `true` hides email login and signup (used on the hosted site) |

Password reset is not built yet in backend mode.

## Project structure
| Folder | Contents |
|---|---|
| `src/features/` | Pages, grouped by feature |
| `src/components/` | UI components, layout and forms |
| `src/services/` | HTTP and mock implementations |
| `src/types/` | Data models, which are also the API contract |
| `src/hooks/` | Shared hooks |
| `src/mocks/` | Sample data |

## Troubleshooting
| Problem | Likely cause |
|---|---|
| Sent back to login | Session ended |
| "Can't reach the server" | Backend is off, or `FRONTEND_URL` is wrong |
| 413 error | File too large |
| 502 error | Cloudinary could not be reached |

## License
Copyright 2026 Md Sakib Hosen (chatok-jnr)

Licensed under the [Apache License 2.0](LICENSE).