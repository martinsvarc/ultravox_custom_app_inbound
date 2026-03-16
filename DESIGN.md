# DESIGN.md
> The visual language and philosophy. Every decision passes through this.

---

## The Philosophy

One question before shipping anything:

> *Does this create any question in the user's head?*

If yes — it's not done. Strip it back until the question disappears.

The platform removes thinking. Removes effort. Creates peace, not panic.  
Not a dashboard you manage. A place you want to open.

**The complexity trap:** Every platform that starts clean ends up cluttered the same way. A feature gets added. Then another. Then a button to manage the features. Then a settings page for the buttons. The antidote isn't saying no to features — it's asking the right question before every addition.

---

## The Four Filters

Every design decision passes through these. Not as a checklist — as a way of seeing.

1. **Clarity or confusion?** One clear path forward. If someone has to figure out where to look — it's confusion.
2. **Friction or flow?** Every extra tap, field, decision is friction. Zero distance between intention and action.
3. **Calm or stress?** Generous space. Quiet colors. Nothing demanding attention.
4. **Essential or nice-to-have?** If you can achieve the core purpose without it — cut it. Ruthlessly.

---

## Design Tokens

```css
:root {
  --black:        #0b0b0b;   /* page background */
  --dark:         #111111;   /* sidebar */
  --carbon:       #1a1a1a;   /* cards */
  --graphite:     #262626;   /* borders, inactive elements */
  --ash:          #3a3a3a;   /* hover borders, muted elements */
  --whiskey:      #FFDE59;   /* primary accent — use sparingly */
  --whiskey-glow: #FFE57A;   /* hover state for whiskey elements */
  --amber:        #e2a64b;   /* secondary warm accent */

  --text-primary:   #f0ece4; /* main text */
  --text-secondary: #8a8278; /* supporting text */
  --text-muted:     #4a4642; /* timestamps, labels, de-emphasized */

  --serif: 'Playfair Display', Georgia, serif;
  --sans:  'DM Sans', sans-serif;

  --radius:    8px;
  --radius-sm: 5px;
}
```

---

## Typography

**Playfair Display** — headlines, outcomes, anything with emotional weight, the "voice"  
**DM Sans** — body, UI, labels, inputs, everything functional

### Usage rules:
- Outcome words (Transferred, Booked, Disqualified) → Playfair, large, colored
- Page titles → Playfair, ~1.8rem, weight 500
- Section tags → DM Sans, 0.62rem, 600 weight, 0.2em letter-spacing, all caps, whiskey color
- Body text → DM Sans, 0.82rem, weight 300, line-height 1.6–1.7
- Labels → DM Sans, 0.68–0.72rem, weight 500–600, letter-spacing 0.12–0.16em, uppercase
- Numbers in stats → Playfair, large (2–2.4rem), weight 400

---

## The Grain Texture

**Do not skip this.** It's what gives the UI the velvet/whiskey feel instead of flat dark.

```css
body::after {
  content: '';
  position: fixed;
  inset: 0;
  background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)' opacity='1'/%3E%3C/svg%3E");
  opacity: 0.032;
  mix-blend-mode: overlay;
  pointer-events: none;
  z-index: 9999;
}
```

---

## Component Patterns

### Cards
```
background: var(--carbon)
border: 1px solid var(--graphite)
border-radius: var(--radius)
padding: 28px
```
On hover (for clickable cards): border-color → var(--ash), background slightly lighter

### Section tags (above headlines)
```
font-size: 0.62rem
font-weight: 600
letter-spacing: 0.2em
text-transform: uppercase
color: var(--whiskey)
margin-bottom: 10px
```

### Primary button (CTA)
```
background: var(--whiskey)
color: var(--black)
border-radius: var(--radius-sm)
font-weight: 600
hover: translateY(-1px) + box-shadow: 0 4px 16px rgba(255,222,89,0.25)
```

### Toggle switch
- Track: graphite when off, whiskey when on
- Thumb: text-muted when off, black when on
- Border: matches track color
- Transition: 0.2s ease on both track and thumb

### Inputs
```
background: var(--graphite)
border: 1px solid var(--ash)
color: var(--text-primary)
font-family: var(--sans)
font-weight: 300 (body text in inputs)
```

---

## Call Log Row — The Hierarchy

This is the most important pattern in the app. The order of visual dominance:

1. **Outcome word** — Playfair, ~1.15rem, color-coded. This is what you see first.
   - Transferred → `var(--whiskey)`
   - Booked → `#4caf76`
   - Disqualified → `var(--text-muted)`
   - Dropped → `#e07555`
2. **Sub-outcome** — tiny, muted. Who it went to or why disqualified.
3. **Name** — DM Sans, medium weight
4. **One-liner** — DM Sans 300, secondary color. The single most important context fact.
5. **Time** — muted, right-aligned
6. **GHL link** — there when needed, invisible at a glance

### Grid layout:
```
grid-template-columns: 140px 1fr auto
```
Left = outcome block, Middle = name + oneliner, Right = time + link

---

## Stats Bar

Bare numbers. No cards. No boxes.
Numbers in Playfair, large. Labels in DM Sans, uppercase, muted.
Separated by 1px vertical lines, not gutters or cards.

---

## Sidebar

```
width: 220px
background: var(--dark)
border-right: 1px solid var(--graphite)
```

Nav items: simple, no icons. Active state = graphite background + whiskey dot.  
Brand: Playfair for the name, whiskey section tag above it.  
Footer: status dot (green, glowing) + "Agent online" — the one real-time signal Rodrigo needs.

---

## Spacing

- Main content padding: 48px top, 52px horizontal
- Card padding: 28px
- Section margin: 40px below page header, 20px between cards
- Gap between call rows: 3px (tight list feel, not separated cards)

---

## What This Should Feel Like

Twilight. Quiet luxury. A world that feels like home at 6am when everything is still.  
Not dark mode productivity. Not a tool. A place.

The aesthetic is never loud. Whiskey color appears and you notice it — because everything else is so quiet. That contrast is the point. Use it only for things that matter: outcomes, active states, primary actions.

When you look at a finished screen, the question isn't "does this look good."  
It's: **"does this create any question in the user's head?"**  
If no — ship it.
