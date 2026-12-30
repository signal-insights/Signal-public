# Signal Insights

Signal Insights is an analytics app for exploring open Jira tickets, comparing topics by importance, and reading individual requests. The prepared synthetic export contains 261 open tickets from 40 fictional companies across 13 topics, covering 17 September to 15 December 2026; ticket text, company names and contacts are synthetic. The intended product workflow is to export only open tickets from Jira as CSV, upload the file to Signal, group tickets by topic and calculate topic importance from the original Jira ticket priorities without modifying those priorities, then analyze the results. This educational MVP reads a prepared static CSV; user-facing CSV upload and direct Jira integration are not implemented. Signal still defensively excludes Closed/Resolved records if they occur in an input. The current demo is temporarily dark-only. Light theme styles and the reversible theme switch are preserved for a future release; any previous light preference is ignored while the switch is disabled. Supabase provides demo sign-in; analytics data is static and publicly downloadable, not secured by the sign-in screen.

[Open Signal Insights](https://signal-insights.github.io/Signal-public/). The sign-in password field uses the native password mask with the system font, so the mask does not depend on loading Inter. Revealed text uses Inter. Mobile browser emulation in Chromium and WebKit covers slow and blocked font requests.

The search clear button appears only when the query is nonempty. It clears the query and returns focus to the search field while retaining the selected importance filter. In the High importance widget, the title is plain text and the entire topic row can be clicked or activated with the keyboard to open the corresponding topic.

The ticket panel opens alongside the table at viewport widths of 651 px and above; at 650 px and below it uses a modal. The close button keeps a 40×40 px hit area with a 16×16 px icon, and dropdown options have a 4 px radius.

## Local development

Requires Node.js 24 and pnpm 11.

1. Run `pnpm install --frozen-lockfile`.
2. Copy `.env.example` to `.env.local` and fill in your own public Supabase configuration. Use a dedicated demo account with no privileged access.
3. Run `pnpm dev` and open the local address printed in the terminal.

All variables beginning with `VITE_` are included in browser code as public values. Never use a Supabase secret or service-role key, real user password, or sensitive account. Keep local environment files out of Git.

## Design tokens

One shared palette contains 41 unique RGBA values. Both themes resolve the same 31 semantic roles (22 distinct values in Light, 26 in Dark) to that palette, including interaction colors, translucent overlays and shadows. Generated CSS is checked by tests. The light theme uses #606060 for secondary text and retains its original #999999 focus color by design choice. The light focus color has less than 3:1 contrast on pale surfaces; full WCAG compliance is not claimed. Dark control hover, subtle dividers and the unknown Jira badge fallback use #373A42. Jira badge text uses the shared `text-primary` role (#F3F4F6 in Dark, #191919 in Light); the Dark Minor dot uses #858891 (3.89:1 contrast on its regular badge background #2B2D32). Light Sign in hover also uses #373A42; other colors remain unchanged. The radius scale (4/8/12/16/20/24 px) is generated as `--radius-*` variables and used by components without changing their shape; square corners, circles and pill shapes are preserved.

All 41 base values map to at least one runtime role across the two themes; unused base values were removed after review. No separate success state is implemented. All 31 semantic roles have consumers in component styles or the generator.

- `background-surface`: panels, widgets, header, menus and dialogs; `background-subtle`: table headers/details, normal fields, known Jira badges and row hover.
- `border-default`: menu boundary, stronger separators and pressed menu option; `border-subtle`: table/list dividers; `border-interactive`: keyboard focus only, with `focus-halo` as a separate translucent outer ring.
- `accent-highlight` and `logo-foreground`: brand logo background and SVG stroke; `search-highlight-background` and `search-highlight-foreground`: matched ticket text, not the brand accent.
- `background-soft-hover`: dropdown option hover/active and Reset ticket filter hover; `background-control-hover`: control, pagination and Close hover; `background-action-hover`: Sign in hover.
- `text-secondary`: also the generated stroke for topic, ticket and select chevrons. `overlay-scrim` targets the mobile modal backdrop; `shadow-popover` is the shared shadow color for help popovers and dropdown menus with their respective shadow geometry.
- `jira-background`: fallback for an unknown/other Jira priority only; known Jira chips use `background-subtle` (white surface on selected/expanded items in Light). `text-primary` is also Jira badge text; High/Medium/Low topic importance use separate foreground/background roles. Jira dots convey priorities, not generic success/warning/error states.

## Checks and production build

- `pnpm test` runs 49 fast automated checks and verifies generated design tokens.
- `pnpm build` runs the fast checks and creates `dist/`.
- `pnpm test:smoke` runs 5 checks of the resulting build.
- `pnpm exec playwright install chromium` installs the browser.
- `pnpm test:e2e` runs 13 isolated browser tests with simulated authentication. `SIGNAL_E2E_SAME_CREDENTIALS=1 pnpm test:e2e --grep 'demo access typography|demo pending CTA|demo copy is opt-in'` additionally verifies the shared-value presentation, copy and sign-in state.
- `pnpm test:live` checks the deployed app with real demo authentication; provide the published HTTPS Pages URL as `E2E_BASE_URL` and the dedicated demo account through `E2E_TEST_EMAIL` and `E2E_TEST_PASSWORD` (never commit these values).
- `pnpm audit` checks dependencies; `pnpm audit --prod` checks production dependencies.
- `pnpm preview` opens the production build locally.
- `pnpm storybook` opens the local component catalog; `pnpm build-storybook` builds it into `dist/storybook/` after the app build.
- `pnpm test:storybook` verifies the built catalog, interactive examples and local font loading at the deployment subpath.

## GitHub Pages

In the repository settings, choose GitHub Actions as the Pages source. Add the public values in Settings → Secrets and variables → Actions → Variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_DEMO_EMAIL`, and `VITE_DEMO_PASSWORD`. The workflow runs on main or can be run manually from main, verifies the build and browser scenarios, builds and checks the sanitized static component catalog, and deploys only `dist/`. The catalog uses synthetic examples, no sign-in configuration or app dataset; once deployed, it is served at `/storybook/` under the app URL. On successful deployment, a separate browser test checks the actual published URL using repository Actions Secrets `E2E_TEST_EMAIL` and `E2E_TEST_PASSWORD`. It validates sign-in, dashboard metrics, topic search, expanded tickets, the ticket card and sign-out.

The public demo credentials are deliberately visible to visitors. When the email and password are identical, the login shows the value once with the instruction “Use the following for both email and password:” without a separate heading. Otherwise “Use these demo credentials:” precedes two aligned labelled values. The copy button copies only the selected visible value on explicit activation, gives a short confirmation, and selects the text if clipboard access fails. The demo heading is “Enter the Signal demo”; the “Enter demo” button displays “Entering demo…” while sign-in is pending and is disabled. Authentication stays unchanged. On entry, the logo plays a one-shot wave (1.02s) and the form card fades/slides in (400ms); reduced-motion disables both. Do not enter credentials for a real account. At viewport widths up to 650 px, the header hides its tagline and divider while retaining the Signal brand. Storybook includes both Demo access states with fictional values only.
