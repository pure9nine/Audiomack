# Audiomack Welcome Emails

Two responsive, table-based HTML emails built from the Figma file *AM — Emails — In Apps* (frames `AM-Email-Welcome-1` and `AM-Email-Welcome-2`).

| Email | File | Plain-text | Purpose |
|---|---|---|---|
| Welcome 1 | `welcome-1.html` | `welcome-1.txt` | "You're in, {Name Title}. Now press play." Email verified, CTA, 3 tracks to play, second CTA |
| Welcome 2 | `welcome-2.html` | `welcome-2.txt` | "Good start, {Name Title}. Let's make it yours." Follow artists / save for offline, CTA, 3 artists to follow |

Images live in `images/` (2x PNGs): `logo`, `play`, `artwork`, `avatar`, `badge-app-store`, `badge-google-play`.

## Build approach

- **Layout:** nested tables with inline CSS, 560px max width, fluid below 600px. A single column, so it holds up even where `@media` is stripped (Gmail app, Outlook).
- **Mobile:** padding drops to 20px, headline to 22px, the hero placeholder (Welcome 2) from 230px to 164px. Track and artist rows stay side by side.
- **Fonts:** Helvetica / Arial throughout (no web fonts).
- **Buttons:** bulletproof. CSS gradient in modern clients. In Outlook, VML rounded rectangles with a flat orange fill, because Outlook can't render gradients.
- **Dark mode:** always dark (`color-scheme: dark only`, plus `[data-ogsc]` overrides for clients that recolour).
- **Images:** SVGs from Figma were converted to PNG, since most clients block SVG. Rounded corners and circles are baked into the artwork and avatar PNGs so Outlook shows them rounded too.
- **Hero (Welcome 2):** the grey 560×230 block is a placeholder. Replace its `<td class="hero">` with an `<img>` when artwork is ready.
- **Design fix:** in the Figma frame for Welcome 2 the footer overlaps the third artist row. The build gives that row proper spacing.

## Spam / deliverability hygiene in the HTML

- Clean, small markup (about 14–17 KB per email) with a healthy text-to-image ratio.
- Alt text on every image, a hidden preheader, and a plain-text version of each email.
- No JavaScript, forms or URL shorteners. No all-caps or spammy copy.
- A visible unsubscribe link.

## Accessibility (checked against the Resend `email-best-practices` skill)

- `lang` and `dir` on `<html>` and on the direct children of `<body>`.
- Specific `<title>`, one `<h1>`, `<h2>` for sections, and `role="presentation"` on layout tables.
- Linked images have descriptive alt text. "Follow" links carry visually hidden artist names ("Follow Seyi Vibes").
- Text contrast is 4.5:1 or better.

## Placeholders to replace before sending

Text is kept as in the design. Swap these tokens for your sending platform's syntax:

| Token | Used for |
|---|---|
| `{Name Title}` | Recipient name in the headline (both emails) |
| `{Logo URL}` | Logo link |
| `{CTA URL 1}`, `{CTA URL 2}` | Welcome 1 buttons |
| `{Track URL 1..3}` | Welcome 1 artwork and play buttons |
| `{CTA URL}` | Welcome 2 "Follow Your Favorites" button |
| `{Artist URL 1..3}`, `{Follow URL 1..3}` | Welcome 2 avatars and Follow buttons |
| `{App Store URL}`, `{Google Play URL}` | Footer badges |
| `{Unsubscribe URL}` | Footer unsubscribe link |

Placeholder content from the design (still in the build): "CTA Button", "Discover new music title", the repeated Rayvanny / Sensema track, "Loren ipsum title", and the repeated Seyi Vibes / 827,838 Followers artist.

## Before you send

1. **Host images publicly.** `src` paths are relative (`images/...`). Change them to absolute URLs on your CDN or sender.
2. **Outlook button widths are fixed** (166px and 240px). Re-check them if the copy changes.
3. **Test in real clients**, including dark mode in Outlook, Gmail and Apple Mail (Litmus or Email on Acid). Only desktop and a 375px mobile width were checked in a browser, not in mail clients.
4. **Authenticate the sending domain** with SPF, DKIM and DMARC. This matters more for inbox placement than the HTML.
5. **Set `List-Unsubscribe` and `List-Unsubscribe-Post` (one-click) headers.** Gmail and Yahoo require them for bulk mail, and they're set in the sending platform, not in the HTML.
6. **Decide on a mailing address.** The footer is built as designed ("Copyright 2026 Audiomack Inc.") with no physical address, which CAN-SPAM normally requires for US marketing email.
7. Run a seed-list or mail-tester spam check, and warm up volume if the domain or IP is new.

## Notes on tooling

- The `.claude/skills/` folder in this directory comes from installing `resend/resend-skills` (`npx skills add resend/resend-skills`). It's for Claude Code only and not part of the emails. Delete it or git-ignore it if you don't want it in the repo.
