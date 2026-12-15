---
name: CleanHandover
description: Escrow dapp for handing over control of a Safe wallet, staged as a clear glass vault in a white lab.
colors:
  cobalt: "hsl(222 84% 47%)"
  cobalt-foreground: "hsl(0 0% 100%)"
  focus-ring: "hsl(222 84% 52%)"
  lab-white: "hsl(216 30% 97.5%)"
  ink: "hsl(224 42% 11%)"
  paper: "hsl(0 0% 100%)"
  hairline: "hsl(216 38% 86%)"
  card-rim: "hsl(216 60% 92%)"
  field-stroke: "hsl(216 26% 76%)"
  secondary-wash: "hsl(216 60% 94%)"
  muted-wash: "hsl(216 45% 94%)"
  muted-ink: "hsl(222 16% 36%)"
  accent-wash: "hsl(214 90% 95%)"
  glass-tint: "hsl(214 100% 97%)"
  shell-deep: "hsl(224 72% 24%)"
  shell-bright: "hsl(214 90% 42%)"
  shell-foreground: "hsl(214 100% 97%)"
  shell-muted: "hsl(214 50% 80%)"
  signal: "hsl(150 72% 50%)"
  success: "hsl(152 70% 28%)"
  destructive: "hsl(354 72% 44%)"
  warning: "hsl(32 92% 33%)"
  info: "hsl(205 90% 38%)"
  st-listed: "hsl(218 20% 42%)"
  st-prepare: "hsl(32 92% 36%)"
  st-funded: "hsl(199 89% 40%)"
  st-done: "hsl(152 70% 30%)"
  st-cancel: "hsl(220 8% 48%)"
  scene-rim-listed: "#64748b"
  scene-rim-prepare: "#d97706"
  scene-rim-funded: "#0ea5e9"
  scene-rim-done: "#16a34a"
  scene-core-listed: "#e11d48"
  scene-core-prepare: "#f59e0b"
  scene-core-funded: "#38bdf8"
  scene-core-done: "#22c55e"
typography:
  display:
    fontFamily: "Saira, Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "52px"
    fontWeight: 600
    lineHeight: 1.08
    letterSpacing: "-0.01em"
  headline:
    fontFamily: "Saira, Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "28px"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 600
    lineHeight: 1.55
  lead:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.625
  body:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.5
  body-sm:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.43
  label:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 600
    lineHeight: 1.25
  verdict:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "11px"
    fontWeight: 700
    letterSpacing: "0.025em"
  stamp:
    fontFamily: "Saira, Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "0.06em"
  data:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "13px"
    fontWeight: 400
    fontFeature: "tnum"
rounded:
  sm: "3px"
  md: "6px"
  lg: "9px"
  xl: "12px"
  panel: "16px"
  fallback: "24px"
  full: "9999px"
spacing:
  unit: "4px"
  gutter: "16px"
  panel-x: "28px"
  panel-x-mobile: "20px"
  panel-y: "24px"
  grid: "44px"
components:
  button-primary:
    backgroundColor: "{colors.cobalt}"
    textColor: "{colors.cobalt-foreground}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.md}"
    padding: "8px 16px"
    height: "36px"
  button-primary-lg:
    backgroundColor: "{colors.cobalt}"
    textColor: "{colors.cobalt-foreground}"
    rounded: "{rounded.md}"
    padding: "8px 32px"
    height: "40px"
  button-glass:
    backgroundColor: "{colors.glass-tint}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "8px 32px"
    height: "40px"
  button-secondary:
    backgroundColor: "{colors.secondary-wash}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "8px 16px"
    height: "36px"
  button-destructive:
    backgroundColor: "{colors.destructive}"
    textColor: "{colors.paper}"
    rounded: "{rounded.md}"
    padding: "8px 16px"
    height: "36px"
  input-glass:
    backgroundColor: "{colors.glass-tint}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "8px 12px"
    height: "36px"
  nav-link:
    textColor: "{colors.muted-ink}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.md}"
    padding: "6px 12px"
  nav-link-active:
    textColor: "{colors.cobalt}"
    rounded: "{rounded.md}"
    padding: "6px 12px"
  glass-panel:
    backgroundColor: "{colors.glass-tint}"
    textColor: "{colors.ink}"
    rounded: "{rounded.panel}"
    padding: "20px"
  shell-band:
    backgroundColor: "{colors.shell-deep}"
    textColor: "{colors.shell-foreground}"
    padding: "20px 28px"
  status-pill:
    backgroundColor: "{colors.st-done}"
    textColor: "{colors.paper}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.full}"
    padding: "2px 10px"
  verdict-pass:
    textColor: "{colors.ink}"
    typography: "{typography.verdict}"
    rounded: "{rounded.sm}"
    padding: "2px 6px"
  verdict-fail:
    textColor: "{colors.destructive}"
    typography: "{typography.verdict}"
    rounded: "{rounded.sm}"
    padding: "2px 6px"
  verdict-contract:
    backgroundColor: "{colors.muted-wash}"
    textColor: "{colors.ink}"
    typography: "{typography.verdict}"
    rounded: "{rounded.sm}"
    padding: "2px 6px"
  vault-tag:
    backgroundColor: "{colors.glass-tint}"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    padding: "3px 10px"
  vault-stamp-clean:
    backgroundColor: "{colors.success}"
    textColor: "{colors.paper}"
    typography: "{typography.stamp}"
    rounded: "{rounded.full}"
    padding: "5px 13px"
  vault-stamp-backdoor:
    backgroundColor: "{colors.destructive}"
    textColor: "{colors.paper}"
    typography: "{typography.stamp}"
    rounded: "{rounded.full}"
    padding: "5px 13px"
---

# Design System: CleanHandover

## Overview

**Creative North Star: "The Glass Vault in a White Lab"**

CleanHandover is a cool white laboratory where a wallet handover is something you watch happen to an object. The ground is a pale blue-white (lab-white) with a faint 44px measuring grid that fades out toward the edges, and the ground falls off gently toward the bottom like a studio sweep, with a single soft key light behind the 3D safe. On that ground sit frosted blue glass panels: translucent, blurred, lit from a white top rim. The one object with real depth is a 3D glass safe on the intro page, which sheds the seller's keys and two backdoors, takes the buyer's key and turns its rim green under a solid "CLEAN WALLET" stamp.

The working screens (trade, check, sell, history) carry the same material with less spectacle: a light glass header band, a deep blue glass band across the top of a trade, an audit report and a terms ledger in glass. Cobalt is the only action colour. Everything that states a verdict or a lifecycle state is opaque, named in words and carries an icon, so the glass never makes truth hard to read.

The light theme is the primary world; a dark theme exists as a secondary toggle with the same token names. The system rejects the dark neon crypto landing and the flat fintech dashboard.

**Key Characteristics:**
- Studio-sweep lab ground (light top, cooler floor) with a masked measuring grid and one key light behind the safe.
- Frosted blue glass for every container: 18px blur, 1.5 saturation, white rim, soft blue-tinted shadow.
- Cobalt as the single action colour; green, red, amber and sky reserved for verdicts and lifecycle states.
- Saira for display and stamps, Be Vietnam Pro for all interface text, JetBrains Mono for addresses, hashes and amounts.
- A four-stage handover rhythm (Niêm yết, Chuẩn bị ví, Nạp tiền, Hoàn tất) shared by the 3D scene, the intro rail and the trade lifecycle rail.

## Colors

A cool blue-white palette: one cobalt action colour, a deep cobalt glass band, and a fixed set of opaque state colours.

### Primary
- **Cobalt** (cobalt): every primary action (Kiểm tra một ví, Kết nối ví, Nạp, Hoàn tất bàn giao), links, the active nav item tint, the brand mark and the text caret. Primary buttons on the intro carry a cobalt under-glow.
- **Focus Cobalt** (focus-ring): the 2px focus outline with a 2px offset on every focusable element.

### Secondary
- **Deep Shell Cobalt** (shell-deep) to **Bright Shell Cobalt** (shell-bright): the two stops of the deep blue glass band at the top of a trade. Text on it uses **Shell Ice** (shell-foreground) and **Shell Mist** (shell-muted).
- **Signal Mint** (signal): the live-chain dot, the connected-wallet dot, the text selection wash at 35%, the pass-verdict pill at 30% and the clean seal halo at 25%. It is a highlight, never text.

### Tertiary: verdict and lifecycle states
- **Verdict Green** (success): clean results. The "CLEAN WALLET" stamp fill, the clean seal, the word "sạch" in the hero headline.
- **Backdoor Red** (destructive): failures, blocked handovers, the "2 backdoors" stamp, destructive confirms.
- **Caution Amber** (warning): wrong-network banner.
- **Info Sky** (info): informational notes.
- Lifecycle states, used for the status dot, the status pill fill, the intro rail bars and the trade state bands at 10%:
  - **Listed Slate** (st-listed): Niêm yết / OPEN.
  - **Prepare Amber** (st-prepare): Chuẩn bị ví.
  - **Funded Sky** (st-funded): Nạp tiền / FUNDED, the locked-wallet band.
  - **Done Green** (st-done): Hoàn tất / COMPLETED.
  - **Cancel Grey** (st-cancel): CANCELLED.

### Neutral
- **Lab White** (lab-white): the top of the page ground; it falls off to a cooler floor tone toward the bottom.
- **Ink** (ink): body text and headings.
- **Paper** (paper): text on filled pills and stamps; popover ground.
- **Glass Tint** (glass-tint): the base of the glass material, always used at 56% alpha (78% on vault tags).
- **Hairline** (hairline) and **Card Rim** (card-rim): dividers, ledger rows, panel borders.
- **Field Stroke** (field-stroke): input borders and the scrollbar thumb.
- **Secondary Wash**, **Muted Wash**, **Accent Wash**: quiet fills for secondary buttons, the contract-will-do pill, hover rows and the active nav tint.
- **Muted Ink** (muted-ink): supporting text, ledger keys, the "who" line on the stage rail.

### Scene colours
The 3D vault uses its own lit palette, indexed by stage 0..3. **Rim** (scene-rim-listed, -prepare, -funded, -done: slate, amber, sky, green) is a thin back-side shell at 45% opacity around the glass box. **Core** (scene-core-listed, -prepare, -funded, -done: rose, amber, sky, green) is the emissive icosahedron inside, whose point light shares its colour. Both lerp toward the stage colour at rate 3 per second. They read in the same order as the lifecycle tokens but are brighter because they are lit in 3D; they are used only inside the scene.

### Named Rules
**The One Action Colour Rule.** Cobalt is the only colour that means "press this". State colours never fill a button except a destructive confirm.

**The Opaque Verdict Rule.** Verdict and lifecycle colours stay opaque or flat-tinted. A stamp, pill, seal or status pill is never frosted glass and never takes backdrop blur.

**The Named State Rule.** No state is carried by colour alone. Every verdict pill, stamp, seal, rail step and state band pairs its colour with an icon and a word (ĐẠT, CHƯA ĐẠT, HỢP ĐỒNG LÀM, Ví sạch, Bị khóa, Đã hủy; in the 3D scene CLEAN WALLET and 2 backdoors).

## Typography

**Display Font:** Saira 500/600 (with Be Vietnam Pro, system-ui)
**Body Font:** Be Vietnam Pro 400–700 (with system-ui)
**Label/Mono Font:** JetBrains Mono 400/500 (with ui-monospace)

All three are self-hosted with Vietnamese and Latin subsets; nothing loads from a third-party font server.

**Character:** Saira's squared, engineered letterforms give headlines and stamps an instrument-panel voice; Be Vietnam Pro keeps every sentence and diacritic calm and legible; JetBrains Mono marks anything that is on-chain data.

### Hierarchy
- **Display** (Saira 600, 52px desktop / 38px mobile, line-height 1.08, -0.01em): the intro headline only. Every `h1` uses Saira.
- **Headline** (Saira 600, 28px / 24px mobile, tight tracking): page titles and the trade title ("Giao dịch #1") in the shell band.
- **Title** (Be Vietnam Pro 600, 18px): section titles such as the audit report and the terms ledger. On the intro, section titles switch to Saira at the same size.
- **Lead** (Be Vietnam Pro 400, 17px, relaxed): the one intro sentence, max 34rem.
- **Body** (Be Vietnam Pro 400, 15px / 14px): findings, notes, ledger values; notes stop at 65ch.
- **Label** (Be Vietnam Pro 600, 13px): stage rail steps, lifecycle rail steps.
- **Verdict** (Be Vietnam Pro 700, 11px, 0.025em, uppercase Vietnamese words): verdict pills only.
- **Stamp** (Saira, 13px, 0.06em): the two vault stamps.
- **Data** (JetBrains Mono 400, 13px, tabular figures): addresses, hashes, prices, trade ids, nonces. Every `.tabular` and `.font-mono` uses tabular numerals.

Headings use balanced wrapping; paragraphs and list items use pretty wrapping.

### Named Rules
**The Chain Data Is Mono Rule.** An address, hash, amount or id from the chain is set in JetBrains Mono; prose about it is not.

**The Saira Is Rare Rule.** Saira appears in h1, intro section titles, the wordmark and the vault stamps. Body, labels, buttons and pills stay in Be Vietnam Pro.

## Layout

The intro is a 12-column grid inside a 1280px container (max-w-7xl, 16px gutter): the copy block takes 5 columns, the WebGL vault takes 7 at a height of clamp(340px, 56vh, 600px) with the stage rail under it. On mobile the scene moves first at 300px tall, then the rail, then the copy. Below the hero, open trades take 7 columns and the contract card 5.

Working screens sit in a 1152px container (max-w-6xl), which the header also uses. A trade is one glass article: the shell band header (20px / 28px horizontal padding), an optional state band, then a two-column body with a fluid main column and a 360px aside for the terms ledger and the on-chain log. The aside stacks under the main column below the lg breakpoint.

Spacing runs on a 4px unit. Panels pad 20px on mobile and 28px from sm up; sections inside a panel are 32px apart; ledger rows are 10px top and bottom with a 9.5rem key column. The header is 56px tall and sticky.

## Elevation & Depth

Depth is material, not stacking. The page has three planes: the lab backdrop (grid plus blurred fields, fixed behind everything), the glass plane (panels, header, inputs, glass buttons) and the 3D vault, which is the only object with real volume. Glass panels lift with a combined inset rim and soft blue-tinted drop; the deep shell band casts a longer cobalt shadow. Hover and press on shadcn buttons add a 5% / 10% cobalt overlay instead of a heavier shadow.

### Shadow Vocabulary
- **Glass rim** (`box-shadow: 0 1px 0 hsl(0 0% 100% / .95) inset, 0 0 0 1px hsl(214 100% 85% / .35) inset, 0 10px 30px -12px hsl(222 70% 30% / .22), 0 2px 6px -2px hsl(222 70% 30% / .10)`): every glass panel, glass input and glass button.
- **Shell band** (`box-shadow: 0 1px 0 hsl(0 0% 100% / .22) inset, 0 16px 34px -16px hsl(224 80% 25% / .45)`): the deep blue band.
- **Header band** (`box-shadow: 0 1px 0 hsl(216 38% 86% / .9), 0 8px 24px -18px hsl(222 70% 30% / .35)`): the light sticky header.
- **Vault tag** (`box-shadow: 0 6px 16px -8px hsl(222 70% 30% / .35)`): labels floating over the 3D scene.
- **Cobalt under-glow** (`box-shadow: 0 10px 24px -12px hsl(222 84% 47% / .9)` on the hero CTA; `0 6px 16px -8px hsl(222 84% 47% / .8)` on Kết nối ví): the primary action only.
- **Ambient md** (`box-shadow: 0 4px 6px -1px rgb(0 0 0 / .1), 0 2px 4px -2px rgb(0 0 0 / .1)`, Tailwind default): the trade article. The active stage-rail step uses Tailwind's default small shadow.

### Named Rules
**The Lit From Above Rule.** Every glass surface has a bright 1px inset top edge (white at 95% on panels, 22% on the shell band). Shadows are soft and diffuse with negative spread; the material's own shadows are cobalt-tinted. There are no hard-offset shadows.

## Shapes

Corners are gently rounded and grow with the size of the surface: 3px on verdict pills, 6px on buttons, inputs and nav items, 12px on the trade article and shadcn cards, 16px on glass panels and the stage rail, 24px on the flat fallback vault tile, fully round on status pills, vault tags, stamps and dots. The 3D safe itself is a rounded box (radius 0.22 on a 2.3 unit cube) with a thicker rounded rim shell. Borders are 1px hairlines; glass rims are white at 70%. Vault stamps use a 1.5px border in their own fill colour.

## Components

### Buttons
Confident and cobalt, with no decoration beyond a glow on the main call to action.
- **Shape:** gently rounded (6px).
- **Primary:** cobalt fill, white text, 36px min height with 16px side padding; large is 40px with 32px padding. Hover and press add a 5% / 10% cobalt overlay.
- **Glass outline:** the secondary call to action on the intro ("Niêm yết ví của bạn") wears the glass material with the glass rim shadow.
- **Secondary:** secondary-wash fill with ink text ("Mở").
- **Destructive:** backdoor-red fill, used only inside a cancel confirm dialog; the trigger itself is an outline button tucked inside a collapsed "Lựa chọn hủy giao dịch" group.
- **Focus:** 2px focus-cobalt outline at 2px offset. **Disabled:** 50% opacity.

### Chips
- **Chain chip:** in the header, a fully round 1px outline chip with a signal-mint dot and the chain name in muted ink.
- **Threat chip:** a 24px square-ish outlined chip with the threat id (T1–T8) in muted ink; opens a popover on hover, focus or tap.
- **Status badge:** a 8px state-colour dot plus the status word in the same state colour, 14px semibold.

### Cards / Containers
- **Corner Style:** 16px for glass panels, 12px for the trade article.
- **Background:** glass tint at 56% alpha with an 18px blur and 1.5 saturation (dark: 62% alpha).
- **Shadow Strategy:** glass rim (see Elevation).
- **Border:** 1px white rim at 70% (dark: rim at 12%).
- **Internal Padding:** 12–16px on the stage rail, 20px on intro cards, 20–28px on trade panels.

### Inputs / Fields
- **Style:** 36px tall, 6px radius, 1px field-stroke border; on the intro the field wears the glass material.
- **Focus:** 2px cobalt ring with a 2px offset. Caret is cobalt.
- **Disabled:** 50% opacity, not-allowed cursor.

### Navigation
- **Header:** a light glass band, 56px, sticky, white at 72% with a 16px blur. Wordmark is the brand mark (a rounded square with a green tick) plus "CleanHandover" in Saira 19px. Nav items are 14px medium in muted ink; the current item gets a cobalt 10% tint (not a token; carried in the sidecar snippet) and cobalt text. Right side: chain chip, guide button, theme toggle, Kết nối ví (cobalt, or a mono address with a signal dot when connected).
- **Mobile:** nav collapses into a 280px right sheet; current item uses the accent wash.

### Deep Shell Band
The top of a trade: a 135° gradient from shell-deep at 80% to shell-bright at 72%, with a white highlight fading down over the top 40%, a 16px blur and 1.4 saturation. It carries the trade title, the state pill (filled with the lifecycle colour, or red "Bàn giao bị khóa"), the role and price line, and the lifecycle rail. The same band in the header flips its shell tokens to white (the light-shell override).

### Lifecycle Rail
Four equal columns. Each step is a 6px rounded bar plus a 13px label in shell ice. Done steps are ice at 55% with a tick (a lock on the funded step while frozen); the current step is solid ice with a 2px ring and a dot; future steps are ice at 15% with shell-mist text. A cancelled trade shows an X and "Đã hủy" at the step where it stopped; a blocked handover shows a lock and "Bị khóa". Colour changes take 500ms.

### Stage Rail (intro)
A 16px glass panel under the vault with four buttons. Each has a 4px track that fills with the step's lifecycle colour; the current step fills over 3600ms with ease-out, other steps snap in 300ms. The current button gets a lab-white 80% ground and small shadow; its label takes the lifecycle colour, done labels go ink, future labels muted. Below, a live region repeats the current step name in its colour and what the contract checks there. Clicking a step jumps the scene and pauses autoplay for 9 seconds.

### Audit Report and Verdicts
A ruled list. The header pairs the report title and a pass count with a seal. Failing findings come first with their fix steps open; passed conditions and contract-will-do items collapse into groups. Each finding is a 112px verdict column plus the condition, an info popover and a threat chip.
- **ĐẠT:** signal mint at 30% with ink text (the tints live in the sidecar; the frontmatter carries text colour only) and a circle-check icon.
- **CHƯA ĐẠT:** backdoor red at 10% with red text and a circle-x icon.
- **HỢP ĐỒNG LÀM:** muted wash with ink at 80% and a cog icon.
- **Seal:** a round icon well (signal 25% with a shield-check, or red 10% with a shield-alert) plus the verdict in 18px bold. After completion the clean seal grows to a 48px well with a 4px mint ring and a 28px verdict.
- **State bands** under the shell: funded sky at 10% (lock), done green at 10% (circle-check), red at 10% with role="alert" when the wallet was touched after funding, muted for cancelled.

### Vault Scene (signature)
A transparent WebGL canvas (fov 34, camera z 8.2, pulled back on narrow screens) showing a glass safe: a rounded cube in transmission glass (thickness 0.9, IOR 1.35, chromatic aberration 0.02, tint #eef4ff, attenuation #a9c8ff at 3.2, refracting a #f1f6ff background), a stage-coloured rim shell, an emissive core with a cobalt wireframe cage, a chrome door ring and a dial with six navy spokes that turns 270° once funded. Around it: a rose guard ring and a crimson foreign module (stage 0), a clear-coated cobalt escrow slab (stages 1–2), a violet coin (stage 2), two bronze seller keys orbiting until stage 3, and a cobalt buyer key that docks in the door at stage 3. A sky frost layer at 22% appears while funded.

Labels are glass vault tags (fully round, glass tint at 78%, 10px blur, 12px semibold, a 6px dot whose colour is the tone): labels inside the 3D scene are in English: neutral "Seller keys", "Buyer key"; bad "Guard", "Foreign module"; blue "Escrow contract", "Buyer's payment"; good "Buyer is the only owner". Two stamps are solid fills in Saira: red "2 backdoors" with a warning triangle at stage 0, green "CLEAN WALLET" with a circle-check at stage 3. A tag is shown only while its claim is true for the current stage; it fades over 450ms.

**Motion.** The scene advances one stage every 3.6s (0 → 1 → 2 → 3 → 0). Objects ease toward their stage targets with exponential damping (rate 3.2); rim and core colours lerp at rate 3. The whole safe sways gently (±0.32 rad), floats, and the seller keys orbit at 0.6 rad/s. `?stage=0..3` in the URL pins the scene and the rail to one stage with no loop, for screenshots and video. Under prefers-reduced-motion the scene rests at stage 3 (the clean "CLEAN WALLET" state) with no loop, no sway, no float, no orbit. A transparent WebP poster captured from the scene itself (stage 0, or stage 3 under reduced motion) shows instantly and crossfades to the live canvas once it has drawn its first frames; without WebGL the poster simply stays. The home page is kept mounted (hidden, frame loop stopped) after the first visit, so returning to it shows the scene immediately with no rebuild.

### Lab Backdrop
Fixed behind the page, static: a vertical studio sweep from lab-white (216 30% 97.5%, held for the top 35%) down to a cooler floor (217 26% 92%); one key light, a radial gradient 48vw × 42vw centred at 74% / 26% (behind the 3D safe), sky blue 212 100% 86% at 55% fading to nothing at 70% (dark: 216 90% 50% at 14%); and a 44px cobalt grid at 5% masked by an ellipse centred high on the page. One light source with a purpose, never several drifting blobs: scattered blurred fields read as stains on sparse screens.

## Do's and Don'ts

### Do:
- **Do** build every container from the glass material: glass tint at 56%, 18px blur, 1.5 saturation, white 70% rim, glass rim shadow.
- **Do** keep cobalt as the single action colour and give only the main call to action the cobalt under-glow.
- **Do** pair every verdict and lifecycle colour with an icon and a Vietnamese word.
- **Do** show a scene label or stamp only while its claim is true for the current stage.
- **Do** keep the four-stage order and colours (slate, amber, sky, green) identical across the vault, the stage rail and the lifecycle rail.
- **Do** set addresses, hashes, amounts and ids in JetBrains Mono with tabular figures.
- **Do** honour prefers-reduced-motion by resting at the clean stage and stopping every loop.

### Don't:
- **Don't** frost a verdict: stamps, pills, seals and status pills are never translucent glass.
- **Don't** use a state colour (green, red, amber, sky) for a primary action or for decoration.
- **Don't** set body copy, buttons or labels in Saira.
- **Don't** make the dark theme the default; it is a secondary toggle.
- **Don't** use hard-offset shadows; depth comes from the glass rim and soft, negative-spread drops.
