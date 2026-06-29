# AI Agent Progress Log

Purpose: keep project progress visible across AI agents. Every agent that makes code, asset, build, or documentation changes should update this file before handing off.

## Update Rules

1. Add a new dated entry at the top of `Progress Entries`.
2. Record scope, files touched, validation commands, package output, and remaining risks.
3. If a checklist item moves from pending to done, mark it here and in `AGENTS.md` or `CLAUDE.md` when appropriate.
4. Do not remove older entries. Add corrections as new notes.
5. If a build or test could not be run, write why.

## Current Status

- Current version: `3.0.2`
- Current focus: pet-led home screen, collapsible classroom tools, class-wide challenge ceremony polish, homepage reward redemption.
- Latest required validation: type check, production browser preview, challenge ceremony interaction check, and package build passed.

## Progress Entries

### 2026-06-16 - Codex - v3.0.2 Home UX & Class Challenge Patch

Scope:

- Redesigned the home screen so the class pet is the visual lead and student roster, behavior cards, and tasks open as collapsible classroom tools.
- Moved Today Records into a body-level portal so it stays above roster/tool drawers.
- Added direct homepage reward redemption for unlocked full-class rewards.
- Changed class challenge completion ceremonies to collective language only, with no individual student name chips.
- Added a new light confetti/ribbon ceremony variant and synthetic sound.
- Added a persistent class-pet encouragement bubble after challenge completion. It calls the existing AI service with recent positive behavior highlights and closes only after the teacher taps the high-five button.
- Added a one-time migration from the old default challenge ceremony variant to confetti.
- Updated version and backup metadata to `3.0.2`.

Files touched:

- `electron/ipc/database.ts`
- `electron/ipc/files.ts`
- `src/components/CeremonyOverlay.tsx`
- `src/components/MainLayout.tsx`
- `src/components/PetDisplay.tsx`
- `src/components/RitualManager.tsx`
- `src/components/ScorePanel.tsx`
- `src/components/StudentMotivationBar.tsx`
- `src/components/TodayRecordsPanel.tsx`
- `src/index.css`
- `src/lib/aiService.ts`
- `src/lib/browserPreviewApi.ts`
- `src/lib/soundEngine.ts`
- `package.json`
- `package-lock.json`
- `HANDOVER.md`
- `AGENTS.md`
- `CLAUDE.md`
- `claude.md`

Validation completed:

- `npx tsc -p tsconfig.json --noEmit` passed.
- `npx vite build` passed.
- Production browser preview verified collapsible students/actions/tasks drawers, Today Records over the roster, and homepage reward redemption.
- Production browser preview verified challenge completion overlay text says "全班挑战完成", includes 44 confetti/ribbon pieces, does not display individual names, and the class-pet encouragement bubble remains until the high-five button is tapped.
- `npm run build` passed and generated `release/班级神兽养成 Setup 3.0.2.exe`.

Known risks:

- The challenge encouragement uses the configured DeepSeek API only when AI is enabled and an API key exists; otherwise it falls back to a local generated class-wide encouragement.
- Confetti/ribbon and audio are lightweight built-in effects, not designer-authored motion or studio audio.

### 2026-06-16 - Codex - v3.0.1 UI/UX Patch

Scope:

- Fixed today records panel placement and refresh event handling.
- Added immediate `class-data-refresh` after undo expiry, undo success, task completion, and challenge settings changes.
- Upgraded today class challenge to support custom title, target, unit, behavior filter, auto/manual ceremony, and four ceremony variants.
- Added ceremony synthetic sound effects and full-screen motion variants.
- Fixed desk-pet drag/resize behavior so dragging no longer causes visual or persisted growth.
- Rebuilt internal pet preset system from one image per preset to 3 stages x 4 states per preset.
- Added original mischievous plush-monster preset `mischief-moon-monster` / `月牙捣蛋兽`.
- Added reproducible preset generation pipeline in `scripts/generate_pet_preset_variants.py`.
- Updated handoff documentation for the next AI agent.

Files touched:

- `electron/main.ts`
- `electron/ipc/database.ts`
- `electron/ipc/files.ts`
- `src/components/AssetSettings.tsx`
- `src/components/CeremonyOverlay.tsx`
- `src/components/PetWindow.tsx`
- `src/components/RitualManager.tsx`
- `src/components/StudentMotivationBar.tsx`
- `src/components/TaskQuickPanel.tsx`
- `src/components/TodayRecordsPanel.tsx`
- `src/components/UndoToast.tsx`
- `src/lib/browserPreviewApi.ts`
- `src/lib/petPresets.ts`
- `src/lib/soundEngine.ts`
- `src/stores/undoStore.ts`
- `src/assets/pet-presets/**`
- `scripts/generate_pet_preset_variants.py`
- `HANDOVER.md`
- `package.json`
- `package-lock.json`

Validation completed:

- `npx tsc -p tsconfig.json --noEmit` passed.
- `npx vite build` passed.
- `npm run build` passed and generated `release/班级神兽养成 Setup 3.0.1.exe`.
- Production browser preview checked main screen, today records panel, ceremony overlay, and asset preset page.
- Generated and visually inspected contact sheets for `mischief-moon-monster` and `soft-cloud-fox`.
- Confirmed generated preset script can rerun from project-local source image.
- Confirmed all 6 preset folders contain 12 PNG files with 12 unique hashes.
- Confirmed packaged `release/win-unpacked/resources/pet-presets` contains 6 preset folders with 12 PNG files each.

Known risks:

- Ceremony audio is synthetic Web Audio, not polished studio audio.
- Generated pet state images are programmatically derived; they are much better than one-image presets, but future designer-authored assets would improve quality.
