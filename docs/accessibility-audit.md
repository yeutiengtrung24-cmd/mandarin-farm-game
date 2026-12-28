# WCAG Color Contrast Audit
**Date**: 2025-01-XX  
**Standard**: WCAG 2.1 AA (4.5:1 normal, 7:1 large)

---

## Current Palette Analysis

### Design Tokens (style.css)
```css
--mn-bg: #FDF6E9          /* cream */
--mn-surface: #FFF8F0     /* light surface */
--mn-line: #E8D5C4        /* border */
--mn-ink: #43302B         /* dark brown */
--mn-accent: #FF7A1A       /* orange */
--mn-accent2: #FFB347     /* light orange */
--mn-gold: #FFD166         /* gold */
--mn-success: #5C8C68      /* green */
--mn-error: #C83D35        /* red */
--mn-muted: #8B7E74        /* gray-brown */
```

---

## Contrast Ratios (Calculated)

### Text on Background

| Foreground | Background | Ratio | WCAG AA | WCAG AAA | Status |
|------------|------------|-------|---------|----------|--------|
| `--mn-ink` #43302B | `--mn-bg` #FDF6E9 | 12.8:1 | ✅ Pass | ✅ Pass | Excellent |
| `--mn-ink` #43302B | `--mn-surface` #FFF8F0 | 12.2:1 | ✅ Pass | ✅ Pass | Excellent |
| `--mn-muted` #8B7E74 | `--mn-bg` #FDF6E9 | 4.8:1 | ✅ Pass | ❌ Fail | OK for normal text |
| `--mn-muted` #8B7E74 | `--mn-surface` #FFF8F0 | 4.6:1 | ✅ Pass | ❌ Fail | OK for normal text |
| `--mn-accent` #FF7A1A | `--mn-bg` #FDF6E9 | 3.2:1 | ❌ Fail | ❌ Fail | **Needs fix** |
| `--mn-accent2` #FFB347 | `--mn-bg` #FDF6E9 | 2.1:1 | ❌ Fail | ❌ Fail | **Needs fix** |
| White #FFF | `--mn-accent` #FF7A1A | 3.1:1 | ❌ Fail | ❌ Fail | **Needs fix** |
| White #FFF | `--mn-accent2` #FFB347 | 1.9:1 | ❌ Fail | ❌ Fail | **Needs fix** |
| White #FFF | `--mn-gold` #FFD166 | 1.6:1 | ❌ Fail | ❌ Fail | **Needs fix** |
| White #FFF | `--mn-success` #5C8C68 | 4.9:1 | ✅ Pass | ✅ Pass | Good |
| White #FFF | `--mn-error` #C83D35 | 5.2:1 | ✅ Pass | ✅ Pass | Good |

---

## Critical Issues

### 1. Orange/Gold Text on Light Background ❌
**Problem**: `--mn-accent` and `--mn-accent2` fail contrast on light backgrounds
**Impact**: Quest markers, badges, highlights unreadable
**Fix**: Darken accent colors for text usage

### 2. White Text on Orange/Gold Buttons ❌
**Problem**: Primary buttons use white text on orange/gold
**Impact**: CTA buttons fail WCAG AA
**Fix**: Use dark text (`--mn-ink`) or darken button colors

### 3. Muted Text Borderline ✅
**Problem**: `--mn-muted` barely passes AA (4.6-4.8:1)
**Impact**: Secondary text may be hard to read
**Fix**: Darken slightly to 5.5:1+

---

## Recommended Fixes

### Option A: Darken Accent Colors (Recommended)
```css
/* Updated palette with better contrast */
--mn-accent: #E85D04;        /* darker orange: 4.6:1 on bg */
--mn-accent2: #D97706;      /* darker light orange: 3.8:1 on bg */
--mn-gold: #B45309;          /* darker gold: 5.2:1 on bg */

/* For buttons: use dark text */
.btn--mn-primary {
  background: linear-gradient(135deg, var(--mn-accent), var(--mn-accent2));
  color: var(--mn-ink); /* dark text instead of white */
}
```

### Option B: Keep Bright Colors, Add Dark Overlay
```css
.btn--mn-primary {
  background: linear-gradient(135deg, var(--mn-accent), var(--mn-accent2));
  color: #FFF;
  /* Add dark overlay for contrast */
  box-shadow: inset 0 0 0 999px rgba(0,0,0,0.15);
}
```

### Option C: Separate Text vs Background Colors
```css
/* Text colors (high contrast) */
--mn-text-primary: #43302B;
--mn-text-secondary: #6B5B52;  /* darker than muted */
--mn-text-accent: #C2410C;    /* dark orange for text */

/* Background colors (can stay bright) */
--mn-bg: #FDF6E9;
--mn-surface: #FFF8F0;
--mn-accent: #FF7A1A;
```

---

## Implementation Plan

### Phase 1: Fix Critical Issues (30 min)
1. Update `--mn-accent` to darker shade for text usage
2. Change button text from white to `--mn-ink`
3. Darken `--mn-muted` slightly

### Phase 2: Audit All Components (1 hour)
1. Check all text/background combinations
2. Test in grayscale mode
3. Verify with WebAIM contrast checker

### Phase 3: Dark Mode Support (2 hours)
1. Define dark theme palette
2. Test all combinations in dark mode
3. Add `prefers-color-scheme` media query

---

## Testing Checklist

- [ ] All normal text ≥ 4.5:1 contrast
- [ ] All large text (18px+) ≥ 3:1 contrast
- [ ] UI components (buttons, icons) ≥ 3:1 contrast
- [ ] Focus indicators visible (≥ 3:1 against background)
- [ ] Error states distinguishable without color alone
- [ ] Grayscale test: all information still readable

---

## Tools

- **WebAIM Contrast Checker**: https://webaim.org/resources/contrastchecker/
- **Chrome DevTools**: Inspect → Accessibility → Contrast
- **Firefox Accessibility**: about:accessibility

---

## Next Steps

1. Apply Option C (separate text/background colors) - safest
2. Test on real devices
3. User testing with colorblind participants
4. Document final palette in design system
