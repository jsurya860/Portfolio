# Design standards

These are the rules that keep joshisurya.com.np looking like one site. Follow them for every page, every new feature and every redesign. If a change has to break a rule, update this file in the same commit and give the reason.

The site has two parts that share one theme:

| Part | Routes | Styles |
|---|---|---|
| Homepage (the portfolio) | `/` | `src/index.css`, Tailwind classes in `src/components/*` |
| Learning hub | `/daily`, `/exam/*`, `/tools/*`, `/playground` | `src/pages/site-base.css` + `src/pages/pages.css`, scoped under `.site.page` |

The homepage stays as it is deployed. Change it only when asked, and then only with the tokens below.

---

## 1. Typography

### Families

| Role | Family | Where it is set |
|---|---|---|
| Text: headings, body, buttons, nav | **Inter Variable** | `body` in `src/index.css`, `.site` in `site-base.css`, Tailwind `font-sans` |
| Code, figures, meta, small labels | **JetBrains Mono Variable** | `code` in `src/index.css`, `--mono` in `site-base.css`, Tailwind `font-mono` |

- Both fonts are self-hosted through fontsource and imported once, at the top of `src/main.tsx`. Do not add Google Fonts `<link>` tags or a CDN: they cost a request and are blocked by the CSP.
- The fallback stack is the same everywhere: `'Inter Variable', 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Helvetica Neue', sans-serif`, and for mono `'JetBrains Mono Variable', 'JetBrains Mono', ui-monospace, Consolas, monospace`. If you change one, change all four places listed in the table.
- No third family. A display face, a serif or a handwritten font needs a decision recorded here first.

### Weights and scale

Titles must stand apart from body text at a glance. Use weight **and** size together.

| Element | Size | Weight | Examples |
|---|---|---|---|
| Page title (h1) | `clamp(2rem, 4.4vw, 3.25rem)`, tracking −0.035em | **800** (homepage hero name: 900) | "QA Question of the Day" |
| Section and card titles (h2) | 20–28px | **700** | `.card-title`, `.res-h2`, `.exam-h2`, score values |
| Sub-headings, quiz questions (h3) | 17–19px | **650** | `.res-h3`, `.quiz-q`, glossary terms |
| Block headings (`.label`) | 15px, Inter, `--fg` | **700** | "Your stats", "Missed questions", "Share your result" |
| Body text | 15–17px, line-height 1.55–1.65 | 400 | paragraphs, explanations |
| Buttons | 14px | 700 | `.btn` |
| Labels and meta | 12–13px mono, `--fg-3` | 500 | stat labels, "Ch.4", timers, table headers |

- The weights live in the "Heading weights" block at the end of `pages.css`. Add any new title class to that block rather than setting a weight inline.
- Use **sentence case** for everything: titles, buttons, labels. Do not use uppercase labels with wide letter spacing.
- Never use negative letter spacing on text below 20px.
- Numbers that change or line up (scores, timers, streaks) use `font-variant-numeric: tabular-nums`.
- No italic for emphasis. Use **bold** sparingly.
- No gradient text on learning pages. The gradient name in the homepage hero is the one exception and is part of the deployed design.

---

## 2. Colour

### Tokens

All colours come from the CSS variables in `src/index.css`. Learning pages read them through the `.site` aliases in `site-base.css`. **Never hard-code a hex value in a component.** Use a token, or `color-mix()` on a token.

| `.site` token | Source variable | Light | Dark | Use |
|---|---|---|---|---|
| `--ink` | `--bg-primary` | `#ECEFEC` | `#0F1115` | Page background (light is a soft off-white, not pure white) |
| `--surface` | `--card-bg` | `#F4F6F4` | `#F1F3F5` at 5% | Cards |
| `--surface-2` | text at 5% | | | Quiet fills, hover rows, stat tiles |
| `--line` | `--card-border` | `#D3DAD5` | `#F1F3F5` at 14% | Hairline borders |
| `--fg` | `--text-primary` | `#1F2937` | `#E5E7EB` | Headings, body |
| `--fg-2` | `--text-secondary` | `#4B5563` | `#9CA3AF` | Secondary text |
| `--fg-3` | `--text-tertiary` | `#9CA3AF` | `#6B7280` | Muted meta and labels |
| `--accent` | `--accent-primary` | `#15803D` | `#34C77B` | The one accent (green) |
| `--accent-2` | `--accent-secondary` | `#2563EB` | `#60A5FA` | Blue: homepage only |
| `--bug` | `--accent-error` | `#DC2626` | `#EF4444` | Wrong answers, failed, errors |
| `--warn` | `--accent-warning` | `#D97706` | `#F59E0B` | Flagged, time running out |

### Rules

1. **Neutrals carry the page.** Backgrounds, cards, borders and text use only the neutral ramp: `--ink`, `--surface`, `--line` and `--fg` to `--fg-3`. Three text roles, no more.
2. **One accent, used rarely.** Green marks the main action on a screen, a correct answer, the active nav item and a passing score. If everything is green, nothing stands out.
3. **Blue (`--accent-2`) belongs to the homepage** (the "system / running" colour of its CI/CD theme). Do not add it to learning pages.
4. **Semantic colours carry meaning only.** Red means wrong or failed. Orange means flagged or warning. Never use them for decoration.
5. **Light and dark are equal citizens.** `ThemeContext` toggles `.dark` on `<html>` and stores the choice in localStorage under `theme`. Every new style must be checked in both themes. Because tokens switch automatically, a style written only with tokens works in both.
6. **Contrast.** Body text must reach WCAG AA (4.5:1) on its background. Text on the green button uses `--on-accent`, which is white in light mode and near-black in dark mode.
7. **Not allowed on learning pages:** hue gradients on surfaces, glows and coloured shadows, radial colour blobs, neon borders, rainbow charts. Depth comes from `--surface` against `--ink` and a 1px `--line` border.

---

## 3. Spacing and layout

- Spacing sits on a **4px grid**: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64. Avoid one-off values like `13px`.
- **Space inside a group is smaller than space between groups.** For example, 16px between stacked cards and 24–40px between sections.
- **Padding by density:** compact rows and stat tiles 12–16px; cards 20–24px; page edges `--gutter` = `clamp(20px, 5vw, 64px)`.
- **Page rhythm** (learning pages, set in the "tighter spacing" block of `pages.css`):
  - 48px of space under the fixed 56px nav;
  - 24–32px from the page header to the content;
  - 16px between cards;
  - 48px of padding above the footer.
- **Homepage rhythm:** sections use `py-12 sm:py-14 md:py-16` (64px top and bottom on desktop) and section headings `mb-8 sm:mb-12`. New homepage sections use the same classes.
- **Widths:**
  - The learning-page container, nav and footer are capped at **1680px**.
  - The Daily page uses 3 columns on wide screens: `320px | fluid | 360px`.
  - The resources and theory pages use a sticky side menu of about 240–280px.
  - Text columns stop at about 44rem so lines stay readable.
- **Mobile:** columns stack in reading order, and nothing may scroll sideways. The E2E suite checks for horizontal overflow.

---

## 4. Components

| Thing | Rule |
|---|---|
| Radius | Controls 8–10px, cards 12–16px, large panels 20px. An inner radius = outer radius − padding, and never less than 4px. Pills (999px) only for small tags. |
| Buttons | 48px tall (40px compact). At most one primary green button per area, plus one ghost/secondary button beside it. Press = `scale(0.97)`. |
| Cards | `--surface` background, 1px `--line` border, no shadow on learning pages. The "Built by" author card (`AuthorCta` in `PageShell.tsx`) is the one decorated card: "SJ" monogram in a ringed circle, a hairline divider, name and one line about the work, a deep-green "See my work →" pill and an outlined "Hire me" pill, with two soft green waves in the top-left and bottom-right corners. Do not copy this treatment to other cards. |
| Homepage floating buttons | `src/components/PracticeDock.tsx`, shown once the hero is scrolled past, stacked above the theme toggle: a green **Daily challenge** pill (links to `/daily`, the same page as the hero's "Daily QA Challenge" button; turns into an outlined "Challenge done" once today's question is answered) and a **Practice** pill that opens Mock exam and Exam resources. One name, one route: the Daily challenge (the question of the day) lives only at `/daily`. Add new learning pages to the Practice menu instead of adding more floating buttons. |
| Footer | Learning pages use the homepage footer layout (`ShellFooter`): brand with the terminal mark and tagline on the left, icon buttons (Portfolio, LinkedIn, GitHub, Email) on the right, then a bottom bar with the copyright, the learning pages as icon + label links and the status. Social links are icons only, each with an `aria-label`. |
| Page titles | Last word in `--accent`. No bar, line or label above or below the title. |
| Icons | `lucide-react` only, 16–18px, stroke 1.5–2, coloured like the text next to them. No emoji as icons. |
| Focus | Every interactive element shows `:focus-visible`: a 2px `--accent` outline with a 3px offset. Never remove it. |
| Score bars | `.progress` with the **pass line** (`.progress--pass`): a thin mark at 65%, the CTFL pass mark. This is the site's signature detail. Use it wherever a score is compared to passing, and nowhere else. |
| Motion | Short colour/opacity/transform transitions with the shared `--ease` curve. No looping animations, bouncing or `hover:scale` on cards. Respect `prefers-reduced-motion`. |

---

## 5. Copy and tone

- **No emoji** in the interface or in share texts. The one exception is the deliberately buggy demo shop in `src/playground/Shop.tsx`: its emoji and bugs are part of the game.
- **No numbered or decorative labels above titles**: no "QA Daily #2", no eyebrows, no "✅". The page title says what the page is.
- No exclamation marks. No hype words ("supercharge", "unlock", "ultimate").
- Short labels end without a full stop. Paragraphs of full sentences keep theirs.
- Share texts are plain sentences, for example: "I answered today's QA Question of the Day correctly. Streak: 5 days in a row."
- **ISTQB terminology** follows CTFL v4.0, for example "Component testing" (not "Unit testing" alone), and "Confirmation testing" vs "Regression testing". Exam format facts are 40 questions, 60 minutes (75 extended) and a pass mark of 26 (65%). Change them only if the syllabus changes.

---

## 6. Content and data that must not break

- **Daily question bank** (`src/daily/questions.ts`): the question of the day is `bank[dayIndex % bank.length]`. **Never reorder, insert into or remove from it**, because that changes every past and future day. Exam questions go in `src/exam/bank-*.ts` instead.
- **Ids are permanent:** exam question ids (`ea01`, `eb01`, …), theory section ids (`t1-1`, …) and paper ids (`paper-1`, …). Users' saved history and progress point at them.
- **localStorage keys** end in `-v1`. If a stored shape changes incompatibly, use a new key (`-v2`) instead of breaking old data.
- **Every public route** needs an entry in `src/content/pages.json` (title, description). `scripts/postbuild.mjs` uses it to prerender the HTML and write `sitemap.xml`. A route without an entry is invisible to search engines.

---

## 7. Before you commit

1. `npm run typecheck`
2. `npm run lint` (no new errors)
3. `npm run build` (the postbuild must report every page)
4. Open `npm run preview` and check the changed pages in **light and dark**, on **desktop and a 390px phone**, with no console errors.
5. For exam or Daily changes, run the Playwright E2E check.
6. If you changed a token, a font or a rule here, update this file in the same commit.

## Quick checklist for any new screen

- [ ] Inter for text, JetBrains Mono only for code, figures and meta
- [ ] Title 800, section titles 700, body 400, sentence case
- [ ] Only tokens, no hex values, and it works in light and dark
- [ ] One green primary action; red and orange only where they mean something
- [ ] Spacing on the 4px grid, cards 16px apart
- [ ] lucide icons, no emoji, no eyebrow labels, no exclamation marks
- [ ] Visible keyboard focus, AA contrast, no sideways scroll on mobile
- [ ] Route added to `pages.json`
