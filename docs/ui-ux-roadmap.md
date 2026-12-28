# UI/UX Upgrade Roadmap - International Standard
**Version**: 2.0  
**Date**: 2025-01-XX  
**Goal**: Elevate game to AAA mobile standard

---

## Current State Audit

### ✅ What We Have
- Design tokens added to style.css
- Basic component styles (buttons, cards, HUD)
- 3D orbit controls available (settings toggle)
- i18n support (EN/VI/ZH/BG)
- 8 Mandarin tabs functional

### ❌ Critical Gaps
1. **HUD doesn't use new design tokens** - shell.css still uses old palette
2. **No toast notification system** - just inline text
3. **No quest marker animations** - static indicators
4. **No harvest particle effects** - basic transitions only
5. **No sound feedback cues** - silent interactions
6. **No onboarding tutorials** - players figure it out alone
7. **No performance profiling** - unknown FPS/memory
8. **No A/B testing framework** - can't measure improvements

---

## Phase 1: Foundation Fixes (Week 1)

### 1.1 Update HUD to New Design Tokens
**Files**: `public/css/shell.css`, `public/css/panels.css`

**Tasks**:
- Replace hardcoded colors with `var(--mn-*)` tokens
- Update XP bar to gradient + glow effect
- Make resource pills use surface color + shadow
- Add micro-interactions on hover/active

**Acceptance**:
- All HUD elements use design tokens
- Consistent border radius (16px cards, 50% pills)
- Shadow depth matches elevation hierarchy

### 1.2 Implement Toast Notification System
**Files**: Create `public/js/ui/toasts.js` (exists, enhance)

**Tasks**:
- Use new `.mn-toast` CSS classes
- Add 4 types: success (green), info (blue), warning (orange), error (red)
- Auto-dismiss after 3s with slide-up animation
- Stack max 3 toasts, newer replaces older
- Add sound cue on toast (success = coin, error = buzz)

**API**:
```js
toast('Quest Complete!', { type: 'success', duration: 3000 })
toast('Not enough gold', { type: 'error' })
```

**Acceptance**:
- Toast appears top-center below HUD
- Slides in/out smoothly (0.3s)
- Sound plays on appear
- Auto-dismisses or click to close

### 1.3 Add Quest Marker Animations
**Files**: `public/js/render/objects-view.js`, `public/css/shell.css`

**Tasks**:
- Pulse animation on important quests (every 2s)
- Color-code quest types (main=gold, side=green, emergency=red)
- Bounce on hover
- Add particle sparkle on quest complete

**CSS**:
```css
.mn-quest-marker {
  animation: mn-pulse 2s infinite;
}
.mn-quest-marker--emergency {
  animation: mn-flash 1s infinite;
}
```

**Acceptance**:
- Quest markers visible from default camera distance
- Animation stops when quest completed
- No frame drops on low-end devices

---

## Phase 2: Gameplay Polish (Week 2)

### 2.1 Harvest Animation System
**Files**: `public/js/render/fx.js`, `public/js/game/controller.js`

**Tasks**:
- Crop bounce on ready (scale 1.0→1.05→1.0, 2s loop)
- Gold glow on harvestable
- Harvest: crop scale to 0 + particle burst (5-10 leaves)
- Resource flies to HUD (0.4s bezier curve)
- HUD number increments with scale pop

**Particle Types**:
- Leaf (green, rotates)
- Sparkle (gold, twinkles)
- Dust (brown, falls)

**Performance**:
- Object pooling for particles (reuse 50 max)
- GPU-accelerated transform/opacity only
- Disable on 'eco' quality setting

### 2.2 Sound Design Integration
**Files**: `public/js/audio.js`, `public/js/game/controller.js`

**Tasks**:
- Harvest: soft "pluck" sound + coin jingles
- Quest complete: fanfare arpeggio
- Level up: ascending notes + sparkle
- Error/denied: low buzz
- UI click: subtle "tap"

**Volume Mix**:
- SFX: 70% (default)
- Music: 35% (default)
- UI: 60% (default)

### 2.3 Level Up Celebration
**Files**: `public/js/ui/toasts.js`, `public/js/render/fx.js`

**Tasks**:
- Screen flash (gold tint, 0.2s)
- Badge scale animation (0→1.5→1.0, spring)
- Confetti burst (30 particles)
- Unlockable icons fly in
- "LEVEL UP!" text scale in/out

**Trigger**: When `controller.level` increases

---

## Phase 3: Mobile Optimization (Week 3)

### 3.1 Thumb Zone Implementation
**Files**: `public/css/mobile.css`, `public/js/ui/toolbar.js`

**Tasks**:
- Primary CTA buttons in bottom 30% of screen
- Min touch target 44x44px
- 8px spacing between interactive elements
- Visual feedback on touch (scale 0.95)

**Layout**:
```
┌─────────────────────┐
│  Resource HUD       │  (top, 48px)
│                     │
│  Main content       │  (flex-grow)
│                     │
│  Bottom sheet       │  (60% height max)
│  CTA button (80px)  │  (thumb zone)
└─────────────────────┘
```

### 3.2 Gesture Enhancements
**Files**: `public/js/game/camera-input.js`, `public/js/game/controller.js`

**Tasks**:
- Two-finger pinch zoom (already exists, polish)
- Two-finger rotate (side-by-side drag up/down)
- Single-finger pan (already exists)
- Double-tap to reset camera
- Inertia/fling on pan release (already exists, tune)

**Testing**:
- iOS Safari gesture events
- Android Chrome touch events
- Prevent page scroll/zoom conflicts

### 3.3 Performance Profiling
**Files**: `public/js/render/renderer.js`, `public/js/render/index.js`

**Tasks**:
- FPS counter (debug mode)
- Memory usage tracking
- Draw call count
- Triangle count
- Texture atlas size

**Targets**:
- 60fps sustained (95th percentile)
- < 100 draw calls
- < 500k triangles
- < 50MB texture memory
- < 100MB JS heap

---

## Phase 4: Accessibility (Week 4)

### 4.1 Color Contrast Audit
**Files**: All CSS files

**Tasks**:
- WCAG AA: 4.5:1 for normal text
- WCAG AAA: 7:1 for large text (18px+)
- Test in grayscale mode
- Fix failing combinations

**Tool**: Use WebAIM contrast checker

### 4.2 Screen Reader Support
**Files**: `public/js/ui/dom.js`, all interactive elements

**Tasks**:
- ARIA labels for icon-only buttons
- Semantic HTML (button, role attributes)
- Focus indicators visible
- Keyboard navigation complete

**Test**: NVDA/JAWS/VoiceOver

### 4.3 Reduced Motion Support
**Files**: `public/css/style.css`, `public/js/render/fx.js`

**Tasks**:
- Respect `prefers-reduced-motion` media query
- Disable particle effects
- Simplify animations (no bounce, no pulse)
- Keep essential transitions (fade only)

**Settings**: Already has motion toggle (full/reduced/still)

---

## Phase 5: Engagement Features (Week 5-6)

### 5.1 Daily Quest System
**Files**: Create `public/js/ui/daily-quests.js`

**Tasks**:
- 3 quests per day (rotate)
- Types: harvest X crops, complete Y quests, reach level Z
- Rewards: gold, XP, exclusive items
- Streak bonus for consecutive days

**UI**:
- Quest cards in bottom sheet
- Progress bars
- "Claim" button when complete

### 5.2 Achievement Badges
**Files**: `public/js/ui/panels/mandarin/store.js` (extend)

**Tasks**:
- 20 achievements (beginner → master)
- Categories: farming, trading, social, Mandarin learning
- Badge icons (SVG)
- Display in profile/Me tab

**Examples**:
- 🌱 First Harvest
- 🏆 Level 10
- 📚 100 Words Learned
- 💰 10k Gold Earned

### 5.3 Seasonal Events
**Files**: `public/js/game/controller.js`, `public/css/style.css`

**Tasks**:
- Spring: Cherry blossom particles, pastel colors
- Summer: Sun particles, vibrant colors
- Autumn: Leaf particles, warm oranges
- Winter: Snow particles, cool blues

**Implementation**:
- CSS variable overrides for theme
- Particle system swap
- Event-specific quests/rewards

---

## Phase 6: Polish & Ship (Week 7)

> **Status (2026-12-28)**: 6.1 already shipped — `ui/tutorial.js` + `shared/rules/actions/tutorial.js` run the full coach (fields/barnyard tracks, together steps, pointer, tips, skip, retire rules). 6.2 done — settings were already tabbed; added export/import JSON + reset-to-defaults (`settings.data.*`, 4 langs). 6.3 deferred — stats HUD (`render/stats-hud.js`) covers profiling; atlas/instancing work is an engine lane, not UI.

### 6.1 Onboarding Tutorial
**Files**: `public/js/ui/tutorial.js` (exists, enhance)

**Tasks**:
- Interactive tutorial (first 5 minutes)
- Highlight key UI elements
- Guide through: plant, harvest, open shop
- Skip option for returning players

**Flow**:
1. Welcome screen
2. Plant first crop (highlight seed bag)
3. Wait for growth (time skip option)
4. Harvest first crop (highlight sickle)
5. Open shop (highlight market icon)
6. Done!

### 6.2 Settings Panel Redesign
**Files**: `public/js/ui/settings.js`, `public/css/panels-settings.css`

**Tasks**:
- Tabbed interface (Look, Sound, Controls, Accessibility)
- Live preview for font/color changes
- Reset to defaults button
- Export/import settings (JSON)

### 6.3 Performance Optimization
**Files**: All render files

**Tasks**:
- Texture atlas consolidation
- Object pooling for common meshes
- Lazy loading for off-screen assets
- Reduce draw calls (instancing)
- Minimize GC pressure (reuse objects)

**Verification**:
- Run on low-end Android (2019 device)
- Profile with Chrome DevTools
- Target 60fps sustained

---

## Success Metrics

### KPIs to Track
- **Retention**: Day 1, Day 7, Day 30
- **Session length**: Average play time
- **Quest completion rate**: % of daily quests completed
- **Tutorial completion**: % who finish onboarding
- **Crash rate**: < 0.1%
- **FPS**: 60fps sustained (95th percentile)

### A/B Tests
1. **Harvest animation on vs off**: Engagement impact
2. **Quest markers color-coded vs uniform**: Quest completion rate
3. **Toast vs inline notifications**: Player feedback
4. **Onboarding tutorial vs none**: Day 1 retention

---

## Implementation Priority

### Must-Have (Week 1-2)
1. HUD design tokens update
2. Toast notification system
3. Quest marker animations
4. Harvest animation
5. Sound cues

### Should-Have (Week 3-4)
1. Mobile thumb zone
2. Gesture polish
3. Performance profiling
4. Accessibility audit
5. Level up celebration

### Nice-to-Have (Week 5-7)
1. Daily quests
2. Achievement badges
3. Seasonal events
4. Onboarding tutorial
5. Settings redesign

---

## Team Responsibilities

### Designer
- Finalize component specs
- Create animation storyboards
- Export icon set (SVG)
- Theme palette variations

### Developer
- Implement CSS/design tokens
- Build toast/notification system
- Integrate particle effects
- Performance optimization

### QA
- Test on iOS/Android devices
- Accessibility audit
- Performance profiling
- A/B test setup

---

## Risk Mitigation

### Performance Risk
- **Issue**: Particle effects cause frame drops
- **Mitigation**: Object pooling, quality settings, disable on 'eco'

### Compatibility Risk
- **Issue**: Gestures conflict with browser
- **Mitigation**: Test on real devices, use pointer events, preventDefault

### Scope Creep
- **Issue**: Too many features in 7 weeks
- **Mitigation**: Phased rollout, prioritize must-haves, cut nice-to-haves

---

## Next Steps

1. **This week**: Update HUD to design tokens (Phase 1.1)
2. **Next week**: Toast system + quest markers (Phase 1.2-1.3)
3. **Week 3**: Harvest animation + sound (Phase 2)
4. **Week 4**: Mobile optimization (Phase 3)
5. **Week 5+**: Polish and ship

---

**Document Owner**: Product + Engineering  
**Review**: Weekly sprint planning  
**Last Updated**: 2025-01-XX
