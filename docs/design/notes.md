# Design reference: monument.tv

Captured 2026-12-12 from the live site at 1440x900 and 390x844. Screenshots of the reference are next to this file (`reference-desktop.png`, `reference-mobile.png`). This is a study of the visual language, not a copy of the content.

## What makes it look the way it does

**Type.**
- Display type is a very condensed grotesque ("obviously-narrow"), set **uppercase**, at enormous sizes (a headline measured 51px with a 43px line height, so leading is about 0.85 of the size), with negative tracking (about -0.02em). The letters are tall and narrow and nearly touch.
- Micro labels ("YOUR NAME", "SCROLL FOR MORE") are the same condensed family at 10.5px, uppercase, tracked slightly out, used as captions and form labels.
- Editorial paragraphs are a text serif, warm and bookish, set in short measures (three or four words per line in the tagline), which is what stops the page feeling like a poster and gives it a magazine voice.
- There are only those two voices: condensed caps shouting, serif murmuring. No middle-weight UI sans anywhere.

**Colour.** A warm cream paper (`#EEE3D1`) over near-black (`#020202`), with one loud accent (`#F85E34`, an orange-red) and a deep oxblood (`#760000`) used as a large flat field. Secondary accents are sparing: sky (`#3B758B`), amber (`#F8A351`), moss (`#48B469`). Black on cream and cream on black are the only text pairings that carry body copy.

**Space and grid.** Full-bleed blocks that meet edge to edge, with content pinned to the outer edges rather than centred in a container. A thin vertical rail on the left carries rotated micro text. Big empty fields sit next to dense type blocks, so the page breathes unevenly on purpose.

**Shape.** Corners are square everywhere (border radius 0). Panels are hard-edged rectangles with 1px hairlines, and large diagonal clips cut across the composition. Images are full-bleed and unmasked, with type layered over them.

**Controls.** Buttons are rectangles with a 1px border and an uppercase micro label, either cream-on-black or black-on-cream, with a flat accent fill for the primary action. No shadows, no gradients, no glass.

**Motion.** Restrained: content arrives with a short fade and a small rise, and hover states swap the fill rather than moving anything.

## How that maps onto this app

| Reference | Applied here |
| --- | --- |
| Condensed uppercase display | `font-display` (Anton) for page titles, event names and the big numbers |
| Serif editorial voice | `font-serif` (Newsreader) for descriptions, taglines and prices |
| Micro uppercase labels | `label` class at 10.5px, tracked out, used for every form field and caption |
| Cream paper + near-black | Page surface cream, text near-black, inverted panels for emphasis |
| One loud accent | Flame `#F85E34` for primary actions and the live/sold-out states |
| Square corners, hairlines | Radius 0 across cards, inputs and buttons; 1px borders |
| Full-bleed, edge-pinned | Header and sections run edge to edge with a hairline rule; content sits on a wide max-width grid |
| Diagonal energy | A clipped diagonal band behind the dashboard header |
| Restrained motion | Fade-and-rise on mount, fill swaps on hover, 150-250ms |

Accessibility kept: body copy stays near-black on cream (contrast well above 4.5:1), the accent is only used for large text or with black text on it, and every interactive element keeps a visible focus ring.
