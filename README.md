# CART — Online Invitation

A responsive digital invitation web app prototype built with Next.js, React and TypeScript.

## Premium invitation collection

The catalog is intentionally limited to six invitation categories and 235 Premium designs:

| Category | Premium templates |
|---|---:|
| Wedding / Thiệp cưới | 50 |
| Graduation / Thiệp tốt nghiệp | 37 |
| Birthday / Thiệp sinh nhật | 37 |
| Event / Thiệp sự kiện | 37 |
| Anniversary / Thiệp kỷ niệm | 37 |
| Greeting Cards / Thiệp chúc mừng | 37 |
| **Total** | **235** |

Other invitation categories are excluded from the selectable catalog. All displayed templates are labeled Premium. The collection includes dedicated catalog artwork and live-preview skins for the expanded designs.

## Main features

- Wedding editor with Vertical Wedding and Flip Wedding presentation modes.
- Wedding details for both families, solar/lunar dates, ceremony and reception times, venue, maps, dress code, timeline, photo gallery, RSVP, guest wishes and gift QR details.
- Birthday editor with celebrant portrait, milestone message, date/time, venue, map, countdown and optional contact details.
- Graduation invitation with ceremony details, program and guest confirmation content.
- Event invitation with personalized guest information, schedule, gallery, RSVP and thank-you message.
- Anniversary invitation with envelope-style cover, memory gallery, letter, milestone timeline, venue and RSVP.
- Greeting card with gift/flower cover, recipient and sender, wishes, highlight message, photo gallery and closing note.
- Search, category filters, Premium filter, sorting, live preview and editable design palettes.
- Responsive layouts and reduced-motion support.

## Prototype limitations

- RSVP and guest wishes currently use browser-local storage; cross-device collection and owner dashboards require a backend.
- Password protection is a frontend demonstration only. Do not use it to protect real invitations until server-side verification, rate limiting and expiring sessions are implemented.
- QR images and gallery media are configured by URL; upload management requires backend storage.
- Authentication, database persistence, publishing, public guest-facing invitation routes and payments are not fully implemented.

## Requirements

- Node.js 20.9 or newer
- npm

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Project status

The six-category, 235-template Premium catalog is implemented on the feature branch. Build and browser QA must still be run before production release.


## Shared particle effects
- One reusable particle overlay powers all six invitation categories with category-specific symbols and motion: graduation, birthday, event, anniversary, greeting, and wedding.
- Preview controls offer Off / Light / Medium / High intensity plus a manual effect trigger.
- Intensity preference is stored locally in the browser. Particle animation respects reduced-motion preferences and is disabled when Off is selected.
- Current implementation is a front-end preview effect; published invitation persistence and cross-device settings require a backend.
