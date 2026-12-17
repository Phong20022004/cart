# Online Invitation

A responsive digital invitation web app prototype built with Next.js, React and TypeScript.

## Features in this prototype

- Landing page for digital invitations
- Wedding, birthday, greeting, graduation, event and other invitation categories
- 34 wedding invitation designs across Vertical Wedding and Flip Wedding modes
- 34 birthday invitation designs with twelve new themed art directions: Pearl Balloon, Enchanted Garden, Disco Fever, Pink Champagne, Superhero Bash, Kawaii Dream, Midnight Galaxy, Tropical Fiesta, Vintage Postcard, Lavender Cake, Royal Celebration and Boho Picnic
- Matching birthday catalog thumbnails and live-preview visual skins for the twelve new birthday designs
- 34 birthday templates and 24 greeting-card templates
- Wedding editor fields for both families, lunar/solar dates, ceremony timeline, dress code, gallery, RSVP, guest wishes and gift QR details
- Twelve additional wedding visual themes: Jade Harmony, Cherry Blossom, Royal Sapphire, Champagne Garden, Vietnamese Heritage, Minimalist Editorial, Lavender Promise, Emerald Palace, Sunset Terracotta, Pearl Lace, Celestial Night and Lotus Serenity
- Template filtering
- Invitation editor with live preview and selectable design palettes
- Responsive wedding preview styles and motion-aware visual effects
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

## Project status

This repository contains the initial frontend prototype. Authentication, database persistence, image uploads, publishing, guest-facing invitation routes, and payments are not implemented yet.
- 24 event invitation designs with twelve additional visual themes: Aurora Conference, Black Tie Gala, Neon Tech Summit, Botanical Garden, Art Deco Premiere, Summer Festival, Minimal Editorial, Crimson Ceremony, Coastal Meetup, Royal Banquet, Creative Workshop, Midnight After Hours.
- Dedicated event catalog artwork and live-preview styling for the twelve new event templates.


- 24 anniversary invitation designs with twelve additional milestone themes: Diamond Jubilee, Ruby Romance, Sapphire Soirée, Pearl Anniversary, Golden Chapter, Silver Elegance, Vintage Memories, Blooming Years, Midnight Toast, Heritage Celebration, Milestone Mosaic and Forever in Bloom.
- Dedicated anniversary catalog artwork and live-preview skins for all twelve new designs, reusing the existing anniversary editor fields for dates, venue, guest details, timeline, memories, RSVP and thank-you message.
