---
name: Industrial Systems Interface
colors:
  surface: '#f7f9fb'
  surface-dim: '#d8dadc'
  surface-bright: '#f7f9fb'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f2f4f6'
  surface-container: '#eceef0'
  surface-container-high: '#e6e8ea'
  surface-container-highest: '#e0e3e5'
  on-surface: '#191c1e'
  on-surface-variant: '#434655'
  inverse-surface: '#2d3133'
  inverse-on-surface: '#eff1f3'
  outline: '#737686'
  outline-variant: '#c3c6d7'
  surface-tint: '#0053db'
  primary: '#004ac6'
  on-primary: '#ffffff'
  primary-container: '#2563eb'
  on-primary-container: '#eeefff'
  inverse-primary: '#b4c5ff'
  secondary: '#565e74'
  on-secondary: '#ffffff'
  secondary-container: '#dae2fd'
  on-secondary-container: '#5c647a'
  tertiary: '#46566c'
  on-tertiary: '#ffffff'
  tertiary-container: '#5e6e85'
  on-tertiary-container: '#e9f0ff'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#dbe1ff'
  primary-fixed-dim: '#b4c5ff'
  on-primary-fixed: '#00174b'
  on-primary-fixed-variant: '#003ea8'
  secondary-fixed: '#dae2fd'
  secondary-fixed-dim: '#bec6e0'
  on-secondary-fixed: '#131b2e'
  on-secondary-fixed-variant: '#3f465c'
  tertiary-fixed: '#d3e4fe'
  tertiary-fixed-dim: '#b7c8e1'
  on-tertiary-fixed: '#0b1c30'
  on-tertiary-fixed-variant: '#38485d'
  background: '#f7f9fb'
  on-background: '#191c1e'
  surface-variant: '#e0e3e5'
typography:
  display-xl:
    fontFamily: Inter
    fontSize: 60px
    fontWeight: '800'
    lineHeight: 72px
    letterSpacing: -0.02em
  display-lg:
    fontFamily: Inter
    fontSize: 48px
    fontWeight: '700'
    lineHeight: 56px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Inter
    fontSize: 32px
    fontWeight: '600'
    lineHeight: 40px
    letterSpacing: -0.01em
  headline-md:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
  body-lg:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '400'
    lineHeight: 28px
  body-md:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-sm:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  label-md:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.05em
  code-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 16px
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  unit: 4px
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 48px
  xxl: 80px
  container-max: 1280px
---

## Brand & Style

The design system bridges the gap between high-impact marketing and high-density industrial utility. It targets stakeholders ranging from CTOs to frontline maintenance technicians. The aesthetic is **Corporate Modern** with a lean toward **Minimalism**, prioritizing clarity and speed of information processing.

The emotional response should be one of total reliability and industrial-grade precision. By utilizing heavy whitespace in marketing and systematic density in management interfaces, the system communicates a "no-failure" attitude. Visuals are grounded, professional, and utilitarian, avoiding unnecessary decoration in favor of functional data visualization.

## Colors

The palette is built on a foundation of "Industrial Blue" and a spectrum of technical greys.

- **Primary (#2563eb):** Used for primary actions, active states, and brand-building elements. It signals movement and execution.
- **Secondary (#0f172a):** A deep slate reserved for high-impact marketing typography and navigation sidebars in the management console.
- **Tertiary (#64748b):** Used for metadata, secondary icons, and low-priority labels.
- **Surface Palette:**
  - `Surface-0`: #ffffff (Cards, Inputs)
  - `Surface-1`: #f8fafc (App background)
  - `Surface-2`: #f1f5f9 (Hover states, subtle sectioning)
- **Border Palette:**
  - `Border-Subtle`: #e2e8f0 (Default separators)
  - `Border-Strong`: #cbd5e1 (Input strokes, active borders)

## Typography

The system utilizes Inter exclusively to maintain a systematic, "engineered" look. 

**Marketing Scale:** Use `display-xl` and `display-lg` with tight letter spacing for hero sections to convey authority. `body-lg` is the standard for marketing copy to ensure readability on landing pages.

**Enterprise Scale:** High-density views (Kanban, Tables) must use `body-sm` for primary data and `label-md` for status indicators and technical metadata (MTTR/MTBF). Ensure a strict vertical rhythm where line heights are multiples of 4px.

## Layout & Spacing

This design system uses a dual-layout strategy:

1.  **Marketing Layout:** A 12-column fixed grid with 80px (`xxl`) vertical section padding. Margins are generous to create a premium, breathable feel.
2.  **Management Layout:** A fluid grid utilizing a 240px fixed left sidebar. Content areas use a compact 16px (`md`) gutter and margin to maximize data density on the screen.

All spacing must follow a 4px base unit. Components should use 8px or 16px internal padding, while layout sections should use 48px or 80px to separate distinct functional areas.

## Elevation & Depth

Visual hierarchy is established primarily through **Tonal Layers** and **Low-Contrast Outlines**.

- **Level 0 (Base):** Background color (`Surface-1`).
- **Level 1 (Cards/Sheet):** White background (`Surface-0`) with a 1px solid border (`Border-Subtle`). No shadow is used for standard data cards to maintain a clean, "blueprint" aesthetic.
- **Level 2 (Overlays/Dropdowns):** White background with a soft, neutral shadow: `0 4px 12px rgba(15, 23, 42, 0.08)`.
- **Level 3 (Modals):** White background with a deeper shadow: `0 12px 32px rgba(15, 23, 42, 0.12)`.

Management views should remain largely flat (Level 1) to avoid visual noise during complex tasks. Elevation is reserved for temporary interactive states.

## Shapes

The shape language is **Soft**. A 0.25rem (4px) radius is the standard for all functional elements like inputs, buttons, and status chips. This small radius retains the industrial, structured feel while slightly softening the edges for modern web standards.

Large containers like Hero images or Pricing Cards may use `rounded-lg` (8px) to stand out from the more rigid utility components.

## Components

### Marketing Components
- **Hero Section:** Left-aligned `display-xl` text with a primary button and a high-resolution dashboard preview showing Level 2 elevation.
- **Pricing Cards:** Vertical cards using `Surface-0`, `Border-Strong` for the "Recommended" tier, and clear feature checklists using 16px spacing.
- **Feature Grids:** 3-column layout using `headline-md` and `body-sm`, separated by `Border-Subtle`.

### Management Components
- **KPI Cards:** Compact cards displaying MTTR (Mean Time to Repair) or MTBF (Mean Time Between Failures). Value uses `headline-lg` in `Secondary` color, with a `label-md` trend indicator (green/red).
- **Kanban Board:** Columns use `Surface-2` background with 8px internal padding. Cards within columns use `Surface-0` and 4px roundedness.
- **Task Checklist:** High-density list items (32px height) with a custom checkbox and `body-sm` text. Metadata (Technician ID, Priority) is displayed using `code-sm` tags.
- **Inputs:** 1px `Border-Strong` on focus with #2563eb ring. Labels are always `label-md` and placed above the field.