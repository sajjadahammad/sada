# Sada UI Architecture

This document describes the architectural layout, styling guidelines, design token system, and conventions for adding new screens to the Sada web application.

---

## 1. Source of Truth & Design System

The design originates directly from `sada.html` and implements an Arab-modern aesthetic tailored for bilingual (Arabic & English) voice-note-to-work processing.

### Key Visual & Brand Motifs
- **Khatam Star**: An 8-pointed Islamic geometric star formed by two overlapping squares (one rotated 45°). Used as the brand logo mark and the loading spinner (`animate-spin-slow`).
- **Girih Pattern**: SVG tile patterns (`main`, `note`, `rec`, `auth`, `brand`) defined in `src/components/brand/GirihPattern.tsx`. Provides drifting backgrounds (`animate-drift`) in hero sections.
- **Arch Shape**: Signature arch cards and buttons with `rounded-t-full rounded-b-xl` or `rounded-t-full rounded-b-hero`. Available via `src/components/brand/Arch.tsx`.
- **Waveform**: Dynamic SVG and flex-based audio bars (`src/components/motion/Waveform.tsx`) supporting breathing states (`animate-breathe`), player scrubbing, recording, and auth demo.

---

## 2. Directory & Component Layering

The application follows strict component layering rules:
```
app/ (Routes & Pages)
  └── features/ (Feature-specific composites)
        └── components/ (Reusable design primitives: ui, brand, motion, layout, icons)
```
- **Rule 1**: `app/` routes compose `features/`. Pages stay thin and declarative.
- **Rule 2**: `features/` compose `components/` and call mock/backend APIs.
- **Rule 3**: `components/` NEVER import from `features/` or `app/`.
- **Rule 4**: Server Components by default; `"use client"` is reserved for leaves with state, timers, or browser events.

### Folder Structure
```
src/
  app/
    layout.tsx                 Root layout with Google Fonts & ThemeProvider
    globals.css                Tailwind v4 entry, @theme tokens, animations
    page.tsx                   Root route (redirects to /notes)
    (app)/
      notes/page.tsx           Dashboard screen
      notes/[noteId]/page.tsx  Note detail screen
      notes/new/page.tsx       390px mobile-first audio recorder
      chat/page.tsx            Chat & agent run screen
      chat/[conversationId]/page.tsx
    (auth)/
      layout.tsx               AuthLayout: hero panel + form column + i18n
      sign-in/page.tsx         Sign in form & success state
      sign-up/page.tsx         Account creation form
      verify-email/page.tsx    Email verification with 0:30 countdown
      reset-password/page.tsx  Password reset form with RTL-flipped back link
  components/
    brand/                     Arch, GirihPattern, KhatamStar, LogoMark, Wordmark
    icons/                     Icon.tsx (28 stroke SVG icons + aliases)
    layout/                    AppSidebar, TopNav, IconRail, ThemeToggle, LanguageToggle
    motion/                    Waveform, FadeUp, PulseDot, RingPulse, TypingDots
    ui/                        Button, IconButton, Input, PasswordInput, Textarea,
                               Chip, StatusBadge, SegmentedControl, Toggle, Checkbox, Card
  features/
    notes/                     HeroCard, NoteCard, NoteList, NoteFilters,
                               WaitingOnYouCard, AskSuggestionsCard, UsageMeter,
                               FolderList, TagList
    transcript/                NoteHeader, AudioPlayer, TranscriptTabs,
                               SegmentList, SegmentRow
    ai-panel/                  SummaryCard, RequestedWorkList, RequestedWorkItem,
                               DueDateChip
    chat/                      ConversationList, ChatHeader, UserMessage,
                               AssistantMessage, AgentSteps, AgentStep, CitationChip,
                               ApprovalCard, Composer, useAgentRunDemo.ts
    recorder/                  RecorderScreen, RecordButton, LiveTimer,
                               RecorderSettings
    auth/                      AuthHeroPanel, AuthDemoCard, SignInForm, SignUpForm,
                               VerifyEmailCard, ResetPasswordForm, AuthSuccess
  lib/                         cn.ts, format-time.ts, i18n/{en,ar,index}.ts
  mocks/                       notes.ts, segments.ts, tasks.ts, conversations.ts
  types/                       note.ts, transcript.ts, task.ts, chat.ts
  styles/                      tokens.css (CSS variables for light and dark themes)
```

---

## 3. Tailwind CSS & Design Token System

The project uses **Tailwind CSS v4** with `@tailwindcss/postcss`.

### Zero Arbitrary Values Policy
No arbitrary utility classes (e.g. `p-[13px]`, `text-[17px]`, `bg-[#0E5C55]`) are permitted. All sizes map directly to:
1. Standard 4px-based dynamic scale steps (e.g. `p-3.5` = 14px, `p-5.5` = 22px, `w-21` = 84px).
2. Defined `@theme` tokens in `src/app/globals.css`.

### Color Tokens
Colors are defined as CSS variables in `src/styles/tokens.css` under `:root, [data-theme="light"]` and `[data-theme="dark"]`, then exposed in Tailwind through `@theme`:

| Token | Class | Light | Dark |
|---|---|---|---|
| `bg` | `bg-bg`, `text-bg` | `#F4EEE2` | `#0C1214` |
| `surface` | `bg-surface` | `#FFFCF6` | `#131B1E` |
| `surface-2` | `bg-surface-2` | `#EDE3D0` | `#1A2427` |
| `line` | `border-line` | `#E0D3BA` | `#243237` |
| `ink` | `text-ink` | `#1C1A15` | `#EEE7DA` |
| `muted` | `text-muted` | `#5F574A` | `#A39C8E` |
| `accent` | `bg-accent` | `#0E5C55` | `#4FBFAE` |
| `accent-ink` | `text-accent-ink` | `#FFFFFF` | `#062320` |
| `accent-soft` | `bg-accent-soft` | `#D9EAE4` | `#123430` |
| `accent-text` | `text-accent-text`| `#0B4E48` | `#7FD6C8` |
| `gold` | `text-gold` | `#8A5C12` | `#E2B663` |
| `gold-soft` | `bg-gold-soft` | `#F3E3C1` | `#3A2E14` |
| `red` | `text-red` | `#9E3324` | `#F0907F` |
| `red-soft` | `bg-red-soft` | `#F5DFD8` | `#3B1F1A` |
| `hero-bg` | `bg-hero-bg` | `#0E5C55` | `#10302D` |
| `hero-ink` | `text-hero-ink` | `#FBF5EA` | `#F1E9D9` |
| `hero-accent` | `text-hero-accent`| `#EBC77F` | `#E2B663` |
| `hero-line` | `border-hero-line`| `rgba(251,245,234,0.35)` | `rgba(241,233,217,0.28)` |
| `hero-window`| `bg-hero-window` | `rgba(251,245,234,0.08)` | `rgba(6,35,32,0.45)` |
| `hero-pattern`| stroke var | `rgba(251,245,234,0.16)` | `rgba(226,182,99,0.2)` |
| `wave` | `bg-wave` | `#CFC2A8` | `#33454B` |
| `rec` | `bg-rec` | `#F08C7C` | `#F0907F` |

### Typography Tokens
Fonts loaded via `next/font/google`:
- `font-display`: **Reem Kufi** (400, 500, 600, 700) for headlines, brand titles, and display.
- `font-ui`: **Readex Pro** (300, 400, 500, 600) for all standard interface and transcript text.
- `font-accent`: **Amiri** (400, 700) for decorative Arabic calligraphy callouts ("تكلّم. نظّم. نفّذ.").

Type Scales:
- `text-display`: 44px / line-height 1.12
- `text-title-lg`: 34px / line-height 1.2
- `text-title`: 26px / line-height 1.25
- `text-title-sm`: 20px / line-height 1.3
- `text-headline`: 18px / line-height 1.35
- `text-body-ar`: 17px / line-height 1.85 (Arabic transcripts)
- `text-body`: 15px / line-height 1.5
- `text-caption`: 13px / line-height 1.4
- `text-micro`: 11px / line-height 1.3

### Border Radii
- `rounded-chip`: 8px
- `rounded-input`: 14px
- `rounded-card`: 18px
- `rounded-card-lg`: 22px
- `rounded-hero`: 28px
- Arch radius: `rounded-t-full rounded-b-xl`

### Registered Animations
All `@keyframes` stop under `prefers-reduced-motion`:
- `animate-fade-up` (`sada-up` 0.4s)
- `animate-rise` (`sada-rise` 0.45s)
- `animate-breathe` (`sada-breathe` 1.2s infinite)
- `animate-pulse-slow` (`sada-pulse` 1.4s infinite)
- `animate-spin-slow` (`sada-spin` 2.4s linear infinite)
- `animate-pop` (`sada-pop` 0.35s)
- `animate-dot` (`sada-dot` 1.2s infinite)
- `animate-ring` (`sada-ring` 1.8s infinite)
- `animate-drift` (`sada-drift` 20s linear infinite)
- `animate-cycle` (`sada-cycle` 3s infinite)

---

## 4. Internationalization & Bi-directional (RTL/LTR) Text

- **Arabic Segments**: Set `dir="rtl"` and `lang="ar"`.
- **Mixed Content**: Use `.bidi-plaintext` (`unicode-bidi: plaintext`) to prevent punctuation flipping across Arabic and English sentences.
- **Logical Tailwind Utilities**: Use `ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-` instead of raw left/right rules so layouts flip correctly in RTL mode.
- **Dictionary**: Form copy switches via `src/lib/i18n/` (`en.ts` and `ar.ts`).

---

## 5. How to Add a New Screen

To add a new screen (e.g. `Tasks` or `Settings`):

1. **Define Types & Mocks**:
   Add relevant domain models to `src/types/` and mock sample data to `src/mocks/`.

2. **Create Feature Components**:
   Create a dedicated directory under `src/features/<feature-name>/`.
   Compose the screen using existing primitives from `src/components/ui/`, `src/components/brand/`, and `src/components/motion/`.
   Use Tailwind theme tokens for all colors, fonts, and spacing.

3. **Create the Route Page**:
   Create `src/app/(app)/<route>/page.tsx`.
   Select the appropriate layout wrapper:
   - For sidebar layouts (like Notes/Dashboard): Include `<AppSidebar currentRoute="<route>" />`.
   - For top nav layouts (like Note Detail): Include `<TopNav currentRoute="<route>" />`.
   - For icon rail layouts (like Chat): Include `<IconRail currentRoute="<route>" />`.

4. **Verify Quality**:
   Run the arbitrary class audit:
   ```bash
   Get-ChildItem -Recurse -File -Path src | Select-String -Pattern '\b[a-zA-Z0-9]+-\['
   ```
   Ensure zero matches.
   Run type checking and build:
   ```bash
   npx tsc --noEmit
   npx next build
   ```

---

## 6. IFM K2 Horizon Multi-Turn Contract

When interacting with the IFM K2 Horizon model (`api.ifm.ai/v1/chat/completions`), every assistant message in the conversation history must include a supported thinking field (`reasoning_content`, `reasoning`, `think`, `think_fast`, or `think_faster`).

- **Interceptor**: Implemented in [`src/lib/ifm.ts`](file:///c:/Users/user/Desktop/sada/src/lib/ifm.ts) via a custom fetch handler for `@ai-sdk/openai`.
- **Behavior**:
  - Automatically preserves or injects `reasoning_content` and `reasoning` into all assistant messages before sending to `/chat/completions`.
  - Caches returned reasoning traces by message content and `tool_call_id` to ensure continuity across multi-step agent reasoning loops.
  - Guarantees multi-turn compatibility without requiring the UI or caller to manually track raw reasoning tokens.

