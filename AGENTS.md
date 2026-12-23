# The Mechanical Pelican

Day 5 of Advent of AI Slop · Pelican on a Bike

## Project files

- `src/art.ts` defines the SVG illustration and mechanical geometry.
- `src/main.ts` controls the rider, drivetrain, view modes and image export.
- `src/style.css` styles the page. Keep the desktop and mobile layouts usable.
- `screenshots/` contains the views linked from the README.

## Development

Use pnpm. Run `pnpm install --frozen-lockfile` and `pnpm dev` for local development. Run `pnpm build` before pushing. Resolve any type or build errors first.

Keep the site static and browser-only. Use relative paths for GitHub Pages and keep credentials out of the client.

Preserve the title, description, Open Graph metadata and the `src/badge.ts` script in `index.html`. Keep `<advent-badge day="5" name="Pelican on a Bike"></advent-badge>` and the sharing controls working. Update `public/preview.png` with a 1200 × 630 screenshot when the visual design changes.

Document external assets and data with source links in README.md. Keep the model, agent and available token usage in the production notes.

## Publishing

Push to `main` after the build passes. GitHub Pages uses GitHub Actions via `.github/workflows/pages.yml`. Verify the [published illustration](https://olgaiv39.github.io/advent-of-slop-05-pelican-on-a-bike/) after deployment. The owner handles calendar submission.
