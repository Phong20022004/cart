# CART — Online Invitation

A responsive digital invitation web app prototype built with Next.js, React and TypeScript.

## Features in this prototype

- Invitation categories for wedding, birthday, graduation, congratulations, grand opening, first birthday, anniversary, engagement, events, longevity and housewarming
- 109 wedding invitation templates
- 107 birthday invitation templates
- 36 congratulations invitation templates
- Template filtering by category, name, recommendation, package and code
- Invitation editor with live preview
- Wedding presentation modes: vertical scrolling and interactive page-flip layout
- Event-specific fields for recipient, achievement, date, venue, photos and greeting messages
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

Password protection is currently a frontend demonstration only. The password is not persisted, hashed or verified by a server. Do not use this prototype to protect real invitations until a backend password-verification endpoint, rate limiting and expiring authenticated sessions have been implemented.

## Project status

This repository contains a frontend prototype with expanded wedding, birthday and congratulations template collections. Authentication, database persistence, image uploads, publishing, guest-facing invitation routes and payments are not implemented yet.


## Special events collection

- 36 selectable event invitation designs covering conferences, galas, workshops, technology summits, festivals, networking, awards, launches, exhibitions, charity events and cultural celebrations.
- 24 additional event themes have coordinated catalogue cards and live cover/inside-page palettes.
- Event editor fields support organizer, event type, date and time, venue, map, speaker, dress code, agenda, registration link, contact details, poster and background audio.
