# Online Invitation

A responsive digital invitation web app prototype built with Next.js, React and TypeScript.

## Features in this prototype

- Landing page for digital invitations with 10 browsable invitation categories.
- Wedding and birthday categories
- 259 template cards across 10 categories, including 105 wedding invitations and 48 graduation invitations.
- Template filtering
- Invitation editor with live preview, vertical-scroll and flip-book wedding presentation modes.
- Optional password-protection settings UI (prototype only)

## Requirements

- Node.js 20.9 or newer
- npm

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Important security note

Password protection is currently a frontend demonstration only. The password is not persisted, hashed, or verified by a server. Do not use this prototype to protect real invitations until a backend password-verification endpoint, rate limiting, and expiring authenticated sessions have been implemented.

## Wedding collection

- 105 selectable wedding designs, including floral, classic, Vietnamese-inspired, East Asian-inspired, modern editorial, botanical, royal, minimalist and cinematic themes.
- Matching cover, inside-page and catalogue palettes for each wedding theme.

## Project status

This repository contains the initial frontend prototype. Authentication, database persistence, image uploads, publishing, guest-facing invitation routes, and payments are not implemented yet.