---
name: KITA Frontend
description: Maintain the KITA React frontend, its API integration, local setup, and project documentation as the system evolves.
---

# KITA Frontend Maintenance

Use this skill when changing `kita-frontend`, its user experience, frontend configuration, dependencies, API integration, build, or local development workflow.

## Project context

- This frontend is part of KITA, a personal school-garden and Gulayan sa Paaralan Program ledger created for the developer's mother, a school GPP Coordinator.
- The backend is a separate repository at `../KitaBackend`; do not change it unless the user explicitly asks.
- Keep the existing garden-ledger visual identity, responsive behavior, accessibility, and established component patterns.
- The profile uses the account display name (falling back to username), and its leaf indicator checks real internet reachability in addition to browser network events. Keep the public probe lightweight and document any change to its behavior or endpoint.
- Preserve harvesting-only sales entry, failed-planting notes, 10-row pagination, branded exports, and computed (not persisted) totals unless the user explicitly changes those requirements.

## Documentation is part of every system change

Whenever a frontend system change is made—including dependencies, scripts, routes, API contracts, environment variables, build/deployment configuration, or local setup—review `README.md` and `.env.example` in the same task:

1. Update `README.md` so its features, stack, configuration, commands, and setup accurately describe the new system.
2. Update `.env.example` whenever an environment variable is added, removed, renamed, or its default/purpose changes. Never put credentials or secrets in the example.
3. If no environment file is used for a new configuration, document the actual configuration mechanism instead of inventing dotenv behavior.
4. Verify commands and defaults against source/configuration files; do not allow documentation to drift from the implementation.

## Working and verification

- Use `npm ci` for a clean dependency install.
- Run `npm run typecheck` and `npm run build` after relevant changes.
- For dependency changes, run `npm audit --omit=dev` where appropriate.
- Keep changes in the frontend repository and leave them uncommitted unless the user asks for a commit.
