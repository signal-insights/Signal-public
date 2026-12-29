# Signal Insights

Signal Insights is an analytics app for exploring open Jira tickets, comparing topics by importance, and reading individual requests. The current dataset uses a synthetic export, including company names and contacts. The current demo is temporarily dark-only. Light theme styles and the reversible theme switch are preserved for a future release; any previous light preference is ignored while the switch is disabled. Supabase provides demo sign-in; analytics data is static and publicly downloadable, not secured by the sign-in screen.

[Open Signal Insights](https://signal-insights.github.io/Signal-public/). The sign-in password field uses the native password mask with the system font, so the mask does not depend on loading Inter. Revealed text uses Inter. Mobile browser emulation in Chromium and WebKit covers slow and blocked font requests.

The search clear button appears only when the query is nonempty. It clears the query and returns focus to the search field while retaining the selected importance filter. In the High importance widget, the title is plain text and the entire topic row can be clicked or activated with the keyboard to open the corresponding topic.

The ticket panel opens alongside the table at viewport widths of 651 px and above; at 650 px and below it uses a modal. The close button keeps a 40×40 px hit area with a 16×16 px icon, and dropdown options have a 4 px radius.

## Local development

Requires Node.js 24 and pnpm 11.

1. Run `pnpm install --frozen-lockfile`.
2. Copy `.env.example` to `.env.local` and fill in your own public Supabase configuration. Use a dedicated demo account with no privileged access.
3. Run `pnpm dev` and open the local address printed in the terminal.

All variables beginning with `VITE_` are included in browser code as public values. Never use a Supabase secret or service-role key, real user password, or sensitive account. Keep local environment files out of Git.

## Checks and production build

- `pnpm test` runs 44 fast automated checks and verifies generated design tokens.
- `pnpm build` runs the fast checks and creates `dist/`.
- `pnpm test:smoke` runs 5 checks of the resulting build.
- `pnpm exec playwright install chromium` installs the browser.
- `pnpm test:e2e` runs 8 isolated browser tests with simulated authentication.
- `pnpm test:live` checks the deployed app with real demo authentication; provide the published HTTPS Pages URL as `E2E_BASE_URL` and the dedicated demo account through `E2E_TEST_EMAIL` and `E2E_TEST_PASSWORD` (never commit these values).
- `pnpm audit` checks dependencies; `pnpm audit --prod` checks production dependencies.
- `pnpm preview` opens the production build locally.

## GitHub Pages

In the repository settings, choose GitHub Actions as the Pages source. Add the public values in Settings → Secrets and variables → Actions → Variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_DEMO_EMAIL`, and `VITE_DEMO_PASSWORD`. The workflow runs on main or can be run manually from main, verifies the build and browser scenarios, and deploys only `dist/`. On successful deployment, a separate browser test checks the actual published URL using repository Actions Secrets `E2E_TEST_EMAIL` and `E2E_TEST_PASSWORD`. It validates sign-in, dashboard metrics, topic search, expanded tickets, the ticket card and sign-out.

The public demo credentials are deliberately visible to visitors. Do not enter credentials for a real account.
