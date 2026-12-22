# WorkLedger UI: Azure deployment guide

## Repository references

The UI repo is next to `workledger-api`. Use these API files as examples—not files to duplicate blindly:

| Existing file | What to reuse |
|---|---|
| `API pipeline` | `main` and `demo/*` triggers, build/test stages, workload identity, Terraform and deployment flow |
| `infra/main.tf` | Default API, shared plan, SQL and CORS settings |
| `infra/interview/main.tf` | Temporary interview app/database using shared infrastructure |
| `infra/bootstrap/main.tf` | Existing private Terraform state storage |
| `infra/providers.tf` | AzureRM `~> 5.0`, remote backend and OIDC |
| `infra/outputs.tf` | Default API URL output |
| `docs/authentication.md` | Entra roles, scope and token flow |

From the UI repository root, the sibling API repository is `..\workledger-api`. These paths assume both repositories remain next to each other locally; Azure DevOps agents need an **explicit repository checkout** if a pipeline actually needs files from both repos. Prefer keeping the UI pipeline self-contained.

## Environment design

| Branch | UI hosting | API | Data |
|---|---|---|---|
| `main` | Free Static Web App: default | Default API App Service | Default SQL database |
| `demo/<company>` | Separate Free Static Web App: interview | Interview API App Service | Interview SQL database |

This provides a stable URL for each UI. The existing API pipeline uses **one shared interview environment for every `demo/*` branch**; it does not create one per company. Keep the same single temporary environment unless simultaneous interviews require more isolation.

## UI prerequisites

The project is at `WorkLedger.Web`. The UI now:

- Uses MSAL authorization-code flow with PKCE.
- Requests the WorkLedger delegated API scope and lets the MSAL interceptor attach
  API access tokens.
- Uses the current page origin for local and hosted redirect URLs.
- Runs in mock-data mode only after a visitor explicitly chooses **Demo mode**.
- Stores no hard-coded or demo bearer token. The API remains authoritative for
  authorization.

## Build and deployment workflow

The deployed UI supports both paths. **Sign in with Microsoft** uses Entra ID
and the live API. **Demo mode** is clearly marked, uses fictional data, and never
calls the API. The demo session is stored only for the current browser session.

Create the pipeline in the existing Azure DevOps `Demo` project using
`pipelines/azure-pipelines.yml` and authorize its use of
`workledger-demo-azure-wif-mg` and the `workledger-demo` variable group. The
group must contain `TF_PREFIX`, `TF_ENV`, and `TF_STATE_STORAGE_ACCOUNT`; the
last is the existing state storage account name, not an access key or deployment
token. Authorizing the group also grants this pipeline access to its other
variables, including secrets, so restrict pipeline and repository edit access.
The pipeline expects its existing
`tfstate` container in `rg-wldemoloidca-tfstate-dev` and the existing API
resource group `rg-wldemoloidca-dev`; it does not create either.

The pipeline authenticates with workload identity, builds and tests the UI,
and provisions only the branch's Static Web App in a UI-specific Terraform
state. It obtains that app's deployment token at runtime as a secret pipeline
variable; the service connection must have permission to read storage account
keys, manage the Static Web App, and list its deployment secrets. Terraform
state may also contain sensitive values and must remain private. A plan with a
deletion or replacement is rejected for manual review.

1. **Provision two Free Static Web Apps** through UI-owned Terraform state keys, separate from the API states. Reuse the existing private state-storage account where appropriate, but never let both states manage the same resource.
2. **Create a UI Azure DevOps pipeline** using the API pipeline as a structural reference:
   - Trigger `main` and `demo/*`.
   - Use a compatible Node version; the installed Angular CLI requires `^22.22.3`, `^24.15.0`, or `>=26`.
   - Run `npm ci`, non-watch tests, and `npm run build` in the Angular project.
   - Publish the generated **browser output** as an artifact; confirm its actual path from the build.
   - Deploy `main` only to the default UI and `demo/*` only to the interview UI. Fail unknown branches.
3. Use Microsoft’s [AzureStaticWebApp@0 task](https://learn.microsoft.com/en-us/azure/devops/pipelines/tasks/reference/azure-static-web-app-v0?view=azure-pipelines) on a Linux agent. For an already-built artifact, use `skip_app_build: true`, point `app_location` at the artifact, and leave `output_location` empty.
4. The pipeline retrieves the target Static Web App's deployment token through the Azure service connection. Never expose it to Angular, commit it, or print it.
5. Configure [SPA navigation fallback](https://learn.microsoft.com/en-us/azure/static-web-apps/configuration#fallback-routes), ensure the configuration file is included in the deployed artifact, and test direct navigation and refresh.

## Entra and CORS

For each hosted UI:

1. Register its exact HTTPS redirect URL in the **WorkLedger Web Client** SPA registration.
2. Add the corresponding URL as a SPA redirect URI, not a Web redirect URI.
3. Confirm the **WorkLedger Web Client** has delegated permission for
   `api://f34aadcf-7dd4-4b70-aa79-83351017c9e0/access_as_user`, with admin consent
   if required by the tenant.
4. In the **WorkLedger API** app registration manifest, set
   `requestedAccessTokenVersion` to `2` (previously named
   `accessTokenAcceptedVersion`). This is required because the API validates v2
   tokens, with the GUID audience and a tenant-specific `/v2.0` issuer.
   Save the manifest, sign out of the UI, and sign in again so MSAL obtains a new
   access token. Existing cached v1 tokens cannot be converted.
5. Add the exact UI origin to the API's `ALLOWED_ORIGINS` value and apply the
   API-owned Terraform pipeline—not only a portal-only change.
6. Confirm the API's `Authentication__Authority` and
   `Authentication__Audience` settings are deployed.
   - Authority: `https://login.microsoftonline.com/7ada774b-a422-4f34-b1f7-f9b5d8e749e9/v2.0`
   - Audience: `f34aadcf-7dd4-4b70-aa79-83351017c9e0`
7. Verify Reader can sign in and read, but receives `403` for a write.

When a `401` is caused by a token mismatch, the browser console prints a warning
containing only non-secret metadata: audience, token version, scopes, and
whether roles are present. It never prints the access token. The expected
audience is the GUID above and the expected token version is `2.0`. A valid
`403` on a Reader write confirms that authentication is working and only
authorization is blocking the operation.

Client IDs and URLs are public configuration; passwords, client secrets, deployment tokens, and bearer tokens are not.

## Interview lifecycle and cost

1. Deploy the interview API and separate database first, then the interview UI.
2. Use fictional data and matching `demo/<company>` branches.
3. Before changing companies, deliberately reset interview data and review both infrastructure plans.
4. Before cleanup, **confirm the Terraform state and exact destroy plan**. Delete only intended interview resources; preserve default apps, shared plan, SQL server, and state storage.

A Free UI does not make the API infrastructure free. Check Azure Cost Management and set a budget.