# Code-B MIS & Invoicing System — Landing Page

Frontend-only landing page for the Code-B MIS & Invoicing System internship project.

**Stack:** React.js + Vite + Bootstrap 5 + Custom CSS + JavaScript

This version implements **only the Landing Page**. Login, Register, Dashboard, backend,
database, and other MIS modules are intentionally out of scope and will be added later.

## Getting Started

```bash
npm install
npm run dev
```

The app will be available at `http://localhost:5173`.

To build for production:

```bash
npm run build
npm run preview
```

## Project Structure

```
codeb-mis/
├── index.html
├── package.json
├── vite.config.js
├── public/
│   └── favicon.svg
└── src/
    ├── main.jsx
    ├── App.jsx
    ├── index.css
    └── components/
        ├── Navbar.jsx
        ├── Hero.jsx
        ├── Features.jsx
        ├── About.jsx
        ├── Benefits.jsx
        ├── CallToAction.jsx
        └── Footer.jsx
```

## Sections Implemented

1. Sticky responsive Navbar (Home, Features, About, Contact + Get Started button)
2. Hero section with heading, subtitle, description, two CTAs and an invoice/MIS-style illustration
3. Features grid — 8 module cards (Client, Group & Chain, Brand, Subzone, Estimate, Invoice, Payment, Automated Invoice Generation)
4. About section
5. Benefits section
6. Call-To-Action section
7. Footer with quick links, contact info and copyright

## Notes for Future Development

- Add React Router when Login/Register/Dashboard pages are introduced.
- Backend, database and authentication are **not** part of this deliverable.
- Design tokens (colors, fonts, spacing) are centralized in `src/index.css` for easy theming.
