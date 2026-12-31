# Wanderly

A website for planning group trips together: votes, shared expenses, itineraries and packing.

Live demo: https://wanderly-one-kappa.vercel.app (press **Open the demo account** on the login page)

## Run it

```bash
npm install
npm run demo
```

The demo uses sample trips in the browser, so it needs no backend and no account.

| Command | What it does |
| --- | --- |
| `npm run demo` | Runs the site locally with sample data |
| `npm run build:demo` | Builds the demo version (this is what is deployed) |
| `npm run dev` | Runs the site against a backend, set in `.env` (see `.env.example`) |
| `npm run build` | Builds the version that uses a backend |

Built with React, Vite and Tailwind CSS.
