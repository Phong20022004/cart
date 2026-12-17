# Online Invitation

A responsive digital invitation web app prototype built with Next.js, React and TypeScript.

## Features in this prototype

- Landing page for digital invitations
- Wedding and birthday categories
- 129 wedding invitation templates, plus templates for birthday and other event categories
- Template filtering by category, name, recommendation, package, and code
- Invitation editor with live preview, vertical-scroll and page-flip wedding modes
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

- 129 selectable wedding designs, including floral, classic, Vietnamese-inspired, East Asian-inspired, modern editorial, botanical, royal, minimalist, cinematic and fine-art themes.
- 20 additional coordinated themes with matching catalogue thumbnails, cover pages and inside pages.

## Project status

This repository contains a frontend prototype with an expanded 129-design wedding collection. Authentication, database persistence, image uploads, publishing, guest-facing invitation routes, and payments are not implemented yet.