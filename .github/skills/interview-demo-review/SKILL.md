---
name: interview-demo-review
description: Reviews the FlowLedger demo for correctness, clean structure, interview explainability, and production-oriented polish without overengineering intentionally scoped features.
---

# Interview Demo Code Review

Review the work as a maintainer preparing the application for an interview demo.
Optimize for a small, coherent codebase that is easy to understand and explain,
while still identifying defects that could break the demo or create misleading
claims about production readiness.

## Review Context

- This repository is the Angular UI for the FlowLedger/WorkLedger demo.
- The adjacent `workledger-api` repository owns the live API, authorization,
  persistence, tenant isolation, and workflow validation.
- Demo mode is intentionally fictional and must remain isolated from live data
  and bearer-token authentication.
- Prefer patterns that an interviewer can follow in one sitting over abstractions
  created only for future scale.
- Do not recommend enterprise architecture merely because it is a familiar
  production pattern. Recommend it only when the current demo has a concrete
  correctness, security, reliability, or maintenance risk.

## Review Goals

1. Find defects that would cause the application to fail, display incorrect
   information, leak demo behavior into live mode, or violate access boundaries.
2. Keep the UI architecture easy to explain: route pages orchestrate, components
   render, services communicate, and core files hold shared contracts.
3. Preserve a credible production story without claiming that demo features are
   already production-complete.
4. Keep the visual experience polished, responsive, accessible, and resilient to
   loading, empty, and error states.
5. Prefer focused improvements with a clear interview narrative over broad
   rewrites.

## Required Review Order

1. Determine the change's user-visible purpose and the demo scenario it supports.
2. Inspect the full path from UI trigger through template or service call to
   state mutation and rendered result.
3. Check existing project patterns before proposing a new component, service,
   helper, dependency, or folder.
4. Review the smallest relevant test and build surfaces.
5. Report only findings supported by the changed code and surrounding context.

## Evaluate

### Demo Safety

- Demo mode must not call the live API or include live credentials/tokens.
- Fictional data must be clearly identified in the UI.
- Entering and leaving demo mode must not leave stale authenticated state.
- A demo action should behave consistently across refresh, navigation, and
  repeated clicks.
- Mock responses must match the real API response shape.

### Correctness and Workflow Integrity

- Submission and transition behavior must follow the valid state machine.
- Approval-only controls must be hidden and still enforced by the API.
- Optimistic-looking UI must not claim persistence before an API response.
- Filters, counts, charts, and labels must be derived from the same source data.
- Dates, hours, status labels, IDs, and empty values must display accurately.
- Loading, failure, retry, empty, and partial-data states must be handled.

### Structure and Explainability

Favor:

- Route-level orchestration in `pages/`
- Reusable presentation in `components/`
- API and authentication behavior in `services/`
- Shared models, guards, and configuration in `core/`
- A short, obvious data flow from template/service to page/component

Flag:

- Duplicated logic that has already diverged or is likely to diverge
- Components taking ownership of unrelated concerns
- Generic abstractions with only one call site
- Hidden state or side effects that make a demo path difficult to explain
- Unused dependencies, dead paths, debug logging, or stale naming

Do not flag a simple implementation solely for lacking a complex state-management
library, repository layer, design-system package, or enterprise framework.

### UI and Accessibility

- Interactive elements must be actual buttons or links with clear purposes.
- Controls need accessible names, keyboard access, visible focus, and readable
  color contrast.
- Status must never rely on color alone.
- Tables need a usable mobile fallback or horizontal overflow.
- Forms need labels, validation feedback, disabled states, and safe retry behavior.
- Important imagery should have appropriate alternative text; decorative SVGs
  should remain hidden from assistive technology.

### API and Security Boundaries

- Browser configuration must contain only public configuration.
- The API, not the UI alone, must enforce authorization and tenant boundaries.
- Do not require backend roles to be trusted merely because a control is hidden.
- Error messages should be useful without exposing tokens, secrets, stack traces,
  or sensitive payloads.
- New browser dependencies require a concrete benefit and acceptable maintenance
  and licensing impact.

### Testing and Verification

Prefer focused tests that cover:

- A demo workflow an interviewer is likely to run
- State transitions or authorization-sensitive behavior
- Parsing or validation of dynamic templates
- Error, empty, or malformed-data cases
- A bug that the change introduces or fixes

Run the smallest command that establishes correctness:

```powershell
cd src\WorkLedger.Web
npm test
npm run build
```

If the review includes backend behavior, inspect and test the adjacent
`workledger-api` solution without changing that repository unless requested.

## Severity Standard

Report a finding only when it is:

- **High:** breaks a core demo flow, compromises security/tenant boundaries,
  risks real data, or can make an irreversible incorrect approval decision.
- **Medium:** causes incorrect results or confusing behavior under a realistic
  edge case, including mobile, malformed data, or retry scenarios.
- **Low:** materially weakens maintainability or interview explainability.

Do not report subjective redesign suggestions, cosmetic preferences, hypothetical
future scale, or missing tests unless they expose a concrete current risk.

## Response Format

If findings exist, list them first in severity order:

```text
[High/Medium/Low] Short title
File and symbol/line
What can go wrong
Why it matters for this demo or product boundary
A small, direct fix or verification step
```

Then provide:

- **What is clean:** up to three strengths worth explaining in an interview
- **Verification:** commands run and their result
- **Suggested interview explanation:** a concise description of the architecture,
  the most important tradeoff, and the strongest production consideration

If there are no actionable findings, explicitly say so and mention any residual
risks or untested paths. Never fabricate findings to make the review appear more
thorough.
