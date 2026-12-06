# KirayaKavach Web

Angular frontend for **KirayaKavach**, an AI rental agreement red-flag scanner for India. Upload a rental agreement PDF and get a clause-by-clause report that flags risky clauses in plain English.

**Live app:** https://kirayakavach.vercel.app
**Backend repo:** https://github.com/Jayaraj-BS/Kirayakavach-API

> Information tool only, not legal advice. Please use sample agreements, not real personal documents, while the project is in testing.

## Screenshots

| Landing page | Scan results |
|---|---|
| ![Landing](docs/landing.png) | ![Results](docs/results.png) |

*(Add your screenshots to a `docs/` folder.)*

## Features

- Interactive landing page: live example that rotates through real clause types, common rental traps, how it works, and a comparison against general chatbots
- Drag-and-drop PDF upload with validation
- Results with a risk summary (high risk, review, looks fine), filters, and expandable clauses showing explanation, risk reason, suggested fairer wording and the related law section
- Clear error messages, for example when a non-rental document is uploaded
- Sticky header with smooth-scroll navigation and a mobile menu
- Responsive layout for desktop, laptop, tablet and mobile
- Respects reduced-motion settings

## Tech stack

- Angular (standalone components, signals, built-in control flow)
- TypeScript, SCSS
- `HttpClient` talking to the NestJS API
- Hosted on Vercel

## Run locally

Requires Node.js 20+ and the Angular CLI. Run the [backend](https://github.com/Jayaraj-BS/Kirayakavach-API) first on port 3000.

```bash
git clone https://github.com/Jayaraj-BS/Kirayakavach-Angular.git
cd Kirayakavach-Angular
npm install
ng serve
```

Open `http://localhost:4200`.

## Configuration

The API URL lives in the environment files:

| File | Used for |
|---|---|
| `src/environments/environment.development.ts` | `ng serve`, points to `http://localhost:3000` |
| `src/environments/environment.ts` | production build, points to the Render URL |

The frontend holds no API keys. All AI calls happen on the backend.

## Build

```bash
ng build
```

Output goes to `dist/kirayakavach.vercel/browser`.

## Deployment

Deployed on Vercel:

- Framework preset: Angular
- Build command: `ng build`
- Output directory: `dist/kirayakavach.vercel/browser`

Every push to `main` redeploys automatically. The backend runs on Render's free tier, so the first scan after a period of inactivity can take about a minute.

## Roadmap

- [ ] Downloadable PDF report of results
- [ ] "Try a sample agreement" button
- [ ] Installable PWA
- [ ] Loading skeletons and a "server waking up" message

## Author

**Jayaraj BS**: 
[LinkedIn](https://www.linkedin.com/in/jayaraj-bs/) 
[GitHub](https://github.com/Jayaraj-BS)
