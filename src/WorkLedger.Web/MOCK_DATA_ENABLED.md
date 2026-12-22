# Mock Data Mode - Enabled ✅

## Overview
The WorkLedger UI application is now configured to use **mock data** for all API calls. This allows you to test the application locally without requiring the backend API to be running.

## Status
- ✅ Mock data mode is **ENABLED**
- ✅ No backend API calls required
- ✅ Realistic demo data included
- ✅ All pages fully functional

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

### Configuration Location:
**File:** `src/app/services/workledger-api.service.ts`

**Line 23:**
```typescript
private useMockData = true;  // Enable mock data mode
```

### Mock Data Implementation:
- All API methods check `useMockData` flag first
- If true, returns mock data with realistic delays (300-500ms)
- If false, makes actual HTTP calls to the backend API
- Complete method overrides for:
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

## Switching to Real API

When ready to connect to the real backend:

1. **Update the service:**
   - Open: `src/app/services/workledger-api.service.ts`
   - Change line 23 to: `private useMockData = false;`

2. **Ensure you have a valid bearer token:**
   - The token should be obtained from MSAL/Entra ID
   - Or obtained from your authentication provider

3. **Verify API URL:**
   - Current URL: `https://app-wldemoloidca-api-dev.azurewebsites.net`
   - Update if needed in line 22

4. **Restart the dev server:**
   ```bash
   npm start
   ```

## Demo User Credentials
When you sign in with mock data:
- **Username:** Demo User
- **Roles:** Admin, Reader, Writer
- **User ID:** demo-user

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
- **Switch between mock and real API:** Toggle the `useMockData` flag
- **Debug:** Check browser console (F12) for any errors

## Browser Console
No errors should appear when loading pages with mock data enabled. If you see 401 errors:
- Confirm `useMockData = true` in the service
- Refresh the page (Ctrl+F5 for hard refresh)
- Clear browser cache if needed

## Notes
- Mock data is returned instantly with simulated delays
- No CORS issues since no external API calls
- Perfect for UI development and testing
- All navigation and routing works normally
