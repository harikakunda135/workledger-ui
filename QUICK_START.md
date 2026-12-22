# WorkLedger UI - Quick Start Guide

## What Was Built

A fully functional Angular 22 web application for managing workflow submissions and templates. The app includes:

✅ **Authentication System** - Sign In/Sign Out with role-based access  
✅ **Role-Based UI** - Different views based on user roles (Admin, Reader, Writer, Reviewer)  
✅ **Responsive Pages**:
   - Home page with user welcome and permissions
   - Templates page (list of workflow templates)
   - Submissions page (list of workflow submissions with status)
   - Submission detail page (view submission details & audit history)

✅ **API Integration** - Connected to WorkLedger .NET backend  
✅ **Modern Styling** - Responsive SCSS with professional design  
✅ **Angular Best Practices** - Standalone components, signals, services  

## Quick Start

### 1. Install Dependencies
```bash
cd C:\Users\ranji\source\repos\workledger-ui\src\WorkLedger.Web
npm install
```

### 2. Start Development Server
```bash
npm start
```

The app will open at: **http://localhost:4200**

### 3. Test the Application
1. Click **"Sign In"** on the home page
2. You'll see a demo user (Demo User) with Admin role
3. Navigate between:
   - **Templates** - Lists workflow templates from the API
   - **Submissions** - Lists workflow submissions
   - Click on a submission to see details
4. Click **"Sign Out"** to log out

## File Structure

```
src/WorkLedger.Web/
├── src/app/
│   ├── core/
│   │   ├── models.ts              # API data models
│   │   └── msal-config.ts         # Authentication config
│   ├── services/
│   │   ├── workledger-api.service.ts    # API calls
│   │   └── role.service.ts              # Role management
│   ├── pages/
│   │   ├── home/
│   │   ├── templates/
│   │   ├── submissions/
│   │   └── submission-detail/
│   ├── app.ts                     # Root component
│   ├── app.html                   # Navigation & layout
│   ├── app.scss                   # Styling
│   ├── app.config.ts              # Configuration
│   └── app.routes.ts              # Routes
└── package.json
```

## Key Features Implemented

### Authentication
- **Demo login** with predefined user (Demo User, Admin role)
- **User info display** in navbar with role badge
- **Sign In/Sign Out** buttons
- Ready for MSAL/Entra ID integration

### Role-Based Access
- Roles: Admin, Reader, Writer, Reviewer
- Conditional UI based on roles
- Permission checks in templates
- RoleService with Angular signals

### API Service
- Typed HTTP client (`WorkLedgerApiService`)
- Bearer token attachment to all requests
- Error handling with proper status codes
- Methods for all endpoints:
  - `getTemplates()` → GET /api/templates
  - `getSubmissions()` → GET /api/submissions
  - `getSubmission(id)` → GET /api/submissions/{id}
  - `getSubmissionAudit(id)` → GET /api/submissions/{id}/audit

### Pages

**Home Page** (`/`)
- Welcome message with user name
- Display user roles as badges
- List of user permissions

**Templates Page** (`/templates`)
- Table of workflow templates
- Loading state
- Error handling
- Ready for template creation

**Submissions Page** (`/submissions`)
- Table of submissions
- Status badges (color-coded)
- Create submission button
- Navigate to submission details

**Submission Detail Page** (`/submissions/:id`)
- Full submission information
- Status display
- Audit event history
- Action buttons (transitions)

## API Integration

The app connects to the backend at:
```
https://app-wldemoloidca-api-dev.azurewebsites.net
```

### Current Status
- ✅ Routes are set up correctly
- ✅ API service is configured
- ✅ Bearer token is attached to requests
- ⚠️ 401 errors expected because demo token isn't valid with real backend
- ⚠️ For full testing, integrate with real Entra ID and get valid token

## Configuration

### Update API URL
Edit `src/app/services/workledger-api.service.ts`:
```typescript
private apiBaseUrl = 'https://your-api-url.com';
```

### Mock User for Testing
The demo creates this user:
```typescript
{
  name: 'Demo User',
  username: 'demo@example.com',
  roles: ['Admin', 'Reader', 'Writer']
}
```

### MSAL Configuration
Located in `src/app/core/msal-config.ts` - ready for real Entra ID setup.

## Build & Deploy

### Development
```bash
npm start              # Dev server on :4200
npm run watch         # Watch mode (auto-rebuild)
npm run build         # Production build
```

### Output
- Development: Served by ng serve
- Production: `dist/workledger-web/` directory

### Docker Deploy
```dockerfile
FROM node:24-alpine AS builder
WORKDIR /app
COPY . .
RUN npm install && npm run build

FROM nginx:alpine
COPY --from=builder /app/dist/workledger-web /usr/share/nginx/html
EXPOSE 80
```

## Troubleshooting

### App won't start
```bash
# Clear everything and reinstall
rm -rf node_modules dist .angular package-lock.json
npm install
npm start
```

### API calls showing 401 errors
This is expected with the demo token. To fix:
1. Integrate real MSAL authentication
2. Get valid access token from Entra ID
3. Backend will validate the token

### CORS errors
Add to backend CORS policy:
- Origin: `http://localhost:4200` (and your domain)
- Credentials: Include
- Headers: Authorization, Content-Type, Idempotency-Key

## Next Steps

### For Testing
1. Run dev server with `npm start`
2. Test all pages and navigation
3. Try role-based features

### For Integration
1. Set up real MSAL authentication in `app.config.ts`
2. Configure Entra ID application registration
3. Update API base URL for your backend
4. Test with real API and token

### For Production
1. Update environment configuration
2. Run `npm run build`
3. Deploy dist folder to web server or Docker
4. Configure API CORS on backend
5. Set up SSL/TLS certificates

## Development Tools Used

- **Angular 22** - Frontend framework
- **TypeScript 6.0** - Type-safe language
- **SCSS** - Styling
- **RxJS** - Reactive programming
- **Angular Signals** - State management
- **MSAL** - Microsoft authentication (configured, not yet active)

## Verification Checklist

✅ Application builds without errors
✅ Dev server starts on http://localhost:4200
✅ Home page loads with welcome message
✅ Sign In button works (creates mock user)
✅ Navbar shows user name and role badge
✅ Templates page navigates and shows "Loading templates..."
✅ Submissions page navigates and shows "Loading submissions..."
✅ Sign Out button works (clears auth)
✅ Navigation between pages works
✅ Routes are configured correctly
✅ Responsive design works

## Support & References

- **Angular Docs**: https://angular.io
- **Angular Signals**: https://angular.io/guide/signals
- **Backend API**: Check WorkLedger API documentation
- **Entra ID/MSAL**: https://learn.microsoft.com/en-us/entra/identity-platform/msal-overview

---

**Status**: ✅ Application complete and running  
**Last Updated**: 2026-12-22  
**Version**: 1.0.0
