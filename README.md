# Signal

A portfolio demo of open Jira ticket analytics. The export, company names, and contacts are synthetic demo data. The interface supports topic search, filters, ticket details, and light/dark themes. Supabase provides demo sign-in; analytics data is static and publicly downloadable, not secured by the sign-in screen.

## Local development

Requires Node.js 24 and pnpm 11.

1. Run `pnpm install --frozen-lockfile`.
2. Copy `.env.example` to `.env.local` and fill in your own public Supabase configuration. Use a dedicated demo account with no privileged access.
3. Run `pnpm dev` and open the local address printed in the terminal.

All variables beginning with `VITE_` are included in browser code as public values. Never use a Supabase secret or service-role key, real user password, or sensitive account. Keep local environment files out of Git.

## Checks and production build

- `pnpm test` runs fast automated checks and verifies generated design tokens.
- `pnpm build` runs the fast checks and creates `dist/`.
- `pnpm test:smoke` checks the resulting build.
- `pnpm exec playwright install chromium` installs the browser.
- `pnpm test:e2e` runs isolated browser tests with simulated authentication.
- `pnpm preview` opens the production build locally.

## GitHub Pages

In the repository settings, choose GitHub Actions as the Pages source. Add the public values in Settings → Secrets and variables → Actions → Variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_DEMO_EMAIL`, and `VITE_DEMO_PASSWORD`. The workflow runs on main or can be run manually from main, verifies the build and browser scenarios, and deploys only `dist/`.

The public demo credentials are deliberately visible to visitors. Do not enter credentials for a real account.
