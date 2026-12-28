# FlowLedger UI

FlowLedger is an Angular application for creating and reviewing workflow
submissions. It uses the WorkLedger API for authenticated, persistent workflows
and also provides a standalone demo with fictional data.

## Features

- Dynamic forms for timesheets and other workflow templates
- Submission status, review actions, and an activity timeline
- A dashboard with submission counts and an approval queue
- Microsoft Entra ID sign-in and role-aware controls
- An explicitly selected demo mode that does not call the API

Demo data is held in memory and resets on page reload. Demo mode remains
selected for the browser session until sign-out.

## Requirements

- Node.js `^22.22.3`, `^24.15.0`, or `>=26.0.0`
- npm
- For live mode: a configured WorkLedger API and Microsoft Entra app registrations

## Run locally

From the repository root:

```powershell
cd src\WorkLedger.Web
npm ci
npm start
```

Open `http://localhost:4200` and select **Explore demo** to try the application
without an API account.

For live access, configure the API URL and scope in
[`msal-config.ts`](src/WorkLedger.Web/src/app/core/msal-config.ts), and the SPA
client ID and authority in
[`msal-provider.ts`](src/WorkLedger.Web/src/app/core/msal-provider.ts). Register
the application origin as an Entra SPA redirect URI and allow it in the API's
CORS configuration. These browser settings are public; do not put secrets or
access tokens in the frontend.

## Verify

From `src\WorkLedger.Web`:

```powershell
npm test -- --watch=false
npm run build
npx prettier --check src
```

The Prettier check reports existing formatting differences; no separate
JavaScript or TypeScript linter is currently configured. The production build
is written to `dist\workledger-web`.

## Deployment

The Azure pipeline in [`pipelines/`](pipelines/) builds and deploys the
frontend using the Terraform configuration in [`infra/`](infra/). Configure
the hosted origin in Entra and the API's CORS settings before using live mode.
Only `main` deploys; other branches do not provision a separate environment.
Keep deployment credentials and infrastructure state private.

## Project structure

```text
src/WorkLedger.Web/src/app/
  components/  Reusable presentation and form components
  core/        Models, authentication configuration, guards, interceptor
  pages/       Route-level screens
  services/    Authentication, roles, and API access
infra/         Frontend infrastructure
pipelines/     Build and deployment pipeline
```

The API enforces authorization and tenant boundaries; frontend role checks
control only which actions are presented.
