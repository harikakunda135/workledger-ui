# Demo mode

## Overview
Demo mode is an explicit, session-scoped fallback for interviews and local
evaluation. It uses fictional data and does not call the WorkLedger API.

Choose **Demo mode** on the navigation bar or **Explore demo mode** on the home
page. To use the live application, choose **Sign in with Microsoft** instead.

## Behavior

- Demo mode makes no backend requests and requires no Entra account.
- A yellow banner remains visible while demo mode is active.
- The demo identity has Reader, Writer, Reviewer, and Admin capabilities.
- No access token or fake bearer token is created.
- Demo selection lasts for the current browser session.
- Sign out, or close the session, to leave demo mode.
- Mock responses include realistic delays.

## What You'll See

### Sample Data Included:

**3 Workflow Templates:**
1. **EXPENSE_REPORT** - Expense Report
2. **LEAVE_REQUEST** - Leave Request  
3. **PO_APPROVAL** - Purchase Order Approval

**5 Sample Submissions with Different Statuses:**
1. `sub-1` - **Draft** (gray) - Team lunch expense
2. `sub-2` - **Submitted** (blue) - Conference registration
3. `sub-3` - **InReview** (orange) - Leave request
4. `sub-4` - **Approved** (green) - Office supplies
5. `sub-5` - **Rejected** (red) - Purchase order

**Audit History:**
Each submission has 3 sample audit events showing:
- Creation event
- Submission event
- Status change event

## How It Works

### Configuration locations

- `src/app/services/auth.service.ts` owns the demo session and demo account.
- `src/app/services/workledger-api.service.ts` checks `AuthService.isDemoMode()`
  before making an HTTP request.

All API operations have demo responses:
  - `getTemplates()`
  - `getSubmissions(status?)`
  - `getSubmission(id)`
  - `getSubmissionAudit(id)`
  - `createSubmission(request)`
  - `transitionSubmission(id, request)`
  - Plus all tenant and other endpoints

## Testing Checklist

### ✅ Verify These Work:

**Home Page (`/`)**
- [ ] Sign in button works
- [ ] User info displays after sign in
- [ ] Roles and permissions show correctly
- [ ] Sign out button works

**Templates Page (`/templates`)**
- [ ] Shows 3 workflow templates
- [ ] Template names and details display
- [ ] No API errors in console

**Submissions Page (`/submissions`)**
- [ ] Shows 5 sample submissions
- [ ] Status badges display with correct colors:
  - Draft = gray
  - Submitted = blue
  - InReview = orange
  - Approved = green
  - Rejected = red
- [ ] Can click "View" to see details

**Submission Detail Page (`/submissions/{id}`)**
- [ ] Submission details load
- [ ] Shows 3 audit events
- [ ] Audit history is populated
- [ ] Can navigate back to submissions list

## Switching to the live API

No code toggle is required. Sign out of demo mode and choose **Sign in with
Microsoft**. MSAL requests the WorkLedger API scope and the HTTP interceptor
attaches the resulting access token only to requests for the WorkLedger API.

## Demo user

- **Username:** Demo User
- **Roles:** Reader, Writer, Reviewer, Admin

This gives you full access to test all features.

## Status Values Reference
Used in mock submissions:
- `0` = Draft
- `1` = Submitted
- `2` = InReview
- `3` = Approved
- `4` = Rejected

## Need Help?

If you need to:
- **Add more mock data:** Edit the mock submissions array in each method
- **Change delays:** Modify the `.pipe(delay(xxx))` values (in milliseconds)
- **Switch to the live API:** Sign out and use Microsoft sign-in
- **Debug:** Check browser console (F12) for any errors

## Browser Console
No API errors should occur in demo mode because no API requests are sent. A
`401` while using Microsoft sign-in indicates an expired or missing Entra
session. A `403` is a valid-token/insufficient-role result.

## Notes
- Mock data is returned with simulated delays
- No CORS issues since no external API calls
- Use fictional data only; demo changes are not persisted to the API
