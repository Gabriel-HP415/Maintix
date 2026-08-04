---
name: Maintix Core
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
  secondary: '#575e70'
  on-secondary: '#ffffff'
  secondary-container: '#d9dff5'
  on-secondary-container: '#5c6274'
  tertiary: '#943700'
  on-tertiary: '#ffffff'
  tertiary-container: '#bc4800'
  on-tertiary-container: '#ffede6'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#dbe1ff'
  primary-fixed-dim: '#b4c5ff'
  on-primary-fixed: '#00174b'
  on-primary-fixed-variant: '#003ea8'
  secondary-fixed: '#dce2f7'
  secondary-fixed-dim: '#c0c6db'
  on-secondary-fixed: '#141b2b'
  on-secondary-fixed-variant: '#404758'
  tertiary-fixed: '#ffdbcd'
  tertiary-fixed-dim: '#ffb596'
  on-tertiary-fixed: '#360f00'
  on-tertiary-fixed-variant: '#7d2d00'
  background: '#f7f9fb'
  on-background: '#191c1e'
  surface-variant: '#e0e3e5'
  primary-hover: '#1D4ED8'
  success: '#16A34A'
  warning: '#F59E0B'
  danger: '#DC2626'
  info: '#0EA5E9'
  sidebar-bg: '#111827'
  border-subtle: '#E5E7EB'
  text-primary: '#111827'
  text-secondary: '#6B7280'
typography:
  headline-lg:
    fontFamily: Inter
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '700'
    lineHeight: 32px
    letterSpacing: -0.01em
  headline-sm:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
  body-lg:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  label-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 20px
  button:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 20px
    letterSpacing: 0.01em
  caption:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 16px
  headline-lg-mobile:
    fontFamily: Inter
    fontSize: 26px
    fontWeight: '700'
    lineHeight: 32px
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  base: 4px
  container-margin: 24px
  gutter: 16px
  stack-sm: 8px
  stack-md: 16px
  stack-lg: 24px
---

## Brand & Style

The design system is engineered for a high-performance CMMS (Computerized Maintenance Management System), prioritizing clarity, efficiency, and industrial-grade reliability. The brand personality is professional and authoritative yet technologically advanced, mirroring the precision of modern SaaS leaders like Linear. 

The aesthetic is **Corporate / Modern** with a focus on functional minimalism. It utilizes a structured hierarchy to handle high-density maintenance data without overwhelming the user. While the core application follows a clean, "utility-first" appearance, the login and authentication experience utilizes **Glassmorphism** to establish a sense of modern sophistication and depth right from the first touchpoint.

Key visual principles:
- **Precision:** Tight alignment and consistent spacing to reflect engineering excellence.
- **Clarity:** High contrast for critical status indicators (Maintenance Alerts, Asset Health).
- **Modernity:** Subtle transitions, soft shadows, and a sophisticated dark-mode sidebar.

## Colors

The color palette is anchored by a high-trust "Maintenance Blue" (`#2563EB`). The system utilizes a semantic color engine to communicate system status immediately: green for operational assets, amber for pending work orders, and red for critical failures.

### Color Application
- **Primary:** Used for the main action buttons, active navigation states, and progress bars.
- **Neutral:** The background (`#F8FAFC`) provides a cool, low-strain canvas for long-form data entry.
- **Sidebar:** A deep navy-black (`#111827`) provides a strong vertical anchor, distinguishing navigation from content.
- **Dark Mode:** In dark mode, the surface colors shift to deep grays while maintaining the primary blue and semantic status colors for consistency.

## Typography

This design system uses **Inter** exclusively to ensure a clean, neutral, and highly readable interface across all screen sizes. 

- **Weight Strategy:** Bold (700) is reserved for primary page headers. Semi-bold (600) is used for buttons and interactive labels to provide clear affordance. Regular (400) is used for all body copy and metadata.
- **Readability:** Line heights are generous to prevent fatigue during data-heavy workflows (e.g., auditing asset lists).
- **Scale:** On mobile devices, headline sizes are reduced to ensure long maintenance titles do not wrap excessively.

## Layout & Spacing

The layout utilizes a **12-column fluid grid** for the main content area, allowing the dashboard to scale from small laptops to ultra-wide monitoring stations.

- **Sidebar:** A fixed-width sidebar (240px) persists on desktop, collapsing to a hamburger menu on mobile.
- **Rhythm:** A 4px base unit governs all spacing. Components use 16px (stack-md) internal padding for balance.
- **Density:** For data tables (the core of the CMMS), use a "Compact" mode with 8px vertical padding to maximize information density when viewing work order logs.

## Elevation & Depth

Hierarchy is established through **Tonal Layers** and **Soft Shadows**. 

- **Level 0 (Background):** `#F8FAFC` — the base canvas.
- **Level 1 (Cards/Containers):** White background with a subtle 1px border (`#E5E7EB`) and a soft, diffused shadow (0px 4px 12px rgba(0,0,0,0.05)).
- **Level 2 (Modals/Dropdowns):** White background with a more pronounced shadow (0px 10px 25px rgba(0,0,0,0.1)) to indicate focus.
- **Login Specialty:** The login card utilizes **Backdrop Blur** (20px) and a semi-transparent white fill (70%) to create a glassmorphic effect against a vibrant, abstract background, signaling a modern entry point.

## Shapes

The shape language is approachable yet professional, utilizing a **Rounded (8px)** standard across the system.

- **Standard Components:** Buttons, input fields, and cards all share the 8px (0.5rem) radius to maintain a cohesive look.
- **Large Elements:** Larger containers like dashboard panels or the login card use 12px (0.75rem) to soften the industrial feel of the application.
- **Interactive States:** Clickable items should have a clearly defined rounded boundary to signify touch and click targets.

## Components

### Buttons
- **Primary:** Solid `#2563EB`, semi-bold white text. Hover state shifts to `#1D4ED8`.
- **Secondary:** White background with `#E5E7EB` border. Text in `#111827`.
- **Iconography:** Use **Lucide** icons at 18px size within buttons, with a 4px gap to text.

### Form Inputs
- **Text Fields:** 8px rounded corners, `#E5E7EB` border. Focus state uses a 2px primary blue ring.
- **Checkboxes:** Square with 4px rounding. When checked, uses Primary Blue with a white checkmark.

### Cards & Tables
- **Cards:** White background, 12px rounding, subtle shadow. Used for dashboard widgets and asset summaries.
- **Tables:** No outer border for the table itself, but thin `#E5E7EB` borders between rows. Header row has a subtle gray background (`#F1F5F9`).

### Chips & Status Indicators
- Use soft background tints (e.g., 10% opacity of the semantic color) with high-contrast text for status chips (e.g., "In Progress," "Completed").

### Sidebar Navigation
- Deep navy background (`#111827`). Active links use a left-aligned 4px primary blue border and a subtle light-gray text color to highlight the current location.