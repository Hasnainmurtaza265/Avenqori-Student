# AVENQORI Student Dashboard

A React + Vite student dashboard prototype recreated around the supplied AVENQORI reference screenshot. It includes a responsive dashboard, reusable components, course progress interactions, tutor discovery demo, class list, notifications, profile/settings forms, planner checklist, messaging UI, and a clearly labelled AI demo interface.

## Requirements
- Node.js 18+ (or a compatible current Node.js release)
- npm

## Install and run
```bash
npm install
npm run dev
```

Open the local URL printed by Vite (normally http://localhost:5173).

## Production build
```bash
npm run build
npm run preview
```

## Demo data and integrations
- Demo course data is in `src/data/demo.js`.
- Course progress, theme preference, and selected UI state are persisted locally where applicable.
- The AI Tutor is now a full-page route (`/ai-tutor`) accessible from the sidebar. It sends prompts to `POST /api/ai/tutor` using `VITE_API_URL`; configure the backend route and keep provider API keys server-side. If the route or AI provider is not configured, the page displays a connection/error message rather than a fake AI reply.
- Tutor booking, payment upgrade, class join, and other external actions are front-end demonstrations. Connect these to your AVENQORI Express API for real authentication, booking, payment, messaging, video rooms, and persistent student records.
- The supplied reference image is included at `src/assets/dashboard-reference.jpg` for implementation reference.

## Project structure
```text
src/
  assets/
  components/
  context/
  data/
  layouts/
  pages/
  App.jsx
  index.css
  main.jsx
```
