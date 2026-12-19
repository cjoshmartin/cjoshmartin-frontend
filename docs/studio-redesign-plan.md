# Sanity Studio redesign: implementation plan

- **Date:** 2026-12-17
- **Design:** [Sanity Studio new look (REP-240)](https://claude.ai/artifact/S6EvWL7hkUZhbXMenxi8qD)
- **Tickets:** REP-240 (design), REP-237 (sidebar), REP-239 (testimonial pages), REP-280 (Links tool). The other phases, dropping Content image included, use REP-240.
- **Status:** phase 1 is built and waits for your checks.

In this document, "you" is Josh. "Claude" is the agent that does the work.

## 1. Summary

There are seven phases. Each phase is one pull request. Claude builds it, you click through its checks and merge it, and then Claude starts the next one.

| Phase | What you get | Changes the live site? | Migration on merge? |
|---|---|---|---|
| 1. Look | Black theme, new fonts, square corners, pixel icons, white accent in staging | No | No |
| 2. Sidebar and lists | Developer / Maker / Shared groups, new list panes, new documents start with the right audience | No | No |
| 3. Top bar | New top bar, search box, "+ Create" menu, staging bar, phone menu | No | No |
| 4. Drop Content image | The field is gone from the Studio, the site and the data | Yes | Yes |
| 5. Editors | Every editor, Presentation and Vision match the design | No | No |
| 6. Testimonial pages | `/testimonials/<slug>` pages and the full "Used on" list | Yes | Yes |
| 7. Links | The Links page with edit mode, and `/admin` opens it | Only `/admin` | Yes |

The order matters in three places:

- Phase 2 comes before phase 3, because the "+ Create" menu lists the templates that phase 2 adds.
- Phase 4 comes before phase 5, so the editors are finished once, without the dropped field.
- Phase 7 comes last, because the Links tool needs the new top bar.

**Nothing is left for later.** A phase is done only when all its work, its tests, every screen width and its manual checks are done. If something in a phase turns out to be impossible, Claude stops and asks you.

## 2. Your decisions

| Question | Your answer (2026-12-17) |
|---|---|
| Scope | Theme, top bar, staging look and sidebar, plus REP-280, REP-239 and dropping Content image |
| How close to the design | Rebuild the parts that Sanity has no setting for |
| Pull requests | One per phase |
| Sanity auto-updates | Off, with pinned versions |
| Images of the projects that have a Content image | Keep the Content image: copy it over Preview image, then remove the field |
| People and Testimonials order | Last edited first |
| Link storage | One Links document per dataset |
| Saving on the Links page | A Save button for a link's title and URL. Reorder, rename and delete save right away |
| First list of links | The mockup's links, plus Start a project, Design system and Screen. Linear opens the cjoshmartin.com project |
| Staging row icons | White |
| Testimonial slugs | A migration on merge, not a script that you run |
| Your devices | Phone, laptop and large monitor. Tablets must work, but get fewer checks |
| Sanity's "All fields" tab (2026-12-18) | Hidden, like the mockups |
| Editor header (2026-12-18) | Sanity's layout stays: Publish at the bottom, the status at the top. The title gets the pixel font in capitals |
| Toolbars with icons (2026-12-18) | Sanity's toolbars get the new style and keep their icons, instead of being rebuilt with words |
| Help texts (2026-12-18) | The mockups' wording, but a fact the field needs stays. Section 5 lists every text that differs |
| REP-231 in phase 6 (2026-12-18) | Phase 6 goes ahead without it. The sitemap only gains the testimonial pages: maker projects stay in it until REP-231. Phase 6 adds the groq-js sitemap test itself |

Three of these replace what a ticket says: REP-280 kept links in code, REP-239 had you run a script, and the theme sheet sorted People by title.

## 3. Choices Claude made that you can change

The design and the tickets don't answer these. Claude uses the choice below unless you say otherwise before the phase starts.

| Phase | Choice | Why |
|---|---|---|
| 1 | Errors stay red and warnings stay yellow | The site has no red, but a failed publish must stand out |
| 1 | Both of Sanity's color schemes get the same black palette | The Studio then looks the same whatever scheme the browser or Sanity picks |
| 2 | The new lists have no search field of their own | The design shows none. The top bar's search covers it |
| 3 | "Open in production" opens the same page or document in production | More useful than the production front page |
| 3 | Sanity's perspective menu (Drafts / Published) stays, next to your avatar | The design leaves it out, but without it you can't switch perspective |
| 3 | Sanity's "who is online" and help buttons leave the top bar. Help moves into the account menu | Matches the design |
| 3 | The search box shows `⌘K` on a Mac and `Ctrl K` elsewhere | The design shows only `Ctrl K` |
| 5 | Long document titles are cut with "…" after three lines | The mockups' redirect title takes three lines |
| 5 | Alternative text shows only once the image has an upload | The mockups show no Alternative text under an empty image |
| 5 | Migration shows only the Wagtail values a document has | The mockups' person, service and testimonial show only ID and model |
| 5 | Warnings in dialogs are white with black text | The mockups' "Can't delete yet" box |
| 7 | Deleting a group that still has links asks first, inside the page | It saves right away and there is no undo |

**Pull request titles.** Linear has no room for new tickets, so phases 1, 3, 4 and 5 use `REP-240`, as you decided on 2026-12-17.

## 4. What Claude checked

These facts come from Sanity 6.25.0's source, the repo and the live datasets. They shape the plan.

1. **The theme can match the design.** Claude ran `buildTheme` from `@sanity/ui/theme` with the design's colors. It gave square corners and full mint or white selected rows with black text. Sanity's Themer can't do this: it turned `#85ffa7` into `#7fffa3` and black into `#0b0b0b`. Phase 1 confirmed it in a running Studio.
2. **Part of the Studio ignores the theme.** Sanity also uses a second UI library (`ui5`) with its own fonts, corners and grays. It needs a small stylesheet.
3. **The sidebar must stay Sanity's own list.** When you open a document from search, Sanity only looks for it inside its own list type. Claude keeps that list and styles it, instead of rebuilding it.
4. **Search can open a Maker post under Developer.** Sanity matches a document to a list by type only, not by audience. Phase 2 fixes this.
5. **The hosted Studio runs inside the Sanity Dashboard.** `cjoshmartin.sanity.studio` redirects to `www.sanity.io`, which adds its own bar above yours. In that mode Sanity hides the Studio's own avatar menu, because the Dashboard has one.
6. **Both datasets are public.** Anyone can read normal documents without logging in. Documents with a dot in their ID are private, so the Links document gets the ID `private.studioLinks`.
7. **Six projects use Content image, and no blog posts do.** Three have a different Preview image: Simon Malls, Squid Games Nerf gun and SBA power badge. The other three use the same image in both fields, and two of those have a crop only in Content image.
8. **No testimonial has a slug** in either dataset. All blog posts, projects and services have an audience.
9. **Port 3334 is allowed for a local Studio.** Port 3400 is not.

## 5. Where the result differs from the mockups

| Design | Result | Reason |
|---|---|---|
| Sidebar about 240px wide | 320px, and you can drag it wider | Sanity's smallest pane width |
| Avatar in the top bar | Shown in the local Studio, hidden in the hosted one | The Dashboard shows its own (fact 5) |
| "Used on" list is open | Closed until you click it | Sanity draws this panel and starts it closed |
| Delete dialog, document actions and publish menu | Sanity's own, with the new colors, fonts and corners | They guard your content, so Claude doesn't rebuild them |
| Editor header: status and "Publish v" next to the title | Status chips at the top, Publish at the bottom, as in Sanity | Your decision (section 2) |
| Rich text and Presentation toolbars with words ("B", "Code", "Desktop", "Mobile") | Sanity's toolbars with their icons, in the new style | Your decision (section 2) |
| "Published · Delete, Duplicate and Unpublish removed" in the header of Home and Site settings | A badge at the bottom next to Sanity's "Singleton" | Sanity puts document badges there |
| Testimonial slug, "Page: /testimonials/…" and the full "Used on" list | Not yet | Phase 6 adds them |
| "No privacy line: Sanity found no location or camera data" under a testimonial photo | Nothing | A note about the mockup, not text for the Studio |
| Body footer "76 blocks: 56 text, … Showing the start." | Nothing | A note about the mockup, not text for the Studio |
| "Documents on this page: Home, Josh Martin, Andy Fate" as one line in Presentation | Sanity's list of the page's documents | Sanity draws it and opens the main document on its own |
| Vision: Query and Params on the left, half the width | Sanity's layout, with its saved-queries column | Sanity draws Vision; it keeps the accent Fetch button and readable colors |

### Help texts that differ from the mockups

Each keeps a fact that the mockup's text dropped.

| Field | What the Studio keeps that the mockup's text leaves out |
|---|---|
| SEO › Title | "The site adds the section and site name after it." |
| SEO › Description | ": the intro, or the site's default description." |
| SEO › Social image | "around the hotspot. Best from 1200x630 up." |
| Site settings › Default social image | "around the hotspot. Best from 1200x630 up." |
| Site settings › Favicon | "at least 192x192" and "A picture that is not square is padded, never cut off." |
| Site settings › Blog section name | "their article:section and their structured data" |
| Site settings › Projects section name | "their article:section and their structured data" |
| Project › Unlisted | "The page stays reachable by its URL and shows an "unlisted" banner." |
| Migration › Wagtail ID | "Was the Disqus thread identifier before the site moved to giscus." |
| Technology note | "Projects filter by it: /projects?technologies=<title>", like the Medium note |

Claude also removed the Alternative text help and the help of Wagtail type and Wagtail URL path, and named the box "Wagtail origin (read-only)".

## 6. Screen sizes

The design only has desktop mockups. Claude uses Sanity's own breakpoints, so the rebuilt parts change at the same width as the rest of the Studio.

| Part | Phone: under 600px | Tablet: 600–899px | Small window: 900–1199px | Laptop: 1200–1799px | Large monitor: 1800px and up |
|---|---|---|---|---|---|
| **Panes** | One at a time, with a back button | Two side by side; older ones fold into strips | Two, sometimes three | Sidebar, list and editor | Sidebar, list, editor and a second editor or preview |
| **Top bar** | Menu button, workspace icon, `+`, search icon | Same, plus the workspace name | Menu button, workspace, "+ Create", search box | Everything, as in the mockups | Same as laptop; the search box stops growing at 480px |
| **Tools** | In the menu drawer | In the menu drawer | In the menu drawer | In the bar, on the left | In the bar, on the left |
| **Search** | Full screen | Full screen | Panel | Panel | Panel |
| **"+ Create"** | Full-screen dialog | Dialog | Menu under the button | Menu under the button | Menu under the button |
| **Staging bar** | "Staging: the test copy" and a short "Production" link, on one line | Same as phone | Full text | Full text | Full text |
| **List header** | Title on the first line, sort and `+` on the second | One line | One line | One line | One line |
| **Editor** | Full width; title edited in place at the top, smaller; First and Last name stacked | Opens in focus mode: the lists fold away and the form fills the screen; title edited in place at the top; names side by side | Same as tablet | Same as tablet | Same as tablet |
| **Links page** | One column; Edit and × always visible | One column | Two columns | Two columns | Two columns, up to 1200px wide |

Rules for every phase:

- **Touch:** buttons and rows are at least 44px high on phones. Nothing needs hover.
- **Typing on an iPhone:** inputs use 16px text under 600px. Safari zooms the page on anything smaller.
- **Height:** layouts use the visible height, so Safari's bottom bar never covers a button. The staging bar takes space from the panes and doesn't cover them.
- **Width:** no page scrolls sideways at 320px or wider.
- **Keyboard:** every control can be reached with Tab and has a visible focus ring.

Claude checks every phase at 375, 768, 1024, 1280, 1440 and 1920px and puts screenshots in the pull request.

## 7. How each phase works

**Claude's steps**

1. Claude starts from the latest `origin/main`. Phase 1 uses the current branch, `cjoshmartin/Redesign-sanity-studio`. Every later phase gets its own worktree and branch, as `AGENTS.md` describes.
2. Claude copies the `.env*` files from the main checkout and installs the dependencies.
3. Claude moves the phase's ticket to In Progress, if it has one.
4. Claude builds the whole phase and tests it against `staging` only.
5. Claude runs all checks. Root: `lint`, `typecheck`, `test`, `build`. `studio/`: `lint`, `typecheck`, `test`, `schema:validate`, `build`. Claude runs `typegen` when a query or the schema changes.
6. Claude rebases, opens the pull request with screenshots, links it on the ticket and moves the ticket to In Review.

**Your steps**

1. Click through the phase's checks on the local Studio.
2. Merge. The deploy workflow then deploys the Studio and runs any migration.
3. Do the short "after merging" check on the hosted Studio, including on your real phone. A local Studio can't be opened from your phone.

**Opening the local Studio.** Claude starts it and gives you the links:

- Studio: `http://localhost:3334/staging` and `http://localhost:3334/production`
- Site: a free port that Claude gives you. If Sanity refuses that port, Claude tells you and doesn't change the project's settings.

Use **staging** for any check that edits something. The production workspace shows your real content, even on localhost.

**Checking a phone size in Chrome.** Press `⌥⌘I`, then `⇧⌘M`, and pick "iPhone SE" from the list at the top.

**Undoing a phase.** Revert the pull request and the Studio deploys the old version. Phases 4, 6 and 7 also change data. Their sections say what a revert does not undo.

---

## Phase 1: Look

**Goal:** the whole Studio has the new colors, fonts, corners and icons. The layout stays as it is today.

### Claude builds

**Versions**
- Set `autoUpdates: false` in `studio/sanity.cli.ts`.
- Pin exact versions of `sanity`, `@sanity/vision`, `@sanity/ui` and `@sanity/code-input` in `studio/package.json`.
- Add a section to `studio/README.md` on how to update Sanity: one pull request, then the checks of phases 1 to 3 again.

**Theme**, in a new `studio/theme/` folder
- `tokens.ts`: the design's colors. A test compares them with `components/design-system/tokens.css`, so the two can't drift apart.
- `theme.ts`: one function that builds a theme from an accent color. Production uses `#85ffa7` and staging uses `#ffffff`.

| Part | Value |
|---|---|
| Background | `#000000` |
| Sidebar background | The design's dark gray, about `#0d0d0d`. Claude reads the exact value from the design |
| Text / muted text | `#f0f0f0` / `#a3a3a3` |
| Borders | `#2b2b2b`, and `#444444` for inputs |
| Focus ring | `#777777` |
| Selected row and main button | Accent background with black text |
| Corners | Square everywhere, including avatars and switches |
| Fonts | IBM Plex Mono for text, labels and code. Silkscreen is loaded here and used from phase 5 on |

- `css.ts`: the same values for the `ui5` library, plus scrollbars and text selection.
- The theme is set per workspace in `studio/sanity.config.ts`.

**Icons**
- Draw the 14 missing pixel icons with the `add-pixel-icon` steps: settings, users, quote, tag, file, world and rocket for the sidebar and workspaces, and photo, search, player-play, box, minus, link and alert-triangle for tabs and content blocks.
- Add `studio/components/StudioIcon.tsx`, which shows a pixel icon wherever Sanity expects an icon.
- Replace the Sanity icons on all document types, editor tabs, singletons and workspaces.

**Deploys**
- The Studio now uses files from `components/design-system/icons/` and `components/design-system/fonts/`. Claude adds both folders to the dev server's allowed folders, to `STUDIO_PATHS` in `studio/lib/deploy-plan.ts` and to the paths in `.github/workflows/sanity-deploy.yml`. Without this, an icon change wouldn't deploy the Studio.

**Tests**
- Exact colors per workspace, corners all 0, and the same palette in both schemes.
- Contrast of at least 4.5:1 for text, muted text, and black on both accents.
- The deploy plan picks up the two new folders.
- `npm run icons:check` for each new icon.

### Your checks

On the local Studio:

- [ ] Open `/production`. The background is black, the text is monospaced and no corner is round.
- [ ] Click **Blog posts**. The selected row is solid mint with black text.
- [ ] Open a blog post. Inputs, tabs and the Publish button have the new style and you can read all text.
- [ ] Look at the sidebar and tabs. Every icon is a pixel icon.
- [ ] Open `/staging`. The same places are white instead of mint.
- [ ] In the user menu, switch Appearance to **Light**. Nothing turns white or becomes unreadable.
- [ ] Open **Vision** and run `*[0..2]`. The query and result are readable.
- [ ] In staging, open a blog post and clear its title. The error is red and easy to see. Put the title back.
- [ ] At iPhone size, open a document and go back. Nothing scrolls sideways.

After merging:

- [ ] Open `cjoshmartin.sanity.studio` on your laptop and phone. Both show the new look.

### Done when

| ID | Result |
|---|---|
| P1-1 | Theme values match the table in both workspaces, proven by tests |
| P1-2 | No part of the Studio shows the old font, round corners or Sanity's own grays |
| P1-3 | All 14 icons pass `icons:check` and show on `/design-system` |
| P1-4 | Auto-updates are off, versions are pinned and the README explains updating |
| P1-5 | Screenshots at all six widths in both workspaces |

---

## Phase 2: Sidebar and lists (REP-237)

**Goal:** content is split into Developer, Maker and Shared, and the list panes match the design.

### Claude builds

**Sidebar**, in `studio/structure/index.ts`

| Group | Items |
|---|---|
| Developer content (`code` icon) | Blog posts, Projects, Services |
| Maker content (`cpu` icon) | Blog posts, Projects, Services |
| Shared (`cloud` icon) | Home, Site settings, People, Testimonials, Tags, Redirects, Flex pages |

- Group titles are Sanity dividers with a title. A small stylesheet adds the icon and the capitals.
- Every item has a stable ID, so links to lists keep working.

**List panes**, in `studio/components/lists/`
- One component, `ContentList`, draws every document list: the row with a thumbnail or icon, the title, the muted second line and the selected state.
- The header shows the title (for example "Blog posts · Developer"), a sort button with its current order, and `+`.
- Sort orders: blog posts and projects by date, newest first. Services, flex pages, mediums and technologies by title. People, testimonials and redirects by last edited. The browser remembers the order you pick for each list.
- The list updates live, shows drafts and published state, and has loading, error and empty states.
- Empty audience lists show the design's message, for example "No Maker blog posts yet" and "All 7 blog posts are Developer. A post you create here starts as Maker.", with a **+ New Maker blog post** button.
- The Tags pane shows a live count on each row, as Sanity's badge ("8"). The design's "8 tags" subtitle needs a custom pane that search can't look inside, so Josh chose the badge on 2026-12-18.
- The sort button goes into Sanity's own pane header. That header also has the back button on phones and the folded title on narrow screens. If Sanity changes the header, the sort button appears on its own line under it.
- In a pane narrower than 420px, the sort button shows only its icon, so the title stays readable. Its tooltip and menu still name the current order.

**New documents start with the right audience**
- Six templates: blog post, project and service, each for Developer and Maker.
- `+` on a list uses that list's template. Sanity's create menu shows the 12 entries. Home and Site settings aren't offered.
- The config lists the 12 entries in the order from REP-240, but Sanity's own menu always sorts them A to Z by title. The order shows once phase 3's "+ Create" menu replaces Sanity's (Josh chose this on 2026-12-18).

**Opening a document from search**
- A small live index holds the audience of each blog post, project and service. Lists use it to claim only their own documents, so a Maker post opens under Maker. A document that isn't in the index yet opens on its own, not in the wrong list.

**Tests**
- The sidebar's groups, order, filters and sort orders.
- Each template sets its type and audience, and the create menu config has the 12 entries in order.
- An audience list claims its own documents and no others.
- The list query, run with `groq-js` on made-up documents, splits Developer and Maker.
- Row, empty, loading and error states of `ContentList`.

### Your checks

In the local **staging** workspace:

- [ ] The sidebar shows three titled groups with the items from the table.
- [ ] Under Developer, click **Blog posts**. You see only Developer posts, newest first.
- [ ] Under Maker, click **Projects**. You see only Maker projects.
- [ ] Under Maker, click **Blog posts**. You see "No Maker blog posts yet" and a button.
- [ ] Click that button. A new post opens. In **Details**, the audience is already Maker.
- [ ] Type the title `REP-237 test post`. It appears in the Maker list while you type.
- [ ] Press `⌘K`, search for `REP-237` and open it. The Maker list is selected, not the Developer one.
- [ ] Change its audience to Developer. It moves to the Developer list.
- [ ] Delete the test post.
- [ ] Click the sort button in **Projects** and choose **Title**. Reload the page. It is still sorted by title.
- [ ] Open **People** and **Testimonials**. The last edited one is on top.
- [ ] Open **Tags**. Both rows show a count. Open each one.
- [ ] At iPhone size, go sidebar → list → document and back twice. You see one pane at a time, and the title, sort button and `+` all fit.
- [ ] On your large monitor, open a project and then open one of its testimonials. The sidebar, list and both editors fit.

After merging:

- [ ] On your phone, open the hosted Studio and open any Maker project.

### Done when

| ID | Result |
|---|---|
| P2-1 | Groups, items, order, icons and titles match REP-240's comment |
| P2-2 | New documents from a list or a menu entry have the right audience |
| P2-3 | Search opens a document in the list of its own audience |
| P2-4 | Every list has working sort, loading, empty and error states |
| P2-5 | Works with keyboard and touch at all six widths, with screenshots |

---

## Phase 3: Top bar and staging bar

**Goal:** the top bar matches the design, and staging can't be mistaken for production.

### Claude builds

**Top bar**, in `studio/components/navbar/`, connected through `studio.components.navbar`
- **Workspace button:** icon, "cjoshmartin.com" and "Production (live site)" or "Staging (test copy)". Its menu lists both workspaces with the design's note.
- **"+ Create":** the 12 entries in the order from REP-240 (Sanity's own menu sorts them A to Z, so phase 2 can't show it), with icons, a filter field, the "Tag" label on Medium and Technology, and the design's footnote. Entries you have no permission for are disabled.
- **Tools:** Structure, Presentation and Vision on the left. The active one is filled. Tools added later appear by themselves.
- **Search box:** opens Sanity's own search panel, restyled. `⌘K` and `Ctrl K` keep working.
- **Perspective menu:** Sanity's own, restyled.
- **Account menu:** Appearance "Dark — only option", Manage project, Invite members, Help and resources, Sign out. In the hosted Studio the Dashboard's menu replaces it.
- **Menu drawer** under 1200px: tools, workspaces and the account entries.
- **Staging bar:** white, under the top bar, with the text from REP-240 and "Open in production". It is only in the staging workspace.
- **Safety net:** if the new top bar crashes, the Studio shows Sanity's own top bar, and the staging bar stays.
- Draw the pixel icons this phase needs: plus, menu, chevron-down, chevron-right and user.

**Decided while building** (Josh, 2026-12-18)
- **Releases** stays a tool: a tab after Vision, and in the drawer under 1200px.
- **Tasks** stays Sanity's own icon button, restyled, between the perspective menu and the avatar. Like in Sanity's own bar, it has a "Tasks" tooltip.
- The **free trial button** is dropped.
- **Schedules** stays hidden until scheduled publishing is on, as Sanity decides, because the bar uses Sanity's own tool menu.
- **Help and resources** opens `sanity.io/contact/support`, as Sanity's own menu does.
- The search panel opens under the search box, as in the mockup, instead of centered on the page.

**Tests**
- What the bar shows at each breakpoint.
- The staging bar shows only in staging, and its link keeps the current path.
- The create menu's filter, order and disabled entries.
- A crash inside the bar shows Sanity's bar.

### Your checks

On the local Studio, on your laptop:

- [ ] Open `/production`. The bar shows, from left to right: workspace, "+ Create", tools, search box, perspective menu, avatar.
- [ ] Click each tool. The active one is filled with mint.
- [ ] Click the search box and search for a project. Open it. Then press `⌘K`: the search opens again.
- [ ] Click **+ Create**. The entries run: Blog post · Developer, Blog post · Maker, Project · Developer, Project · Maker, Service · Developer, Service · Maker, Flex page, Person, Testimonial, Medium, Technology, Redirect.
- [ ] Type `maker`. Only the three Maker entries remain. Press `Esc`.
- [ ] Open the account menu. All five entries are there.
- [ ] Switch to staging in the workspace menu. A white bar appears and the accents turn white.
- [ ] In staging, open a project and click **Open in production**. The same project opens in production and the white bar is gone.
- [ ] Press `Tab` a few times from the top of the page. You can always see where you are.
- [ ] Slowly make the window narrower. Nothing overlaps or is cut off, and below 1200px the tools move into a menu button.

At iPhone size, in staging:

- [ ] The bar has a menu button, workspace icon, `+` and search icon. The staging bar is one line.
- [ ] Open the menu. You can switch tools and workspaces. It closes after you choose.
- [ ] Open search. It fills the screen and you can close it.
- [ ] Tap `+`. The list fills the screen, scrolls and has large rows. Close it.

On your large monitor:

- [ ] The tools stay on the left and the search box doesn't stretch across the screen.

After merging:

- [ ] Open the hosted Studio on your laptop and phone. The Dashboard's bar is above yours and nothing is doubled.
- [ ] On the hosted Studio, switch between production and staging. Both open.

### Done when

| ID | Result |
|---|---|
| P3-1 | The bar and its menus match the mockups at 1280 and 1440px |
| P3-2 | Every function of Sanity's old bar still has a place, except "who is online" |
| P3-3 | The staging bar shows on every staging page at every width, and never in production |
| P3-4 | The safety net works, proven by a test |
| P3-5 | Works locally and inside the Dashboard, with screenshots at all six widths |

---

## Phase 4: Drop Content image

**Goal:** blog posts and projects have no Content image field, and projects keep the image they show on `/projects` today.

### Claude builds

**Migration**, in `studio/migrations/`
- For each project with a Content image: copy it over Preview image, with its crop, focus point, alt text and caption. If it has no alt text, the Preview image's alt text stays.
- Then remove Content image from projects and blog posts, including drafts.
- It only touches documents that still have the field, so it is safe to run twice.

**Studio**
- Remove the field from both schemas, the list previews, `studio/lib/seo-defaults.ts` and the image-privacy Function's field list.
- Update the help texts of Hero media and Preview image to the design's wording.

**Site**
- Remove Content image from all queries, types, `app/projects/`, `app/blog/`, `app/design-system/demoData.ts` and `HeaderGenerator`.
- A project page without hero media shows its Preview image as the header. Today it shows the Content image.
- Run `typegen`, and update `docs/sanity-migration/schema-contract.md`.

**Tests**
- The migration's logic: copy, keep alt text, drafts, blog posts and a second run that changes nothing.
- Thumbnail, page header and share image order on the site and in the Studio.

### What happens when you merge

The site deploys by itself while the workflow runs the migration on staging, backs up production and then migrates production. Until it finishes, the three projects from section 4 can show their old Preview image. This fixes itself.

The three old Preview images are replaced. That changes those projects where the site shows the Preview image: on `/screen` (Simon Malls, Squid Games Nerf Gun and the SAO Power Badge) and in the "Recent (client) projects" tiles on the home page (Simon Malls). Their `/projects` cards and page headers stay the same.

The migration changes 8 documents in each dataset: the 6 published projects and 2 project drafts that were never published.

A revert brings the field back, but not its data. The data is in the production backup that the workflow makes first.

### Your checks

On the local Studio and site, both on staging, after Claude ran the migration on staging:

- [ ] Open `/projects`. Compare it with `cjoshmartin.com/projects`. Every card has the same picture on both, Simon Malls included.
- [ ] Open the pages of Simon Malls, Squid Games Nerf Gun and the SAO Power Badge. Each header shows the same picture as on the live site.
- [ ] Open the home page. The Simon Malls tile under "Recent (client) projects" now shows the app screenshots from its `/projects` card, not the "40% OFF" picture.
- [ ] In the Studio, open a project and click **Media**. There is Hero media and Preview image, and no Content image.
- [ ] Open a blog post and click **Media**. There is only Hero media.
- [ ] Open a project's **SEO** tab. The link preview shows an image.

After merging, when the "Sanity deploy" run is green in GitHub Actions:

- [ ] Open `cjoshmartin.com/projects` and check the same three projects.
- [ ] Open `cjoshmartin.com/screen` and let it show a few projects.
- [ ] Open `cjoshmartin.com`. The Simon Malls tile shows the app screenshots.
- [ ] Open a blog post on the live site. Its header is unchanged.

### Done when

| ID | Result |
|---|---|
| P4-1 | No `contentImage` in the code, apart from this migration and old migration documents |
| P4-2 | Before and after screenshots of `/projects` and the six project pages match |
| P4-3 | The dry run lists exactly the documents that have the field (8 in each dataset), and a second run changes nothing |
| P4-4 | Share images still follow the site's order, proven by tests |

---

## Phase 5: Editors, Presentation and Vision

**Goal:** all 11 editors and both other tools match their mockups.

### Claude builds

**All editors**
- Document titles in Silkscreen, also for long titles, which are cut with "…".
- Tabs with an accent line under the active one, a left-aligned form and square inputs.
- SEO and Migration as boxes with a title.
- Folded panes show their title from top to bottom, such as "Blog posts · Developer".
- "No document selected" when nothing is open.

**Per editor**

| Editor | Changes |
|---|---|
| Blog post, Project | The design's help texts |
| Person, Testimonial | First and last name side by side from 600px |
| Testimonial | Photo, alt text and the home page card laid out as in the mockup |
| Service, Flex page | Help texts. Flex pages show their address, such as "Page: /flex/blog" |
| Medium, Technology | The note about unique titles and the `/projects?medium=…` filter |
| Redirect | The note that a new redirect needs a redeploy |
| Home, Site settings | Shorter help texts, and the note that Delete, Duplicate and Unpublish are removed |

- SEO fields show where the current value comes from, such as "Now using: Site settings › Default social image".

**Dialogs and other tools**
- Delete, discard and "can't delete yet" dialogs, toasts, date picker, image and reference menus in the new style.
- Presentation: toolbar, frame and "Documents on this page" in the new style.
- Vision: accent Fetch button, readable code colors and borders.
- The slug and full "Used on" list of testimonials belong to phase 6, because they need the new pages.

**Tests**
- Every document type has the tabs, fields and help texts of the design.
- The flex page address and the SEO "Now using" text.
- A check that the parts of Sanity's page that the stylesheet relies on still exist. It fails when a Sanity update renames them.

### Your checks

In the local **staging** workspace:

- [ ] Open one document of each type: blog post, project, service, flex page, person, testimonial, medium, technology, redirect, Home and Site settings. Compare each with its mockup.
- [ ] In a blog post, click every tab. The active one has a white line under it.
- [ ] Open a person. First and last name are next to each other. At iPhone size they are under each other.
- [ ] Open a testimonial. The home page card is under the photo and fits its box.
- [ ] Open **Home**, then the menu next to Publish. There is no Delete, Duplicate or Unpublish.
- [ ] Open a testimonial that a project uses and choose **Delete**. The dialog says which document uses it. Cancel.
- [ ] Add a Medium called `REP-240 test` and publish it. Then delete it.
- [ ] Open **Presentation** and click a title on the page. Its editor opens. Switch between Desktop and Mobile.
- [ ] Open **Vision** and run `*[_type == "project"]{title}`.
- [ ] At iPhone size, edit a title, pick a date and open an image menu. Everything fits and the Publish button stays visible.

After merging, on your real phone:

- [ ] Open a staging blog post and tap its title. The page doesn't zoom in, and the keyboard doesn't cover the field.

### Done when

| ID | Result |
|---|---|
| P5-1 | All 11 editors match their mockups, except the testimonial's slug and "Used on" list (phase 6) and the differences in section 5 |
| P5-2 | All dialogs, menus and messages use the new style |
| P5-3 | Presentation and Vision work and match the design |
| P5-4 | Screenshots of each editor at 375 and 1440px, and of one editor at all six widths |

---

## Phase 6: Testimonial pages (REP-239)

**Goal:** every testimonial has its own page, and the Studio shows where it is used. REP-239 is the spec. Only the slug script changes: it becomes a migration.

### Claude builds

**Studio**
- A required, unique slug, made from the first and last name, after the last name field.
- The "Used on" list: the testimonial's own page, Home, each project that uses it, and `/screen` if it is a project's first testimonial.
- Presentation opens the testimonial when you visit its page.

**Migration**
- Gives each testimonial without a slug `<first>-<last>`, such as `andy-fate`, including drafts.
- It stops without writing anything if two testimonials would get the same slug. A second run changes nothing.

**Site**
- `app/testimonials/[slug]/page.tsx`: the testimonial card, the person with their profile link, and links to the Developer projects that use it. No projects means no "Projects" section.
- The page works on phones: the card scales down and the person block goes under it.
- A real 404 for unknown slugs, page title, description, canonical address, `Review` structured data and sitemap entries.
- Before the slugs exist, nothing breaks and no testimonial page is listed.

**Tests**: the ones in REP-239: structured data, sitemap, slug migration and "Used on" list.

### What happens when you merge

The pages appear when the migration has run on production. You don't run anything. A revert removes the pages. The slugs stay on the documents and do no harm.

### Your checks

On the local site and Studio, both on staging:

- [ ] Open `/testimonials/andy-fate`. You see the card, Andy Fate's name, job title and relationship, and a link to their profile.
- [ ] If there is a "Projects" list, click a project. It opens.
- [ ] Open `/testimonials/nobody`. You get the 404 page.
- [ ] Open `/sitemap.xml` and search for `testimonials`. There are nine entries.
- [ ] Make the window as narrow as a phone. The card and text fit.
- [ ] In the Studio, create a testimonial with the first name `REP-239` and last name `Test`. Click **Generate** next to the slug. It becomes `rep-239-test`. Delete the testimonial.
- [ ] Open the testimonial of Andy Fate and click the "Used on" line. Its own page is first, then Home.
- [ ] Click its own page. It opens in Presentation. Change the quote: the page shows your edit. Discard the change.

After merging, when the "Sanity deploy" run is green:

- [ ] Open `cjoshmartin.com/testimonials/andy-fate` on your laptop and phone.
- [ ] Open the home page. The testimonials still rotate.

### Done when

| ID | Result |
|---|---|
| P6-1 | REP-239's AC-1 to AC-6 and AC-8 to AC-10 pass |
| P6-2 | REP-239's AC-7 passes with the migration instead of the script |
| P6-3 | The testimonial editor matches its full mockup, apart from the closed "Used on" list |

---

## Phase 7: Links (REP-280)

**Goal:** one page with every link for running the site, which you can edit in the Studio. `cjoshmartin.com/admin` opens it.

### Claude builds

**Data**
- A `studioLinks` document with groups, and links with a title, address and "Open in a new tab". Its ID is `private.studioLinks`, so it can't be read without logging in.
- It isn't in the sidebar, search or "+ Create". You only edit it on the Links page.
- A migration creates it in both datasets with the first list. If it already exists, the migration leaves it alone.

| Group | Links |
|---|---|
| Site | Home, Projects, Blog, Resume, Start a project, Design system, Screen, Sitemap |
| Studio | Production workspace, Staging workspace, Sanity project settings |
| Code and work | GitHub repo, Pull requests, Actions, Vercel, Linear (cjoshmartin.com project) |
| Analytics and search | Plausible, PostHog, Google Analytics, Google Search Console |

The addresses come from the mockup and REP-280. REP-280 says not to guess the Vercel, Plausible, PostHog and Search Console ones, so **you confirm those four in the checks below**. The list must not contain tokens or private share links, because it is in the repo.

**Links tool**, in `studio/components/links/`
- **View:** Silkscreen title, the design's cards with bracket links, and the address under each link. Other sites open in a new tab with `rel="noopener noreferrer"`. Links to the Studio open in the same tab.
- **Edit mode:** add, edit, delete and reorder links; add, rename, delete and reorder groups. Dragging works with mouse, touch and keyboard.
- Editing a link has Save and Cancel. Everything else saves right away. The design's sentence becomes: "Editing. Reordering, renaming and deleting save right away. Drag :: to reorder."
- Save checks for a title, an `https` address and duplicates. The page shows when saving failed and keeps what you typed.
- If the document changed in another tab, the page shows the new version and doesn't overwrite it.
- Loading, empty and error states, and a read-only view for people who can't edit.
- Draw the pixel icons this phase needs, such as grip and pencil.

**Site**
- `/admin` redirects to the Links page of the production workspace. It stays a temporary redirect.

**Tests**
- The first list: valid `https` addresses, no duplicates, four groups.
- Link rules: new tab or same tab, and `rel`.
- Edit actions: add, edit, cancel, delete, reorder and a conflict with another tab.
- The `/admin` redirect, and a migration that leaves an existing document alone.

### What happens when you merge

The site can deploy before the Studio does. Until the workflow is done, `/admin` may open a "tool not found" page. A revert removes the tool, but the Links documents stay.

### Your checks

In the local **staging** workspace:

- [ ] Click **Links** in the top bar. You see four groups with the links from the table.
- [ ] Click every link once. Each opens the right page. **Check Vercel, Plausible, PostHog and Search Console carefully** and tell Claude about wrong ones.
- [ ] Links to other sites open a new tab. **Production workspace** opens in the same tab.
- [ ] Click **Edit links**, then **+ Add link**. Enter `REP-280 test` and `https://example.com`. Click **Save**. The link appears.
- [ ] Edit it, change the title and click **Cancel**. The old title is back.
- [ ] Try to save the address `hello`. You get a clear message.
- [ ] Drag the link to another place. Reload the page. It is still there.
- [ ] Add a group, rename it, put a link in it and delete the group. It asks first.
- [ ] Delete the test link and click **Done**.
- [ ] At iPhone size, the cards are in one column. Edit and × are easy to tap, and dragging works.
- [ ] On the local site, open `/admin`. It goes to the Links page in production.

After merging, when the "Sanity deploy" run is green:

- [ ] Open `cjoshmartin.com/admin` on your laptop and phone. You land on Links.
- [ ] Open `cjoshmartin.com/admin` in a private window. You see Sanity's login and no links.
- [ ] On the hosted Studio, click **Staging workspace** on the Links page. Staging opens.

### Done when

| ID | Result |
|---|---|
| P7-1 | REP-280's acceptance list passes, with links in the document instead of in code |
| P7-2 | You confirmed all four addresses |
| P7-3 | The Links document can't be read without logging in, checked with a request that has no login |
| P7-4 | View and edit mode match the mockups, with screenshots at all six widths |

---

## 8. Risks

| Risk | What Claude does about it |
|---|---|
| A Sanity update breaks the rebuilt parts | Versions are pinned. Updating is a pull request, with tests that fail when Sanity renames something |
| You miss security fixes while updates are off | `studio/README.md` explains how to update. Claude can do it whenever you ask |
| The new top bar crashes | Sanity's own bar shows instead |
| The Dashboard behaves differently from localhost | Every phase has a check on the hosted Studio after merging |
| A migration goes wrong in production | It runs on staging first, then production is backed up, then it runs there |
| The theme builder is marked internal by Sanity | The version is pinned and tests check the exact colors |

## 9. Before phase 1 starts

1. Read sections 3 and 5, and tell Claude what you want to change.
2. Done: phases without their own ticket use `REP-240`.
3. Tell Claude to start phase 1.
