# WorkLedger UI

WorkLedger is an Angular single-page application for reviewing workflow
submissions and creating them from active templates.

## What it demonstrates

- Standalone Angular components and route-based pages
- A typed API client for templates and submissions
- Entra ID authentication, with an explicit fictional-data demo mode
- Role-aware interface behavior; the API remains responsible for authorization
- Dynamic submission forms generated from template schemas

## Project layout

```text
src/WorkLedger.Web/
└── src/app/
    ├── components/     # Reusable UI, including the submission form
    ├── core/           # Models, auth configuration, guards, interceptor
    ├── pages/          # Route-level screens
    └── services/       # Authentication, roles, and API access
```

## Run locally

```powershell
cd src\WorkLedger.Web
npm ci
npm start
```

Open `http://localhost:4200`. To verify the app:

```powershell
npm test
npm run build
```

Use Microsoft sign-in for API access. Demo mode uses fictional session data and
does not authenticate API requests. Authentication and API endpoint settings
are maintained in the application's core configuration.
