# Shotwell Robotics

The company website for Shotwell Robotics. The page presents the site QA/QC product for general contractors. The interactive drawing pairs each site visit with findings and dimension drawings. Four illustrations show the steps from a site scan to an RFI draft. The drywall application robot has one link in the footer.

**Production:** https://shotwellrobotics.com

## Local preview

This is a static HTML, CSS, and JavaScript site. No build step or package installation is required. Serve the directory over HTTP so the JavaScript modules load:

```sh
python3 -m http.server 8766 --bind 127.0.0.1
```

Then visit http://localhost:8766.

## Editing

- `index.html`: page content, metadata, and contact links.
- `styles.css`: responsive layout and visual styles. The page looks like a marked-up drawing on white paper: dark scan points, blue plan lines, and amber markup.
- `scan.js`: the sheet. It builds an invented floor as a LiDAR point cloud and draws the plan, the photo route, and the issues on it. It also runs the visit buttons, the layer buttons, the issue list, and the draft.
- `floor-plan.js` draws the opening architectural plan using the same floor dimensions, planned walls, doors, windows and grid as the scan. Unit numbers and fixture symbols are illustrative.
- `floor-model.js`: the optional 3D view. Uses the same walls, openings, scan points, visits and findings as the drawing sheet. Loaded on first use.
- `grid.js`: lights up the intro grid under a hovering pointer.
- `privacy/index.html`: the privacy notice. Keep it in step with the tracking that the page loads.
- `assets/` contains Shotwell branding, the typeface, the link-preview image, and the four workflow illustrations in `workflow.svg`.
- `assets/partition.svg` illustrates finding 1 before drywall goes up. The comparison uses the same drawing for both positions. Keep the offset and grid label in sync with the example in `scan.js`.
- `assets/floor-stack.svg` highlights Level 2 beside the closing scan request.

The page does not load `robots.js` or `assets/icons/`. They stay in the repository for a future page about the drywall robot.

The scan request buttons open an email draft to `hello@shotwellrobotics.com`. The closing button includes a short message about scanning one floor. `contact.js` copies the displayed address or selects it for manual copying if the browser blocks clipboard access. There is no form backend and no collection of submissions on this site.

### Tracking

`index.html` loads the RB2B visitor identification script, with the same key as shotwell.ai. RB2B may identify US-based visitors and their business profiles. The script loads only when the hostname is `shotwellrobotics.com`, so a local preview sends nothing. The page loads nothing else from other sites. If you add or remove a tracking service, update `privacy/index.html` in the same commit.

### Rules for the content

- All data on the page is invented. The floor, the visits, and the issues use no project data. The legend below the floor has a note that says so. Keep this note.
- Do not name a customer or quote a customer call without written permission.
- Use the words of the product. The issue states are "Needs a field check", "Could not measure", and "Close to plan". The decisions are Confirm, Escalate, Snooze, and Not relevant. They come from `pilot/gc-issues.mjs` in `shotwellai/qc`.
- Do not state a measurement accuracy. Do not claim an integration that the product does not have. Today, Escalate writes a draft Observation or RFI that the team sends through its own system.
- The drywall robot is a concept in development. Do not state dimensions or performance for it.
- Keep the page short. Add a section only when the sheet cannot show the point.

### Motion

The sheet opens directly above the Level 2 plan. The camera moves in immediately and tilts as the dimensions and labels fade. The scan rises through the remaining linework while the photo route traces the walk. The findings appear as the camera settles into a slow turn. Dragging the floor or using the sheet controls skips the rest of the opening. A visit button changes the floor and the issue list to that date. With reduced motion, the sheet opens directly on the completed scan. The animation pauses off screen and while the tab is hidden.

The button at the lower left switches between the scan and a solid 3D model. The model renders on demand. Drag to rotate and use the lower-right controls to zoom toward the selected finding or reset the view. Switching back resumes the scan and preserves the sheet controls.

## Deployment

GitHub Pages publishes the root of `main`. Push a commit to deploy; check the repository's Actions tab for the Pages build. `.nojekyll` disables Jekyll processing. `CNAME` sets the canonical domain to `shotwellrobotics.com`.

DNS is managed at Porkbun:

| Name | Type | Value |
| --- | --- | --- |
| @ | A | 185.199.108.153 |
| @ | A | 185.199.109.153 |
| @ | A | 185.199.110.153 |
| @ | A | 185.199.111.153 |
| www | CNAME | shotwellai.github.io |

GitHub Pages provisions the HTTPS certificate and redirects `www` to the canonical apex domain. No API keys are needed to edit or deploy the site, and credentials must never be committed.

## Assets and attribution

- Floor: geometry made in `scan.js`. No scan data, photographs, or drawings from a project.
- 3D floor renderer: Three.js 0.180.0 in `assets/vendor/three/` (MIT license included).
- Not loaded by the page: the procedural robot model in `robots.js`.
- Shotwell logo and favicon: existing company brand assets from `shotwellai/website`. The favicon files are the same set that shotwell.ai uses.
- Typeface: Archivo (variable width and weight), as the unmodified Latin WOFF2 subset from [Fontsource](https://fontsource.org/) (`@fontsource-variable/archivo` 5.3.1). It uses the SIL Open Font License 1.1. The license file is in `assets/fonts/`.
- Link-preview image: `assets/og.png`, a 1200 × 630 capture of the headline and the sheet.
- Not loaded by the page: the [Lucide](https://lucide.dev) icons in `assets/icons/` (ISC license included).

## Checks before publishing

Check desktop and mobile layouts, keyboard and touch use, contact links, and horizontal overflow. Verify that the sheet plays its sequence and that each layer button hides and shows its layer. Verify that each visit button changes the floor and the issue list, that each issue shows its details, and that Escalate opens the draft. Verify the reduced-motion frame. Confirm `https://shotwellrobotics.com` and `https://www.shotwellrobotics.com` resolve after any DNS changes.
