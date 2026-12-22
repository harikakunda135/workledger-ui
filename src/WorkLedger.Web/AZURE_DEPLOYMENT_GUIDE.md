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

The project is at `WorkLedger.Web`. Before deployment:

- Replace or explicitly gate the mock data currently enabled in `workledger-api.service.ts`.
- Complete MSAL integration; `app.config.ts` currently doesn’t register MSAL.
- Make the API URL and redirect URLs environment-specific; `msal-config.ts` currently points to localhost.
- Use API access tokens, not ID tokens or hard-coded bearer tokens. The API—not Angular—enforces roles.

## Build and deployment workflow

The UI pipeline at `pipelines/azure-pipelines.yml` currently builds, tests, and
publishes the browser artifact only. It does **not** provision infrastructure or
deploy: real Entra sign-in and API integration must be completed first. Do not
deploy the current mock-login build as an authenticated application.

Create the pipeline in the existing Azure DevOps `Demo` project by selecting
this GitHub repository and the existing YAML path above. Authorize the pipeline
to use `workledger-demo-azure-wif-mg`, the API pipeline's Azure Resource Manager
workload-identity service connection. The Azure CLI task signs in on the agent,
checks the subscription and tenant, and requires neither a local Azure CLI login
nor a client secret. Authorize only this pipeline when prompted.

1. **Provision two Free Static Web Apps** through UI-owned Terraform state keys, separate from the API states. Reuse the existing private state-storage account where appropriate, but never let both states manage the same resource.
2. **Create a UI Azure DevOps pipeline** using the API pipeline as a structural reference:
   - Trigger `main` and `demo/*`.
   - Use a compatible Node version; the installed Angular CLI requires `^22.22.3`, `^24.15.0`, or `>=26`.
   - Run `npm ci`, non-watch tests, and `npm run build` in the Angular project.
   - Publish the generated **browser output** as an artifact; confirm its actual path from the build.
   - Deploy `main` only to the default UI and `demo/*` only to the interview UI. Fail unknown branches.
3. Use Microsoft’s [AzureStaticWebApp@0 task](https://learn.microsoft.com/en-us/azure/devops/pipelines/tasks/reference/azure-static-web-app-v0?view=azure-pipelines) on a Linux agent. For an already-built artifact, use `skip_app_build: true`, point `app_location` at the artifact, and leave `output_location` empty.
4. Store each Static Web App’s **deployment token** as a secret in an authorized variable group. It is separate from the API pipeline’s Azure service connection. Never expose it to Angular or commit it.
5. Configure [SPA navigation fallback](https://learn.microsoft.com/en-us/azure/static-web-apps/configuration#fallback-routes), ensure the configuration file is included in the deployed artifact, and test direct navigation and refresh.

## Entra and CORS

For each hosted UI:

1. Register its exact HTTPS redirect URL in the **WorkLedger Web Client** SPA registration.
2. Configure its corresponding API URL and existing WorkLedger API scope.
3. Add the UI origin to the corresponding API’s allowed origins through API-owned Terraform/pipeline configuration—not only in the portal.
4. Verify Reader can sign in and read, but receives `403` for a write.

Client IDs and URLs are public configuration; passwords, client secrets, deployment tokens, and bearer tokens are not.

## Interview lifecycle and cost

1. Deploy the interview API and separate database first, then the interview UI.
2. Use fictional data and matching `demo/<company>` branches.
3. Before changing companies, deliberately reset interview data and review both infrastructure plans.
4. Before cleanup, **confirm the Terraform state and exact destroy plan**. Delete only intended interview resources; preserve default apps, shared plan, SQL server, and state storage.

A Free UI does not make the API infrastructure free. Check Azure Cost Management and set a budget.