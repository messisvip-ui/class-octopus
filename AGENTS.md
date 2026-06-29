# AGENTS.md

## 🏆 Project Overview: Class OCPet (班级神兽养成系统)
An offline, touch-first classroom management software tailored for an all-in-one interactive whiteboard (一体机). It transforms traditional class points (e.g., Classcraft/Class Optimization Master) into a collective pet-raising game for a class of 39 students. It emphasizes positive reinforcement, downplays negative reinforcement, and features a live, responsive virtual pet driven by DeepSeek R1/V3.

---

## 👥 Target Users & Environment
- **Platform:** Windows 10/11 Classroom Interactive Whiteboard (一体机).
- **Interaction:** Touch-first (large hit targets, intuitive gestures, no tiny cursor UI).
- **Data Privacy:** 100% Offline, localized data privacy. No cloud login required.

---

## 🛠️ Tech Stack Constraints
- **Architecture:** Desktop App (Electron + Vite + Vue3/React OR Python with PySide6/PyQt6). Choose a lightweight, easily bundleable framework that Reasonix can compile efficiently.
- **Database:** Local SQLite or structured JSON file storage.
- **LLM Integration:** DeepSeek API client (supports API key & base URL configuration).

---

## 📊 Core Feature Specifications

### 1. The Core Mechanic: Shared Class Pet (班级共养)
- **Unified Entity:** The whole class (39 students) shares **ONE** pet, binding collective honor.
- **Status Bars (Global):**
  - **Level / EXP (等级/经验值):** Increases with student positive behaviors. Higher levels unlock class-wide rewards.
  - **Health / Constitution (健康度/体质):** Starts at 100%. Decreases with negative behaviors.
- **Evolution Mechanism (进化机制):**
  - Multi-stage evolution linked to Level (e.g., Level 1-5: Egg 🥚, Level 6-15: Hatchling 🐣, Level 16+: Cat 🐱).
  - Reaching specific levels unlocks **Class Rewards** (customizable by the headteacher, e.g., "Friday Movie Afternoon").
- **Sickness Status (生病状态):**
  - If Health drops to 0, the pet enters a "Sick" state with altered UI visuals (e.g., sad look, grayscale).
  - While sick, normal level rewards are frozen. The pet can only be "Healed" through a streak of class-wide positive behaviors (e.g., 5 consecutive good deeds).

### 2. Fast & Error-Proof Point Management (极简加减分)
- **Input Pipeline:** A "Smart Import" box where the teacher copies and pastes raw columns directly from Excel (Column 1: Student ID, Column 2: Name). Automatically parses and populates the roster.
- **Touch-Friendly Scoring Layout:**
  - One-click multi-select: Tap student avatars to select multiple students, then tap a behavior card.
- **Core Value Categories (Pre-configured & Editable via Settings):**
  *The system must pre-populate these specific character traits as quick-click scoring cards:*
  - **Habits (行为习惯):** 见人问声好 (Greeting), 走路靠右行 (Walk on Right), 清洁自己做 (Do Cleaning), 饭菜吃干净 (No Waste), 写字姿势正 (Posture), 做操有精神 (Energetic Drill), 每天勤读书 (Daily Reading), 主动常提问 (Active Questioning).
  - **Character (品格素养):** 诚实 (Honesty), 担当 (Responsibility), 负责 (Accountability), 分享 (Sharing), 友爱 (Fraternity), 善良 (Kindness), 上进 (Ambition), 勤奋 (Diligence), 自信 (Confidence), 情商 (EQ).
- **Action Mapping:**
  - **Positive Action (加分):** Adds individual points $\rightarrow$ Converts to Pet EXP $\rightarrow$ "Student X fed an apple to the Pet".
  - **Negative Action (减分):** Deducts individual points $\rightarrow$ Drops Pet Health $\rightarrow$ "Pet was caught in the rain, Health -1".

### 3. DeepSeek AI Live Interaction (智能即时反馈)
- **Trigger Mechanic:** To avoid interrupting the teaching flow, standard actions only update numerical stats. The AI text bubble triggers **ONLY** when a cumulative threshold is met (e.g., every 10 points gained globally) or a special milestone/achievement is unlocked.
- **UI Presentation:** A beautifully designed overlay speech bubble next to the pet. No intrusive popups.
- **Default AI Persona (Initial Settings):**
  - High affinity, ultra-cute, supportive, emotional-value provider, loves praising children with primary-school-appropriate humor.
- **System Customization:** System prompt must be editable via the Teacher's Dashboard to allow changing the pet's personality later.

### 4. Foolproof Asset Management (防呆多媒体导入)
- **Initial State:** Fallback to standard high-resolution emojis if custom assets are missing.
- **Drag-and-Drop Replacement Pipeline:**
  - Settings page features a "Pet Assets Manager".
  - Sections labeled by evolution stages: `[Egg Stage]`, `[Child Stage]`, `[Adult Stage]`.
  - Teachers can drop any `.png`, `.jpg`, `.gif`, or `.mp4` into the designated drop-zone box. The system automatically renames and maps it to the respective state, bypassing any manual code or file configuration.

### 5. Data Backup & Local Export
- Single-button export feature that compiles the SQLite/JSON database into a portable file format or a simple local LAN directory back up to prevent data loss upon whiteboard system resets.

---

## 📝 Development Roadmap & Progress Log
*Reasonix: Please check `[x]` the boxes as you complete each sub-task. Do not skip steps.*

### Phase 1: Environment & Local Database Configuration
- [x] Initialize the project framework (Electron desktop container).
- [x] Implement local database schema (Students table, Scoring logs, Pet status table).
- [x] Implement Excel Clipboard Parse Engine (Paste text directly to generate student list).
- [x] Design local backup configuration system.

### Phase 2: Core UX Design & Scoring System
- [x] Build touch-first Main Interface (Grid of 39 students, large interactive pet avatar area).
- [x] Implement multi-select student actions.
- [x] Build Preset Scoring Panel containing the teacher's 18 custom character values.
- [x] Write logic mapping individual student metrics to the global Pet EXP and Health bars.

### Phase 3: Evolution & Sickness State Engine
- [x] Implement Pet XP progression logic and evolution breakpoints.
- [x] Build custom reward triggers when evolution thresholds are reached.
- [x] Implement the "Health = 0 Sickness State" block mechanics and the collective healing quest state.

### Phase 4: DeepSeek API & Interactive Bubble
- [x] Integrate standard DeepSeek API client with adjustable endpoint/key settings.
- [x] Create UI text bubble widget with auto-dismiss timers.
- [x] Program the cumulative point tracker (+10 pts trigger) and inject the default "High Affinity & Cute" System Prompt.
- [x] Create system prompt editor in settings page.

### Phase 5: Drag-and-Drop Multimedia Loader
- [x] Create UI placeholder assets utilizing standard Emojis.
- [x] Develop Drag-and-Drop file capture pipeline in settings page.
- [x] Handle asset path persistence for `.gif`, `.mp4`, and static images.
- [x] Final compilation, testing of touchscreen collision bounds, and packaging.

### Phase 6: Product Polish & v3.0.1 UX Patch
- [x] Fix Today Records panel layering and placement so it no longer blocks the main classroom controls.
- [x] Make Today Class Challenge customizable by title, target, unit, and tracked behavior.
- [x] Add preset challenge ceremonies with sound and motion: applause, fireworks, star rain, and drumroll.
- [x] Refresh Today Challenge, Today Spotlight, and Today Records immediately after undo countdown expiry or undo success.
- [x] Fix desk-pet drag/resize persistence so moving the pet does not enlarge it.
- [x] Upgrade built-in pet presets from single image to 3 stages x 4 states.
- [x] Add an original trendy mischievous plush-monster pet preset while avoiding direct IP copying.
- [x] Write full handoff documentation for the next AI agent in `HANDOVER.md` and `AGENT_PROGRESS.md`.

### Phase 7: Pet-Led Home UX & v3.0.2 Patch
- [x] Redesign the main classroom screen so the class pet is the visual lead.
- [x] Move student roster, behavior commands, and tasks into touch-friendly collapsible tools.
- [x] Fix Today Records with a body-level portal so it stays above classroom drawers.
- [x] Add homepage redemption for unlocked full-class rewards.
- [x] Change class challenge completion ceremonies to collective language with no individual names.
- [x] Add a lightweight confetti/ribbon ceremony variant and sound.
- [x] Trigger a class-pet AI encouragement after challenge completion using recent positive behavior highlights.
- [x] Keep the encouragement bubble visible until the teacher taps the high-five button.
- [x] Package and validate `release/班级神兽养成 Setup 3.0.2.exe`.

### Ongoing Agent Progress Rule
- [ ] Every future AI agent must update `AGENT_PROGRESS.md` before handoff.
- [ ] Every UI-facing change must be visually checked in browser or Electron, not only by reading code.
