# CART — Online Invitation Studio

A responsive digital invitation builder built with Next.js, React and TypeScript.

## Current template collection

- 10 invitation categories: wedding, birthday, grand opening, first birthday, graduation, anniversary, engagement, event, longevity and housewarming.
- **212 template cards** in total, including **60 wedding invitation designs** and **64 graduation invitation designs**.
- Wedding styles span floral, royal, minimalist, traditional, cinematic, botanical, vintage and luxury themes, with 20 newly added designs.
- Graduation styles span classic diploma, editorial, yearbook, cinematic, botanical, modernist, luxury, campus nostalgia and contemporary palettes.
- Search, category filtering, featured templates, package filtering and sorting.
- Live invitation editor with cover/inside preview, typography controls and five graduation presentation layouts: classic, yearbook, ticket, cinematic and editorial; wedding invitations support vertical-scroll and interactive flip-book modes.
- Graduation content fields for graduate name, school/major, class, date, venue, map, schedule, portrait/gallery, gratitude, future message and background audio.
- Guest list CSV import and optional Google Drive Picker integration (requires environment configuration).
- Local draft saving and browser-side RSVP / guestbook demonstrations.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Google Drive configuration

See [GOOGLE_DRIVE_SETUP.md](./GOOGLE_DRIVE_SETUP.md). Required environment variables:
`NEXT_PUBLIC_GOOGLE_API_KEY`, `NEXT_PUBLIC_GOOGLE_CLIENT_ID`, and `NEXT_PUBLIC_GOOGLE_APP_ID`.

## Prototype limitations

- Drafts, RSVP responses and guestbook messages are currently stored in the visitor's browser; they are not synchronized across devices.
- Password protection is UI-only and is not securely verified by a server.
- Public invitation publishing, authentication, database persistence, image uploads, automated guest-open tracking and payments still require backend services.
- Do not use the current password setting to protect real invitations until server-side verification, rate limiting and expiring sessions are implemented.
