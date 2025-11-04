# Theme Configuration Guide

This project uses a centralized theme configuration system that makes it easy to rebrand or change the entire color scheme by editing a single file.

## Theme Configuration File

All theme colors are defined in `/src/app/(app)/globals.css`. This file contains CSS variables for:

- **Brand Colors**: Primary, secondary, and accent colors used throughout the site
- **Semantic Colors**: Success, warning, error, and info colors for UI feedback
- **Neutral Colors**: Gray scale for text, backgrounds, and borders
- **Background Colors**: Background variants for different UI elements
- **Text Colors**: Text color variants for different contexts

## How to Change Colors

To rebrand the site or change the color scheme:

1. **Open `/src/app/(app)/globals.css`**
2. **Find the `:root` section** (around line 37) for light mode colors
3. **Find the `[data-theme='dark']` section** (around line 135) for dark mode colors
4. **Update the HSL color values** in the CSS variables
5. **Save the file** - changes will automatically apply

### Example: Changing the Primary Brand Color

In `globals.css`, find the `:root` section and update:

```css
:root {
  /* Brand colors */
  --brand-primary: hsl(221, 83%, 53%); /* Change these HSL values */
  --brand-primary-light: hsl(221, 83%, 63%);
  --brand-primary-dark: hsl(221, 83%, 43%);
  --brand-primary-foreground: hsl(0, 0%, 100%);
}
```

And update the dark mode version in `[data-theme='dark']`:

```css
[data-theme='dark'] {
  --brand-primary: hsl(221, 83%, 60%); /* Update dark mode colors too */
  --brand-primary-light: hsl(221, 83%, 70%);
  --brand-primary-dark: hsl(221, 83%, 50%);
  --brand-primary-foreground: hsl(0, 0%, 4%);
}
```

**Note**: HSL values in CSS variables must include the full `hsl()` wrapper (e.g., `hsl(221, 83%, 53%)`). The Tailwind config uses `var(--brand-primary)` directly since the variable already contains the complete HSL value.

## Using Theme Colors in Components

Instead of hardcoded colors like `bg-blue-600` or `text-gray-900`, use semantic theme classes:

### Brand Colors

- `bg-brand-primary` / `text-brand-primary`
- `bg-brand-secondary` / `text-brand-secondary`
- `bg-brand-accent` / `text-brand-accent`
- Hover states: `hover:bg-brand-primary-light`, `hover:bg-brand-primary-dark`

### Semantic Colors

- `bg-semantic-success` / `text-semantic-success`
- `bg-semantic-warning` / `text-semantic-warning`
- `bg-semantic-error` / `text-semantic-error`
- `bg-semantic-info` / `text-semantic-info`
- Light variants: `bg-semantic-success-light` (for backgrounds)
- Foreground variants: `text-semantic-success-foreground` (for text on colored backgrounds)

### Text Colors

- `text-text` (primary text)
- `text-text-secondary` (secondary text)
- `text-text-muted` (muted/disabled text)
- `text-text-inverse` (text on dark backgrounds)

### Background Colors

- `bg-background` (main background)
- `bg-background-card` (card backgrounds)
- `bg-background-muted` (muted backgrounds)
- `bg-background-secondary` (secondary backgrounds)

### Neutral Colors

- `bg-neutral-50` through `bg-neutral-950`
- `text-neutral-50` through `text-neutral-950`

## CSS Variables

All theme colors are defined as CSS variables in `globals.css`. These are available as:

- `--brand-primary`, `--brand-primary-light`, `--brand-primary-dark`
- `--semantic-success`, `--semantic-warning`, etc.
- `--text`, `--text-secondary`, `--text-muted`
- `--background-card`, `--background-muted`
- `--neutral-50` through `--neutral-950`

## Dark Mode Support

Dark mode colors are defined in the `[data-theme='dark']` section in `globals.css`. The system automatically switches between light and dark themes based on the `data-theme` attribute. Make sure to update both light and dark mode color values when changing the theme.

## Best Practices

1. **Always use theme classes** instead of hardcoded Tailwind colors
2. **Use semantic colors** for their intended purpose (success = green, error = red, etc.)
3. **Use text-\* classes** for text colors instead of `text-gray-*`
4. **Use bg-background-\* classes** for backgrounds instead of `bg-white` or `bg-gray-*`
5. **Test both light and dark modes** when changing colors

## Migration Notes

If you're migrating from hardcoded colors:

- `bg-blue-600` → `bg-brand-primary`
- `text-gray-900` → `text-text`
- `text-gray-600` → `text-text-secondary`
- `bg-gray-50` → `bg-background-muted`
- `bg-green-500` → `bg-semantic-success`
- `bg-yellow-50` → `bg-semantic-warning-light`

## Current Theme Colors

- **Primary Brand**: Blue (`hsl(221, 83%, 53%)`)
- **Secondary Brand**: Green (`hsl(142, 71%, 45%)`)
- **Success**: Green (`hsl(142, 71%, 45%)`)
- **Warning**: Yellow/Amber (`hsl(43, 96%, 56%)`)
- **Error**: Red (`hsl(0, 84%, 60%)`)

To change these, edit `/src/app/(app)/globals.css` and update the CSS variable values in both the `:root` and `[data-theme='dark']` sections.

## Color Format

Colors are stored as HSL values **with** the `hsl()` wrapper. For example:

- ✅ `--brand-primary: hsl(221, 83%, 53%);` (correct)
- ❌ `--brand-primary: 221 83% 53%;` (incorrect - will not work)

This format is required because CSS variables need the full `hsl()` format to be properly recognized. The Tailwind config uses `var(--brand-primary)` (not `hsl(var(--brand-primary))`) since the variable already contains the full HSL value.
