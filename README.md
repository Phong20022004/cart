# CART — Online Invitation

A responsive digital invitation web app prototype built with Next.js, React and TypeScript.

## Features in this prototype

- Invitation categories for wedding, birthday, graduation, congratulations, grand opening, first birthday, anniversary, engagement, events, longevity and housewarming
- 109 wedding invitation templates
- 107 birthday invitation templates
- 36 congratulations invitation templates
- 84 special event invitation templates across conferences, galas, festivals, workshops, product launches and networking events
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

- 122 selectable event invitation designs spanning conferences, galas, workshops, technology summits, festivals, networking, awards, launches, exhibitions, charity events, cultural celebrations and corporate gatherings.
- Every event design has its own coordinated catalogue-card palette and matching live invitation cover/inside-page theme.
- Event editor fields support organizer, event type, date and time, venue, map, speaker, dress code, agenda, registration link, contact details, poster and background audio.

- 20 new event styles extend the collection to 122 designs, including gala dinners, art gatherings, summits, festivals, premieres, charity events and rooftop receptions.
