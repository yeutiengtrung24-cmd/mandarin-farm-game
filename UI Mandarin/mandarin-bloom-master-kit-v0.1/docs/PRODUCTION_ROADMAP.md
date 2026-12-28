# Production Roadmap

## Phase 01 — Brand Core and Character Master
- [x] Establish storybook-anime visual direction.
- [x] Create initial brand and ecosystem reference boards.
- [x] Document heroine and flower mascot identity constraints.
- [ ] Approve a canonical character turnaround with consistent front/side/back views.
- [ ] Export clean standalone character cutouts and expression assets.
- [ ] Confirm final color tokens and licensed font stack.

## Phase 02 — Character Library
- Heroine: idle, smile, explain, point, read, write, listen, think, celebrate, confused, sleepy.
- Mascot: idle, blink, happy, cheer, read, think, confused, sleepy, jump, wave, celebrate.
- Export separate assets with transparent backgrounds and naming conventions.

## Phase 03 — Icon and UI Library
- Functional icons: navigation, lesson, audio, progress, settings, search, calendar, review.
- Illustrated icons: vocabulary, grammar, culture, rewards and learning categories.
- Keep functional icons visually simpler than decorative storybook illustrations.

## Phase 04 — Motion and Effects
- CSS motion: hover, press, focus, transitions, progress feedback.
- Mascot motion: idle, blink, bounce, wave, celebrate, loading.
- Effects: petals, sparkles, confetti, glow and reward bursts.
- Deliver Lottie only after animation timing and reduced-motion fallback are verified.

## Phase 05 — Learning World and 1,095-lesson mapping
- Build reusable scene library by learning theme, not one unique background per lesson.
- Map lesson themes to reusable character, scene, illustration and effect IDs.
- Keep lesson data independent from physical asset paths.

## Phase 06 — Integration and QA
- Audit the current repository before choosing final directories and loader.
- Integrate with existing asset pipeline.
- Verify mobile/desktop rendering, image sizes, caching and lazy loading.
- Validate every manifest entry and remove broken references.
