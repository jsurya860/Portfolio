# Design standards

These are the rules that keep joshisurya.com.np looking like one site. Follow them for every page, every new feature and every redesign. If a change has to break a rule, update this file in the same commit and give the reason.

The site has two parts that share one theme:

| Part | Routes | Styles |
|---|---|---|
| Homepage (the portfolio) | `/` | `src/index.css`, Tailwind classes in `src/components/*` |
| Learning hub | `/daily`, `/exam/*`, `/tools/*`, `/playground` | `src/pages/site-base.css` + `src/pages/pages.css`, scoped under `.site.page` |

The homepage was redesigned in December 2026 (light mint wash, raised cards, a top bar and the Himalaya art shared with Bug Hunt). Change it only when asked, and then only with the tokens and homepage classes below.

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
- No gradient text anywhere. The homepage hero name is two-tone: first name in `--text-primary`, surname in `--accent-primary`.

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
- **Homepage rhythm:** sections use `py-10 sm:py-14 md:py-20 px-5 sm:px-6`, a `max-w-6xl` container and the `SectionHeading` component (title with the last word in accent, a 40px accent bar, optional intro). All sections sit on one shared background; do not give a section its own band colour. New homepage sections follow the same pattern.
- **Widths:**
  - The learning-page container, nav and footer are capped at **1680px**.
  - The Daily page uses 3 columns on wide screens: `320px | fluid | 360px`.
  - The resources and theory pages use a sticky side menu of about 240–280px.
  - Text columns stop at about 44rem so lines stay readable.
- **Mobile:** columns stack in reading order, and nothing may scroll sideways. The E2E suite checks for horizontal overflow.
- **Homepage on phones (below 768px)** keeps the page short and still:
  - plain background: no mint shapes and no hero mountains, just a soft mint fade over the first screen; section headings sit 28px above their content;
  - no splash screen, no smooth-scroll loop, and no slide-in reveals (`MotionConfig reducedMotion="always"` in `Home`; fades stay);
  - the hero shows its text, buttons and the three stat tiles only (tablets, 768–1279px: the tiles stack in a narrow column at the top right beside the name; phones: a row under the buttons). The CI/CD pipeline and terminal render from 1280px up, where the hero becomes two columns;
  - achievements are a 2-column grid without descriptions; core competencies are 2-up without icons; project cards drop the preview art; small practice cards drop their note;
  - timeline bullet points sit behind a "Show details" toggle.
  - hero buttons: "View My Work" full width, then "Resume" and "Practice QA" side by side; the stat tiles keep their labels on one line;
  - the floating QA Daily / Practice buttons are 40px icon-only circles (with `aria-label`) in the bottom right corner, 16px from the edges, and appear only once the hero has mostly scrolled away.
  - the hero status line is a small chip (11px mono, 6px × 12px padding).
- **Learning pages on phones (≤640px)** use the "Phone density" block at the end of `pages.css`: cards 18px padding and 16px radius, card text 15px, tables 12.5px with 7px × 8px cells and one-line headers, stat tiles three across with 1.35rem figures, and a compact author card (52px monogram beside the name, two 42px buttons side by side). Add phone sizes for new components to that block.
  Use `useIsMobile()` / `useMediaQuery()` from `src/lib/useMediaQuery.ts` when something should not render (or run timers) on small screens, rather than hiding it with CSS.

---

## 4. Components

| Thing | Rule |
|---|---|
| Radius | Controls 8–10px, cards 12–16px, large panels 20px. An inner radius = outer radius − padding, and never less than 4px. Pills (999px) only for small tags. |
| Buttons | 48px tall (40px compact). At most one primary green button per area, plus one ghost/secondary button beside it. Press = `scale(0.97)`. |
| Cards | `--surface` background, 1px `--line` border, no shadow on learning pages. The "Built by" author card (`AuthorCta` in `PageShell.tsx`) is the one decorated card: "SJ" monogram in a ringed circle, a hairline divider, name and one line about the work, a deep-green "See my work →" pill and an outlined "Hire me" pill, with two soft green waves in the top-left and bottom-right corners. Do not copy this treatment to other cards. |
| Bug Hunt reporting | The report button in a hunt is called **Report bug** (key B), never "Bug lens". A report that matches no planted bug offers **Send as finding** (Functional / Non-functional, no penalty, 3 per run) or **Count as miss**. Findings live on `/playground/reports`: players see My reports with a status pill (Open amber, Accepted green, Fixed teal, Won't fix / Duplicate grey); the admin also sees the Backlog tab. Each planted bug can be reported once per player: replaying a level continues it ("Continue the hunt", earlier reports kept and blocked), and a fully reported level offers an unscored "Practice again". When a run ends unfinished, the debrief lists only the player's own reports plus "How to score higher"; missed bugs stay secret. Admin-only tools (Show bugs, Backlog) are gated by the database's `is_portfolio_admin()`, never by an email in the page code. |
| Practice areas list | `src/content/hub.json` (+ icons in `hub.ts`) is the one list of the free practice areas: QA Daily, ISTQB Mock Exam, Exam Resources, QA Tools, Bug Hunt. The learning-page menu and footer, the homepage Practice section, the floating Practice menu, the homepage footer and `scripts/postbuild.mjs` all read it. Add or rename an area there, never in one component. The daily page is called **QA Daily** everywhere. |
| Homepage layout | Order: top bar (`Navbar.tsx`), Hero, About, Key Achievements, Career Timeline (jobs, community roles, then education, in one list), Project Exhibits, Practice With Me, Certifications, Get in Touch banner, footer. Shared classes live in the "HOMEPAGE" block at the end of `src/index.css`: `home-card` (raised surface `--surface-raised`, 1px `--card-border`, 16px radius, soft shadow; add `home-card--link` when the whole card is a link), `home-icon` (40px accent-soft tile), `home-tag`, `home-btn` (`--primary` / `--ghost`, 48px pills, `--sm` 40px). The mountain image `public/assets/hunt/himalaya.webp` appears in the hero (bottom-left), the Bug Hunt practice card and the contact banner, always faded at the edges with a mask and dimmed in dark mode. The top bar slides away while scrolling down and comes back on any scroll up (or when it gets keyboard focus). Once scrolled it turns into a frosted bar with no bottom border. The hero is the original design ("QA system · online" badge, two-tone name, rotating status line, CI/CD pipeline, QA terminal and three stat tiles) recoloured to the green palette, with no blue, sitting on the shared mint background with the mountain art; it has no grid or blob background of its own. About is also the original design (Summary and Approach cards, Core Competencies with tech-stack pills) recoloured to green, with no section background or overlay of its own. The contact form is frosted glass on the tinted banner (`contact-form`, `contact-input`), never a solid white card. |
| Homepage Practice section | `src/components/PracticeSection.tsx`, right after Projects (`#practice`), in the homepage card style (`home-card home-card--link`). Bug Hunt is the wide card with the mountain art; the others are equal cards. Signed-in visitors see their own progress on each card; stats load only when the section scrolls into view, and nothing heavy (map, question banks) loads on the homepage. The hero has three buttons: View My Work, Download Resume and Practice QA Free (scrolls to the section). |
| Homepage floating buttons | `src/components/PracticeDock.tsx`, shown once the hero is scrolled past, in the bottom right corner: a green **QA Daily** pill (links to `/daily`; turns into an outlined "QA Daily done" once today's question is answered) and a **Practice** pill whose menu lists the other areas from the hub list. Add new learning pages to the hub list instead of adding more floating buttons. |
| Guest mode and theme switch | One guest choice (`src/lib/guest.ts`) covers Bug Hunt, QA Daily and the mock exams. Guest progress stays in the browser and moves to the account at the next sign-in. Anything that needs an account, such as sending bug reports, says so. The day/night switch (`ThemeToggle.tsx`) sits in both navbars, never floating. |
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
- **Fixed mock papers** are lists of question ids in `src/exam/papers.ts`. To change a paper, edit its list and raise `rev`, so old scores are not compared with new ones. Never edit `LEGACY_POOL`: it rebuilds attempts saved before the lists existed.
- **Exam questions are checked** by `npm run check:exam`, which also runs at the start of every build. Each question needs its learning objective (`lo`), K-level, difficulty and an `answer` list.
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
