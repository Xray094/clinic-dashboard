<div align="center">
  <img src="src/assets/Medics-Logo.png" alt="Medics logo" width="88" />
  <h1>Medics</h1>
  <p><strong>A shared workspace for everyday clinic care.</strong></p>
  <p>Appointments, patient records, consultations, and clinic administration<br />across dedicated doctor, administrator, secretary, and patient workspaces.</p>
  <p><strong>React 19</strong> &nbsp; / &nbsp; Vite 8 &nbsp; / &nbsp; Tailwind CSS 4 &nbsp; / &nbsp; Laravel Echo</p>
  <p>
    <a href="#getting-started">Getting started</a> ·
    <a href="#workspaces">Workspaces</a> ·
    <a href="#project-structure">Project structure</a> ·
    <a href="https://github.com/mohamadalzoubii/Clinic-Management-System">Backend repository</a>
  </p>
</div>

---

Medics is a university project showcasing a React frontend for clinic management. It connects clinical and administrative teams through role-specific dashboards, shared patient information, and real-time updates. The project uses demonstration accounts and test data.

**This repository contains the frontend.** Authentication, records, file storage, billing data, and broadcasting require the separate [Clinic Management System backend](https://github.com/mohamadalzoubii/Clinic-Management-System). The sign-in screens can render on their own; dashboards need a running backend and valid accounts.

## Workspaces

| Workspace | Main capabilities |
| --- | --- |
| **Doctor** | Daily appointment overview, agenda, patient profiles and appointment history, consultation notes and medicines, vacation requests, and patient messaging. |
| **Administrator** | Manage doctors, patients, secretaries, appointments, schedules, vacation requests, packages, invoices, and doctor reviews. |
| **Secretary** | Patient registration and lookup, doctor availability, emergency bookings, blocked slots, package purchases, invoices, and assisted patient access. |
| **Patient desk** | Browse doctors and available slots, book and reschedule appointments, view consultation details, manage packages and wallet activity, and download invoices. |
| **Specialist** | Dedicated medical-test and X-ray patient workspaces for pathologists and radiologists, with file uploads and media galleries. |

### Shared features

- **Live updates:** Laravel Echo and Reverb integration for messaging and doctor appointment changes.
- **Forms and validation:** React Hook Form and Zod schemas for structured input and field errors.
- **Data synchronization:** TanStack Query for requests, caching, and updates after mutations.
- **Light and dark themes:** A shared teal palette with theme controls in dashboard workspaces.
- **Feedback:** Loading states, appointment status badges, and toast notifications.

## Getting started

### Prerequisites

- Node.js **22.12 or newer** and npm. The installed Vite version also supports Node.js 20.19+.
- The [backend project](https://github.com/mohamadalzoubii/Clinic-Management-System), configured and running separately.
- Accounts created in that backend for the roles you want to use.

### 1. Install dependencies

Clone this repository, open its directory, and install the locked dependencies:

```sh
npm ci
```

### 2. Configure your environment

Copy `.env.example` to `.env`:

```sh
# macOS / Linux
cp .env.example .env
```

```powershell
# Windows PowerShell
Copy-Item .env.example .env
```

If you already have a local `.env`, merge the example settings into it instead of overwriting it. Match the Reverb values to your backend configuration. `.env` is ignored by Git; `.env.example` contains public example values only.

| Variable | Example | Purpose |
| --- | --- | --- |
| `VITE_REVERB_APP_KEY` | `localkey` | Public Reverb application key; must match the backend. |
| `VITE_REVERB_HOST` | `127.0.0.1` | Reverb hostname, without a protocol. |
| `VITE_REVERB_PORT` | `8080` | WebSocket port. |
| `VITE_REVERB_SCHEME` | `http` | Use `http` for local WS or `https` for WSS. |
| `VITE_API_URL` | `http://127.0.0.1:8000` | Backend origin for broadcasting authentication, without `/api/v1`. |

**REST and broadcasting use separate configuration.** The REST client currently points to `http://127.0.0.1:8000/api/v1` in [`src/services/api.js`](src/services/api.js). `VITE_API_URL` is read by [`src/services/echo.js`](src/services/echo.js) for `/broadcasting/auth`; changing it does **not** change the REST URL. If your backend runs elsewhere, update the REST client's `baseURL` as well.

All `VITE_*` values are exposed in the browser bundle. Use only public client configuration, never backend application secrets, database passwords, or private keys. Restart Vite after changing `.env`.

### 3. Start the frontend

```sh
npm run dev
```

Open the local URL printed by Vite, usually `http://localhost:5173`. Start the backend and its broadcasting service separately to use authenticated pages and live updates.

### Sign-in and entry routes

| Role | Entry route |
| --- | --- |
| Doctor | `/` |
| Administrator | `/admin/login` |
| Secretary | `/secretary/login` |
| Assisted patient sign-in | `/secretary/patient-login` — requires a secretary session |
| Patient workspace | `/patient-desk` — requires a patient session |

There are no bundled login credentials or standalone demo accounts. Use accounts from your backend. Doctor landing pages depend on specialization; pathologists and radiologists use their dedicated workspaces.

## Development commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the Vite development server with hot reload. |
| `npm run build` | Creates the production frontend in `dist/`. |
| `npm run preview` | Serves the production build locally for inspection. |
| `npm run lint` | Runs the repository's ESLint rules. |

The production build succeeds, with a bundle-size advisory. The repository has existing lint findings, including React hook/state patterns and unused declarations; lint is **not yet a passing quality gate**. There is no automated application test suite configured.

## Project structure

```text
medics/
├── public/                  # Static files and branded favicon
├── src/
│   ├── assets/              # Brand and image assets
│   ├── components/          # Shared panels, forms, modals, and route guards
│   ├── hooks/               # Chat, appointment events, and vacation constraints
│   ├── pages/               # Doctor pages and shared entry points
│   │   ├── admin pages/     # Administration workspace
│   │   └── secretary pages/ # Secretary and patient desk workspaces
│   ├── repos/               # Query/mutation hooks and some API requests
│   ├── schemas/             # Zod validation schemas
│   ├── services/            # Axios client, service calls, and Echo setup
│   ├── store/               # Persisted Zustand authentication state
│   ├── utils/               # Date, patient, chat, and agenda helpers
│   ├── App.jsx              # Routes and role-specific landing pages
│   ├── App.css              # Shared sign-in presentation
│   ├── index.css            # Theme tokens, form controls, and status styles
│   └── main.jsx             # Providers and global notifications
├── .env.example             # Public local configuration example
└── vite.config.js           # React and Tailwind integration
```

### How the pieces connect

```mermaid
flowchart LR
    UI[Pages and shared components] --> Q[Query hooks and services]
    Q --> API[Axios REST client]
    API --> Backend[Clinic Management System backend]
    Auth[Zustand auth store] --> UI
    Auth --> API
    Backend --> Reverb[Laravel Reverb]
    Reverb --> Echo[Laravel Echo]
    Echo --> UI
```

Most data access is organized into repositories and services; some workspace pages also contain direct queries. The authentication store supplies the bearer token to the API client. Echo subscribes to private channels for live updates, while React Router handles navigation and frontend route guards. Backend authorization must enforce access independently.

## Building and hosting

```sh
npm run build
npm run preview
```

Deploy the generated `dist/` directory to a static host, with the backend hosted separately. Before deployment:

1. Set the REST `baseURL` in `src/services/api.js` to the deployed backend's `/api/v1` endpoint.
2. Configure the public environment values for the backend origin and Reverb service, then rebuild. Vite embeds these values at build time.
3. Configure the host to serve `index.html` for application routes so direct links and refreshes work with `BrowserRouter`.
4. Configure backend CORS for the frontend origin and use HTTPS/WSS for a hosted deployment.

The current build assumes hosting at the domain root. Hosting under a repository subpath requires corresponding Vite base and router configuration. `npm run preview` is for local inspection.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Sign-in fails or dashboards cannot load | Confirm the backend is running, the account exists, and the REST URL is correct. Check backend CORS. |
| Chat or live appointment updates fail | Check Reverb host, port, scheme, public app key, and access to `/broadcasting/auth`. |
| A deployed page returns 404 after refresh | Configure the static host's SPA fallback to `index.html`. |
| Environment changes do not take effect | Restart the development server or rebuild the deployed frontend. |

## License

A license has not been selected for this repository. No open-source license is granted by this README; the project owner should add the intended license before inviting reuse.
