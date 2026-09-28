# yancygarcia.com

Personal site for Yancy Garcia — Founder @ Brevmont.

Positions sales systems, outbound acquisition, and AI sales tools — not freelance web design.

## Stack

- Static HTML + vanilla CSS (no framework)
- Deployed on Vercel
- Fonts: Inter via Google Fonts
- OG image: SVG source rendered to PNG via `sharp`

## Structure

- `index.html` — homepage
- `portfolio.html` — Worked With / selected experience (`/portfolio`)
- `styles.css` — design system
- `og-yancygarcia.png` / `og-yancygarcia.svg` — Open Graph card (1200x630)
- `d/` — historical site/catalog demos (not linked from public nav)
- `vercel.json` — legacy-route redirects and cache headers

## Design tokens

- Charcoal `#0F1419` (bg)
- Bone `#F8F6F1` (fg)
- Yellow `#E8FF00` (accent)
- Inter 600/700 headings, Inter 400 body

## Regenerate OG PNG from SVG

```
node -e "require('sharp')('og-yancygarcia.svg').png().toFile('og-yancygarcia.png')"
```

Then copy to `og-image.png` if needed.

## Deploy

Pushes to `main` auto-deploy to production at `https://yancygarcia.com`.
