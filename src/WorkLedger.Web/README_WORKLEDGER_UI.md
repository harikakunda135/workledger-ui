# WorkLedger UI - Angular Application

A modern Angular web application for the WorkLedger workflow submission and review system.

## Overview

WorkLedger UI is a demonstration application built with Angular 22 that showcases:

- **Authentication**: Microsoft Entra ID sign-in with an explicit session-scoped demo mode
- **Role-Based Access Control**: Reader, Writer, Reviewer, and Admin roles
- **API Integration**: REST API client for the WorkLedger .NET backend
- **Workflow Management**: View and manage workflow templates and submissions
- **Responsive Design**: Modern UI with SCSS styling

## Features Implemented

### ✅ Authentication & Authorization
- Microsoft sign-in using MSAL authorization-code flow with PKCE
- Optional fictional-data demo mode that does not call the API
- Role-based navbar visibility
- User role and permission display on home page
- Sign In/Sign Out functionality

### ✅ Pages & Components
1. **Home Page** (`/`)
   - Welcome message with user information
   - Roles and permissions display
   - Application overview

2. **Templates Page** (`/templates`)
   - Display workflow templates from the API
   - Loading and error states
   - Responsive table layout

3. **Submissions Page** (`/submissions`)
   - List all workflow submissions
   - Status badges (Draft, Submitted, InReview, Approved, Rejected)
   - Create submission button
   - Navigation to submission details

4. **Submission Detail Page** (`/submissions/:id`)
   - View submission details
   - Audit event history
   - Submission status and transitions
   - Action buttons for role-based operations

### ✅ Services
- **WorkLedgerApiService**: Typed HTTP client for API calls with bearer token support
- **RoleService**: Angular signals-based role management with computed permissions

### ✅ Styling
- Global SCSS with responsive design
- Modern gradient navbar
- Status badge styling
- Mobile-friendly layout

## Project Structure

```
src/
├── app/
│   ├── core/
│   │   ├── models.ts              # TypeScript DTOs and enums
│   │   ├── msal-config.ts         # MSAL, API URL, and protected scope
│   │   └── auth.guard.ts          # Protects authenticated routes
│   ├── services/
│   │   ├── auth.service.ts              # Entra and demo session state
│   │   ├── workledger-api.service.ts    # API client
│   │   └── role.service.ts              # Role management
│   ├── pages/
│   │   ├── home/                  # Home page component
│   │   ├── templates/             # Templates page component
│   │   ├── submissions/           # Submissions page component
│   │   └── submission-detail/     # Submission detail component
│   ├── app.ts                     # Root component
│   ├── app.html                   # Root template with navbar
│   ├── app.scss                   # Global styles
│   ├── app.config.ts              # Application configuration
│   └── app.routes.ts              # Route definitions
├── main.ts                        # Application entry point
└── styles.scss                    # Global stylesheet
```

## Running the Application

### Prerequisites
- Node.js 18+ (tested with v24.15.0)
- npm 11+

### Installation
```bash
cd src/WorkLedger.Web
npm install
```

### Development Server
```bash
npm start
```
Navigate to `http://localhost:4200/`

### Build
```bash
npm run build
```
Output: `dist/workledger-web/`

### Watch Mode
```bash
npm run watch
```

## API Integration

The application connects to the WorkLedger .NET backend at:
```
https://app-wldemoloidca-api-dev.azurewebsites.net
```

### API Endpoints

- `GET /api/templates` - Get workflow templates
- `GET /api/submissions` - Get submissions
- `GET /api/submissions/{id}` - Get submission details
- `GET /api/submissions/{id}/audit` - Get audit events
- `POST /api/submissions` - Create submission
- `POST /api/submissions/{id}/transition` - Transition submission status

### Authentication

The MSAL interceptor requests an access token for the WorkLedger API scope and
adds it only to matching API requests. ID tokens and fake/demo bearer tokens are
never sent to the API.

## Models & DTOs

All API models are defined in `src/app/core/models.ts`:

- `TenantResponse`
- `TemplateResponse`
- `SubmissionResponse`
- `AuditEventResponse`
- `SubmissionStatus` enum (Draft, Submitted, InReview, Approved, Rejected)
- Role types (Reader, Writer, Reviewer, Admin)

## Configuration

### MSAL Configuration
Located in `src/app/core/msal-config.ts`:
- Client ID: `16096503-1021-45ed-a8a5-69534c00989f`
- Authority: Entra ID tenant URL
- Scope: `api://f34aadcf-7dd4-4b70-aa79-83351017c9e0/access_as_user`
- Redirect URI: Current browser origin (`http://localhost:4200` or the hosted HTTPS origin)

### Demo mode

Choose **Demo mode** to use fictional data without Entra sign-in or backend
calls. The mode is shown by a persistent warning banner and is cleared on sign
out or browser-session end.

## Styling

The application uses SCSS with:
- CSS Grid for layout
- Flexbox for component alignment
- Modern color palette (blues and purples)
- Responsive breakpoints for mobile devices
- Status badge color coding

## Deployment

### Production Build
```bash
npm run build
```

### API Configuration
The API URL and scope are defined in `src/app/core/msal-config.ts`:
```typescript
export const workLedgerApiBaseUrl = 'https://your-api-url.com';
```

### Docker Deployment
Build a Docker image:
```dockerfile
FROM node:24-alpine AS builder
WORKDIR /app
COPY . .
RUN npm install
RUN npm run build

FROM nginx:alpine
COPY --from=builder /app/dist/workledger-web /usr/share/nginx/html
```

## Future Enhancements

### Features
- [ ] Create/edit submission forms
- [ ] Submission status transitions
- [ ] Audit log details
- [ ] Template management (create/edit)
- [ ] User profile management
- [ ] Notification system

### UI/UX
- [ ] Dark mode support
- [ ] Accessibility improvements (a11y)
- [ ] Loading skeletons
- [ ] Toast notifications
- [ ] Pagination for large datasets

### Performance
- [ ] State management (NgRx/Akita)
- [ ] Data caching
- [ ] Lazy loading of routes
- [ ] Image optimization

## Development Notes

### Angular Signals
The application uses Angular 22 signals for reactive state management:
```typescript
private userRolesSignal = signal<UserRole[]>([]);
isAdmin = computed(() => this.userRolesSignal().includes(UserRole.Admin));
```

### Standalone Components
All components are standalone (no NgModule required).

### RxJS Observables
API service returns RxJS Observables for HTTP operations.

## Troubleshooting

### API 401 Unauthorized
Sign in again with Microsoft. Demo mode does not produce real API requests and
does not create a bearer token.

### CORS Issues
Ensure the backend API-owned CORS configuration allows the deployed UI origin and:
- Origin: `http://localhost:4200`
- Methods: GET, POST, PUT, DELETE
- Headers: Authorization, Content-Type, Idempotency-Key

### Build Errors
Clear cache and reinstall dependencies:
```bash
rm -rf node_modules dist .angular
npm install
npm run build
```

## Support

For issues or questions about the WorkLedger backend, refer to:
- Backend repository: `C:\Users\ranji\source\repos\workledger-api`
- API documentation: `frontend-build-guide.md`

## License

Part of the WorkLedger demonstration project.
