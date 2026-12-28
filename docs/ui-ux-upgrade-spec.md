# Mandarin Bloom UI/UX Upgrade Specification
**Version**: 1.0  
**Date**: 2025-01-XX  
**Scope**: Complete UI/UX overhaul for mobile farming game

---

## 1. Vision & Design Philosophy

### 1.1 Core Aesthetic
**Style**: "Ancient Meets Modern" — cổ trang nhưng accessibility cao
- **Visual language**: Paper-cutout (determined), warm organic tones, soft shadows
- **Feel**: Cozy, rewarding, never stressful
- **Platform**: Mobile-first (portrait landscape priority)

### 1.2 Design Principles
1. **Clarity > Decor** — Mọi UI element phải có purpose rõ ràng
2. **Immediate Feedback** — Tất cả tương tác có visual feedback < 100ms
3. **Progress Visibility** — Người chơi luôn thấy progress (XP, level, quest)
4. **Thumb-Friendly** — CTA trong vùng 30-40% đáy màn hình
5. **Scalable** — Design system hỗ trợ thêm theme/season skin

---

## 2. Color System

### 2.1 Primary Palette (Base Theme: Paper Cutout)
```css
--mn-bg: #FDF6E9          /* cream/giấy kem */
--mn-surface: #FFF8F0     /* sáng hơn bg */
--mn-line: #E8D5C4        /* vân giấy nâu nhạt */
--mn-ink: #43302B         /* mực nâu */
--mn-accent: #FF7A1A       /* cam san hô */
--mn-accent2: #FFB347     /* vàng nghệ */
--mn-gold: #FFD166         /* vàng sáng */
--mn-success: #5C8C68      /* xanh lá */
--mn-error: #C83D35        /* đỏ son */
--mn-muted: #8B7E74        /* xám ấm */
```

### 2.2 Semantic Colors
```css
--mn-quest: #FFB347        /* quest marker */
--mn-quest-done: #5C8C68   /* quest completed */
--mn-rare: #9B59B6         /* vật phẩm hiếm */
--nm-legendary: #E67E22    /* vật phẩm legendary */
--mn-energy: #3498DB       /* stamina */
--mn-pvp: #E74C3C          /* PVP/Pk */
```

### 2.3 Dark Theme Support
```css
@media (prefers-color-scheme: dark) {
  --mn-bg: #2C2520;
  --mn-surface: #3A322C;
  --mn-line: #544840;
  --mn-ink: #F5E6D3;
  --mn-muted: #A89F96;
}
```

---

## 3. Typography

### 3.1 Font Stack
```css
--font-display: 'Noto Serif SC', 'Ma Shan Zheng', 'Noto Sans SC', serif;
--font-ui: 'Nunito', 'Segoe UI', sans-serif;
--font-hand: 'Ma Shan Zheng', cursive; /* cho title/story */
```

### 3.2 Type Scale
```css
--text-h1: 28px;    /* hero title */
--text-h2: 22px;    /* section title */
--text-h3: 18px;    /* card title */
--text-body: 14px;   /* body text */
--text-caption: 12px; /* label/micro */
--text-label: 10px;   /* badge/chip */
```

### 3.3 Font Weights
- Bold (700): CTA, quest title, important numbers
- Semi-bold (600): Card titles, resource counts
- Regular (400): Body text
- Light (300): Secondary info

---

## 4. Icon & Symbol System

### 4.1 Icon Style Guidelines
- **Line weight**: 2px outline
- **Corner radius**: 12px (medium), 16px (large)
- **Fill**: Solid khi active, outline khi inactive
- **Size categories**:
  - XS: 16px (badge, chip)
  - S: 24px (list item, mini button)
  - M: 32px (icon button, toolbar)
  - L: 48px (hero icon, quest marker)
  - XL: 64px (NPC avatar, big reward)

### 4.2 Quest Markers
- **Main Quest** (!): màu gold `#FFB347`, pulse animation 2s
- **Side Quest** (!): màu xanh `#5C8C68`, static
- **Emergency Quest** (!): màu đỏ `#C83D35`, flash 1s loop
- **Completed Quest** (✓): màu success, checkmark animation

### 4.3 Resource Icons
- **Gold**: Coin bag design (túi tiền cổ trang)
- **XP**: Scroll/book (cuốn sách)
- **Stamina**: Rice bowl (bát cơm)
- **Energy**: Lantern (đèn lồng)
- **Premium**: Gem/talisman (ngọc bội)

---

## 5. Component Library Spec

### 5.1 Resource HUD (Top-Left)
```
┌─────────────────────────────────────┐
│ 💰 12,450    ⚡ 85/100    📜 2,340  │
│ └─────┘      └─────┘       └─────┘    │
└─────────────────────────────────────┘
```
- **Layout**: Horizontal flex, gap 8px
- **Icon size**: 24px
- **Number**: Bold 14px, color `--mn-ink`
- **Background**: Semi-transparent surface (rgba(255,248,240,0.9))
- **Corner radius**: 16px
- **Interaction**: Tap → expand panel inventory mini

### 5.2 CTA Button Styles

#### Primary (Main Action)
```css
.btn--primary {
  background: linear-gradient(135deg, #FF7A1A, #FFB347);
  color: #FFF;
  font-weight: 700;
  font-size: 16px;
  padding: 12px 24px;
  border-radius: 16px;
  box-shadow: 0 4px 12px rgba(255,122,26,0.3);
  animation: pulse 2s infinite;
}
```

#### Secondary
```css
.btn--secondary {
  background: var(--mn-surface);
  color: var(--mn-ink);
  border: 2px solid var(--mn-line);
  font-weight: 600;
  padding: 10px 20px;
  border-radius: 14px;
}
```

#### Icon Button
```css
.btn--icon {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: var(--mn-surface);
  border: 2px solid var(--mn-line);
  display: flex;
  align-items: center;
  justify-content: center;
}
.btn--icon:active {
  transform: scale(0.95);
  background: var(--mn-line);
}
```

### 5.3 Card Component

#### Farm Plot Card
```
┌─────────────────────────────┐
│ 🌽 Corn Ready           ★ XP  │
│ ───────────────────────────── │
│ Tap to harvest!           !  │
└─────────────────────────────┘
```
- **Padding**: 12px
- **Border**: 2px solid `--mn-line`, radius 16px
- **Header**: Flex, icon + title + badge
- **Body**: Subtitle 12px muted
- **Action**: Button inline or full-width
- **States**:
  - Ready: Gold glow animation
  - Growing: Progress bar fill
  - Withered: Grayed out, opacity 0.6

#### Quest Card
```
┌─────────────────────────────┐
│ ! Main Quest: Buy Seeds      │
│ ───────────────────────────── │
│ Reward: 500 Gold + 20 XP     │
│ ▓▓▓▓▓▓▓▓▓▓▓ 3/10        │
└─────────────────────────────┘
```
- **Badge**: Top-left icon (quest type)
- **Progress**: Bar linear, rounded 8px
- **Reward**: Mini icons + numbers

### 5.4 Panel/Modal System

#### Bottom Sheet (Mobile Primary)
- **Height**: 60% screen height max
- **Radius**: 24px top corners
- **Handle**: Drag bar 40px width, 4px height, center
- **Background**: `--mn-surface`
- **Animation**: Slide up 0.3s ease-out

#### Center Modal (Dialogs)
- **Max width**: 90% screen, 400px max
- **Radius**: 20px
- **Overlay**: rgba(0,0,0,0.5) with blur 8px
- **Animation**: Scale in + fade 0.2s spring

---

## 6. Animation Specification

### 6.1 Idle Animations

#### NPC Idle States
| NPC Type | Animation Loop | Duration |
|----------|----------------|----------|
| Farmer | Wipe sweat, look at crops, stretch | 4s |
| Chicken | Peck ground, walk random, flap wings | 3s |
| Cat | Sleep (Zzz), groom self, stare at mouse | 5s |
| Dog | Wag tail, sniff ground, bark | 3.5s |

#### Crop Idle States
- **Ready**: Gentle bounce (scale 1.0 → 1.05 → 1.0) every 2s + gold glow
- **Growing**: Progress indicator float above, pulse
- **Withered**: Slight shake every 4s (warning)

### 6.2 Interaction Animations

#### Harvest Animation
1. **Tap**: Crop scale 1.0 → 0.8 → 0 (0.15s)
2. **Spawn**: Resource appear at crop position (0.1s)
3. **Fly**: Resource lerp to HUD inventory (0.4s ease-out)
4. **HUD update**: Number scale 1.0 → 1.3 → 1.0 (0.2s spring)
5. **Particle**: 3-5 particles (leaves/sparkles) explode outward

#### Quest Complete Animation
1. **Card flash**: White flash overlay (0.1s)
2. **Checkmark**: Scale 0 → 1.5 → 1.0 (0.3s spring)
3. **Reward**: Icons fly from card to HUD (0.5s staggered)
4. **Confetti**: 30 particles burst, gravity physics
5. **Text**: "+500 XP" float up, fade (0.8s)

#### Level Up Animation
1. **Screen flash**: Gold tint overlay (0.2s)
2. **Badge**: Scale up from center (0.4s spring)
3. **Unlockable**: Fly in from sides (0.5s)
4. **Text**: "LEVEL UP!" big text scale in/out

### 6.3 Transitions

#### Scene Transition
- **Fade out**: 0.2s
- **Slide in**: New scene slide from right 0.3s ease-out
- **Simultaneous**: Parallel fade + slide

#### Panel Open/Close
- **Bottom sheet**: Slide up/down 0.3s cubic-bezier(0.4, 0, 0.2, 1)
- **Modal**: Scale in/out 0.2s spring
- **HUD expand**: Height grow 0.2s ease-out

---

## 7. Interaction Patterns

### 7.1 Tap Feedback
- **All tappable elements**: Active state (scale 0.95, darken 10%)
- **Non-tappable**: Cursor default, no scale
- **Long press**: Ripple effect + tooltip (nếu có)

### 7.2 Drag Patterns
- **Drag to plant**: Ghost preview tại vị trí đặt
- **Drag to sell**: Ghost với đục chéo
- **Swipe to dismiss**: Sheet dismiss với velocity threshold

### 7.3 Gesture Support
- **Pinch**: Zoom camera (min 0.5x, max 2x)
- **Pan**: Move camera (smooth damp)
- **Double tap**: Zoom to 1x + reset to target

---

## 8. Mobile Layout Guidelines

### 8.1 Safe Zones
```
┌─────────────────────────────┐
│  Status bar (20px)          │ ← System UI reserve
├─────────────────────────────┤
│  Resource HUD (48px)         │ ← Top safe zone
├─────────────────────────────┤
│                              │
│  Main content (flex-grow)   │
│                              │
├─────────────────────────────┤
│  Bottom sheet handle (16px) │ ← Bottom safe zone
│  Main CTA (80px from bottom)│ ← Thumb zone
└─────────────────────────────┘
```

### 8.2 Grid System
- **Column**: 4 columns (12-column grid)
- **Gutter**: 8px
- **Margin**: 16px edges

### 8.3 Component Placement Rules
- **Primary CTA**: Bottom center, 80px from bottom
- **Secondary actions**: Bottom sheet or top-right
- **Info panels**: Bottom sheet (60% height)
- **Quick actions**: Top-right or bottom-right floating FAB

---

## 9. Notification & Feedback System

### 9.1 Toast Notifications
```
┌─────────────────────────────┐
│ ✓ Quest Complete! +50 XP    │
└─────────────────────────────┘
```
- **Position**: Top center, below HUD
- **Duration**: 3s auto-dismiss
- **Animation**: Slide down + fade in/out
- **Types**: Success (green), Info (blue), Warning (orange), Error (red)

### 9.2 Progress Indicators
- **XP Bar**: Linear, rounded, filled left-to-right
- **Level Progress**: Circular indicator in avatar
- **Quest Progress**: Mini bar in quest card
- **Stamina**: Icon + bar, red when < 20%

### 9.3 Loading States
- **Skeleton screens**: Gray placeholder with shimmer
- **Spinners**: Simple 2-arm rotation, gold color
- **Progress bars**: For downloads/sync

---

## 10. Performance Guidelines

### 10.1 Animation Budget
- **Concurrent animations**: Max 5 on screen
- **Particle count**: Max 50 particles per effect
- **Frame rate target**: 60fps on mid-range devices
- **Memory limit**: Texture atlas < 50MB

### 10.2 Asset Optimization
- **Icons**: SVG vector (scalable, small)
- **Sprite sheets**: Atlas for animations (max 2048x2048)
- **Fonts**: Subset only needed characters (CJK + Latin)
- **Compress**: WebP for images, Brotili for static assets

### 10.3 Runtime Optimization
- **Object pooling**: Reuse particle objects
- **Lazy loading**: Load assets off-screen
- **Reduce reflows**: Batch DOM updates
- **GPU acceleration**: Transform/opacity for animations

---

## 11. Accessibility (A11y)

### 11.1 Color Contrast
- **WCAG AA**: 4.5:1 for normal text
- **WCAG AAA**: 7:1 for large text (18px+)
- **Testing**: Verify in grayscale mode

### 11.2 Touch Targets
- **Minimum size**: 44x44px (iOS guideline)
- **Spacing**: 8px between tappable elements
- **Visual cues**: Active state clear

### 11.3 Screen Reader Support
- **Semantic HTML**: Use proper button/role attributes
- **Labels**: ARIA labels for icon-only buttons
- **Focus indicators**: Visible focus ring

---

## 12. Theme System Architecture

### 12.1 CSS Variables (Theming)
```css
:root {
  /* Override for themes */
  --mn-bg: var(--theme-bg);
  --mn-surface: var(--theme-surface);
  --mn-accent: var(--theme-accent);
}

.theme-dark {
  --theme-bg: #2C2520;
  --theme-surface: #3A322C;
  --theme-accent: #FF7A1A;
}

.theme-cyberpunk {
  --theme-bg: #0D0D1A;
  --theme-surface: #1A1A2E;
  --theme-accent: #00FF94;
}
```

### 12.2 Seasonal Skins
- **Spring**: Pastel colors, cherry blossom particles
- **Summer**: Vibrant colors, sun particles
- **Autumn**: Warm oranges/browns, leaf particles
- **Winter**: Cool blues/whites, snow particles

---

## 13. Implementation Priority

### Phase 1: Foundation (Week 1-2)
1. Design system setup (colors, typography, icons)
2. Base component library (buttons, cards, panels)
3. Resource HUD implementation
4. Basic tap feedback

### Phase 2: Core Gameplay (Week 3-4)
1. Farm plot card with states
2. Harvest animation + particle system
3. Quest card + progress system
4. Level up animation

### Phase 3: Polish (Week 5-6)
1. NPC idle animations
2. Scene transitions
3. Toast notification system
4. Theme system + seasonal skins

### Phase 4: Optimization (Week 7)
1. Performance profiling
2. Asset optimization
3. Memory reduction
4. 60fps target verification

---

## 14. Deliverables for Team

### For Designers
- **Figma file**: Complete component library with variants
- **Animation storyboard**: Video/gif reference for all animations
- **Icon set**: SVG exports at all sizes
- **Theme palette**: Color swatches + usage guidelines

### For Developers
- **CSS framework**: Utility classes + component classes
- **Animation library**: Custom sprite/particle system spec
- **Theming API**: Interface for theme switching
- **Performance guide**: Code examples for optimization

### For QA
- **Interaction checklist**: Every component's tap/hover/long-press
- **Animation timing**: Verify all animations match spec
- **Performance metrics**: FPS, memory, load time
- **A11y audit**: Color contrast, touch targets, screen reader

---

## 15. Success Metrics

### KPI Targets
- **Tap response time**: < 100ms perceived
- **Frame rate**: 60fps sustained (95th percentile)
- **Load time**: First paint < 2s, interactive < 4s
- **Quest completion rate**: +15% with clear visual feedback
- **Session duration**: +20% with satisfying animations

### A/B Test Recommendations
1. **Animation on vs off**: Measure engagement
2. **CTA position**: Bottom center vs top-right
3. **Resource HUD visibility**: Always show vs expandable
4. **Quest markers**: Color differentiation impact

---

## Appendix: Quick Reference

### Animation Timing Cheat Sheet
| Animation | Duration | Easing |
|-----------|----------|---------|
| Tap | 0.15s | spring |
| Harvest fly | 0.4s | ease-out |
| Level up | 0.5s | spring |
| Scene trans | 0.3s | ease-out |
| Toast | 0.3s | ease-in-out |

### Component Size Reference
| Component | Width | Height |
|-----------|-------|--------|
| Resource icon | 24px | 24px |
| Icon button | 48px | 48px |
| Card (mobile) | 100% | auto |
| Button primary | auto | 48px |
| Bottom sheet | 100% | 60% screen |

### Color Usage Rules
- **Never use pure black**: Use `--mn-ink` (brown) instead
- **Accent sparingly**: Max 20% of screen space
- **Contrast check**: Always verify in dark mode
- **Semantic colors**: Only use for their purpose (error, success, etc.)

---

**Document Owner**: Product Designer + Lead Engineer  
**Review Cycle**: Every sprint  
**Last Updated**: 2025-01-XX
