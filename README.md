# Astrolabe

Interactive case cards, drag-resizable tables, slash commands, and a floating visual adjuster for structured study and academic notes in [Obsidian](https://obsidian.md).

Designed to harmonize seamlessly with the [Aster](https://github.com/aster-theme/obsidian) theme while falling back cleanly to native Obsidian theme variables anywhere else.

## Features

- **Interactive Case & Table Widgets** (`astrolabe-case` / `astrolabe-table`, with full compatibility for `aster-case` / `aster-table`)
  - Click directly into titles, case summaries, and cells to edit inline (`Tab` / `Shift+Tab` between cells).
  - Drag column borders freely to resize column percentages with a live split indicator.
  - Hover controls for `+ Add row`, `+ Add column`, and per-row / per-column delete (`×`).
  - Collapsible `✦ Adjust` panel directly underneath each widget for header highlight modes, alternating row shading, and quick column split presets.
- **Customizable Floating Toolbar (Zero Clutter)**
  - Unified pill bar combining Astrolabe blocks (`Callout`, `Case`, `Table`, `Columns`) with selectable editing tools (Bold, Italic, Underline, Strikethrough, Highlight, Superscript, Subscript, Text/Highlight Colors, Headings, Lists, Checklist, Blockquote, Inline/Block LaTeX Math, Alignment, Wikilinks, Clear Formatting, and more).
  - Click the sliders (`⚙`) button on the bar for instant live toggling, Glass/Solid style, Top/Bottom placement, and presets (`Academic Minimal`, `Astrolabe Only`, `Full Study Kit`), or open **Settings → Astrolabe** to toggle and reorder buttons.
  - Inline formatting buttons work in both standard Markdown notes and inside interactive Astrolabe table cells & case summaries.
  - Toggleable from the left ribbon `✦` icon or command palette (`Toggle Astrolabe floating toolbar`).
- **Interactive Flowcharts & Diagrams** (`astrolabe-flow` / `flow:` / `/flow`)
  - Drag-and-drop node editor with Aster-styled shapes (`Start/End`, `Process`, `Decision`, `I/O`, `Note`), drag-from-handle arrow creation (drop on empty space to spawn & connect a new step), double-click inline renaming, top-down / left-right auto-layout, and 1-click **Copy Mermaid**.
- **Freeform Whiteboard for Math & Chemistry** (`astrolabe-board` / `.board` files / `board:` / `/board`)
  - Works both **inline** inside notes (resizable height + fullscreen expand) and as **standalone `.board` files** in their own tab (which can also be embedded into notes and converted in 1 click).
  - Supports **pressure-sensitive stylus pen + palm rejection** (two-finger pinch/pan, pen eraser button), highlighter, eraser, shapes, arrows, undo/redo, and **draggable Markdown text blocks** that render LaTeX (`$...$`) and chemistry (`$\ce{H2O}$`).
- **Interactive DSM-5-TR Criteria Cards** (`astrolabe-dsm` / `dsm`)
  - Click-to-edit disorder title, ICD-10-CM code, duration pill, lettered criteria (`A–I`), checkable sub-symptoms (with `★` core symptom markers), and specifiers chips.
  - **Live Threshold Counter** tracks checked symptoms + required `★` core symptoms as you work through clinical vignettes (`5 / 5 met ✓`), with 1-click `↺ Reset checks`.
  - **Study / Recall Mode** blurs criteria & symptoms right inside the card so you can click individual rows to reveal/test recall.
  - **Paste & Auto-Parse** turns raw text copied from your DSM-5-TR PDF, eBook, or slides into a structured interactive card automatically.
  - **Pull from Vault** searches your saved DSM cards across your vault (or an optional DSM folder in Settings) to drop a fresh copy into any case note in 1 click, plus **Live ICD-10-CM Code Lookup** via the public U.S. NLM Clinical Tables API.
- **Callout Shorthands (Fast Typing)**
  - Type a short trigger at the start of a line followed by `Space` to expand immediately (`!! ` → `[!important]`, `?? ` → `[!question]`, `ex: ` → `[!example]`, `def: ` → `[!abstract] Definition`, `exam: ` → `[!exam]`, `tip: ` → `[!tip]`, `warn: ` → `[!warning]`, `note: ` → `[!note]`, `case: ` → interactive Case card, `tbl: ` → interactive Table).
  - Fully customizable in **Settings → Astrolabe** (add your own triggers, edit, remove, or toggle off). Undoable with a single `Ctrl+Z`.
- **Compact Dashed-Slate `[!example]` Box**
  - Renders `[!example]` callouts as a smaller, lightweight dashed box with a slim slate header strip and `✦` marker.
- **Direct Slash Commands (`/`)**
  - Quick commands for 32 callout types, plus interactive Case cards, interactive Tables, and `[!multi-column]` side-by-side layouts.
- **Live Block Adjusters & 1-Click Upgrades**
  - Hover `✦` pills on standard callouts, legacy `[!case]` / `[!table]` blocks (with 1-click upgrade to interactive widgets), `[!multi-column]` layouts, and plain Markdown tables.

## Installation

### Via BRAT
1. Install the [BRAT](https://github.com/TfTHacker/obsidian42-brat) community plugin.
2. Open **Settings → BRAT → Add Beta Plugin** and enter `reicursion/astrolabe`.
3. Enable **Astrolabe** in **Settings → Community Plugins**.

### Manual
1. Download `main.js`, `manifest.json`, and `styles.css` from the latest release (or repository root).
2. Place them in `<vault>/.obsidian/plugins/astrolabe/`.
3. Reload Obsidian and enable **Astrolabe** under **Settings → Community Plugins**.

## Usage

### Interactive Case Card

````markdown
```astrolabe-case
title: Clinical Case
widths: 50, 50
---
Click here to write the case scenario or summary.
---
| Key Points | Analysis / Notes |
| --- | --- |
|   |   |
```
````

### Interactive Table

````markdown
```astrolabe-table
title: Comparison Table
header: top
stripe: true
widths: 50, 50
---
| Column 1 | Column 2 |
| --- | --- |
|   |   |
|   |   |
```
````

> **Note:** Existing `aster-case` and `aster-table` fenced blocks remain fully supported.

## License

[MIT](LICENSE)
