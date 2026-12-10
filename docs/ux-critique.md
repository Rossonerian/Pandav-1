# BriefReady UX critique and redesign plan

Scope: read-only review of the current Next.js app. Files read: SOURCE_OF_TRUTH.md (sections 1, 2, 5, 10), AppShell, ui/ (Button, Card, Tabs, Toast), feedback/ (ClarityBar, StatusChip, RequestHighlights), layout.tsx, globals.css, intake, review, interview (page, InterviewThread, BriefEditor, HandoffPanel), readback and team pages. Not reviewed: src/styles/tokens.css (token values assumed from globals.css names), the engine/ logic, and the liquidcn registry itself. No files were edited.

Line numbers refer to the current source. The ui/ and feedback/ components are marked STUB (Divyansh Rai) in their headers, so they are expected to be replaced; the critique still applies to what they will render.

Governance note: SOURCE_OF_TRUTH.md section 10 (fonts, tokens) and section 2 rule 5 (status never by colour alone) are both affected by this redesign. Changing section 10 needs a PR approved by Hardhik and Divyansh Raj. Installing liquidcn and @base-ui/react is a new dependency and needs explicit approval first (ui-craft rule 5 and SoT section 4).

---

## 1. Principles applied

- **Clarity:** each screen states one job; text is legible at 16px body and status is always a word.
- **Deference:** the brief content leads, chrome (header, stepper, toasts) recedes to one bar.
- **Depth:** liquid glass only on the header bar and overlays (dialogs, toasts), never behind running text.
- **Hierarchy:** one H1 per page, one focal element per view (the current question, the status of the brief).
- **Consistency:** one type scale, one spacing scale (8px grid), one button hierarchy, same status vocabulary everywhere.
- **Progressive disclosure:** earlier questions, evidence quotes, export previews and destructive actions sit behind disclosure.
- **44pt targets:** every interactive control is at least 44 by 44 px, including summaries, tabs, checkboxes and chips that act.
- **Feedback:** every commit (answer saved, copy, download, edit) gets an inline, nearby response that lasts long enough to read.
- **Motion with purpose:** 150 to 250 ms ease-out, transform and opacity only, reduced-motion fallback to opacity.
- **Accessibility:** WCAG 2.2 AA; focus always visible in ink; status never by colour alone; errors in plain words.

---

## 2. Reference patterns to borrow

- **Typeform:** show one question at a time, large, with its answer controls directly under it. Borrow for the interview card.
- **Linear:** dense but calm lists with muted metadata and visible keyboard hints (for example Alt A shown next to "Ask the client"). Borrow for BriefEditor rows and the interview footer.
- **Apple Notes and Settings:** grouped inset lists with hairline dividers instead of one bordered card per row; segmented controls for two or three modes. Borrow for BriefEditor points and the Brief/Checklist switch.
- **Stripe Docs:** tabbed code or export panels with a copy button pinned top-right inside the block. Borrow for HandoffPanel.
- **Notion:** inline edit where the text itself is the control, with a visible pencil on hover and on focus. Borrow for point editing.
- **Duolingo and Apple Fitness:** a single progress ring or bar with a labelled target and a count ("3 of 5 must points confirmed"). Borrow for the clarity indicator.
- **Vercel dashboard:** a numbered stepper with done, current and upcoming states in a top bar. Borrow for the workflow nav.

---

## 3. Per component and per screen

### 3.1 AppShell header

**Current:** AppShell.tsx:66-80. Wordmark, project name, compact ClarityBar and a "Clear everything" secondary button share one row, and the header is about 120 px tall with the nav below it (AppShell.tsx:81-102).
**Problem:** Deference and hierarchy. The destructive action sits in global chrome at the same weight as navigation. Clarity appears here and again in the editor and the stopped card (duplicate, see 3.3). On mobile the header takes about a third of the first screen.
**Redesign:** one 56 px top bar on a liquid-glass surface: wordmark left, project name (truncated) centre, a Clarity pill right (number only, see 3.3). A kebab (overflow) button at 44 px opens a menu holding "Clear brief". Use liquidcn glass surface and button-group for the bar. Padding 16 px horizontal, 12 px vertical. Use Noto Sans bold for the wordmark and Biryani for the project name in ink at 14/20.

### 3.2 Stepper (AppShell.tsx:10-17, 81-102)

**Current:** six equal chips (Intake, Review, Interview, Read-back, Team, Hand-off). Only the active one is styled, with a yellow fill (AppShell.tsx:92) and text-surface text, which fails contrast on the new palette (see section 4). Hand-off is a hash anchor inside the Interview page, not a step.
**Problem:** Consistency and feedback. The stepper does not show what is done or what is next. Hand-off is listed as a step but is a section. The active chip uses the primary colour, so it competes with the primary action on every page.
**Redesign:** numbered stepper (1 to 5) with three states: done (check glyph and word "Done"), current (aria-current="step", 2 px ink underline and bold label, no fill), upcoming (muted label). Hand-off becomes a sub-link under step 3, not a sixth step. Each item 44 px tall with 8 px gaps. On narrow screens the row scrolls horizontally with a visible scroll edge, rather than wrapping to three rows. Use liquidcn tabs in its navigation variant, or a plain ol with aria-current.

### 3.3 ClarityBar (feedback/ClarityBar.tsx)

**Current:** label "Clarity N%" beside a 8 px or 12 px bar with a 1 px tick at 80% (ClarityBar.tsx:15-17, 24, 32). Transition is 300 ms (line 27). Shown in AppShell (line 76), in the editor card (BriefEditor.tsx:116) and in the stopped card (InterviewThread.tsx:332).
**Problem:** Clarity (feedback and hierarchy). The 80% tick has no label, so users cannot tell what the mark means. The same number is repeated three times on one screen. The duration is above the 150 to 250 ms band.
**Redesign:** use liquidcn progress. Show it once in the header as a pill ("Clarity 42%, target 80%") and once in the editor as a full-width bar with the target labelled beneath it: "3 of 5 must points confirmed. Ready at 80%." Keep the fill in ink (#272343) on a tertiary (#bae8e8) track and set the transition to 250 ms. Put a liquidcn tooltip on the pill explaining the formula in plain words. Remove the stopped-card repeat, or keep only the count.

### 3.4 StatusChip (feedback/StatusChip.tsx)

**Current:** pill with word label and class per status (StatusChip.tsx:5-17). Confirmed uses bg-confirmed-bg, unclear uses bg-unclear-bg, missing uses bg-missing-bg, on_hold uses surface with a border. Flip animation 240 ms with reduced-motion off (line 38).
**Problem:** Status by colour (SoT rule 5 is satisfied here because a word is present) but the four fills are the old palette and two of them are hard to tell apart in greyscale. The flip replays whenever pulseKey changes, which is fine, but the animation is decorative.
**Redesign:** liquidcn badge with a distinct glyph and border per status, not only a fill:
- Confirmed: check glyph, solid ink border, tertiary (#bae8e8) fill, text "Confirmed".
- Unclear: question-mark glyph, dashed ink border, primary-surface (#fffffe) fill, text "Unclear".
- Missing: cross glyph, ink fill (#272343), paper text (#fffffe), text "Missing".
- On hold: pause glyph, secondary surface (#e3f6f5) fill, text "On hold".
Keep the 240 ms opacity and transform flip only when the status actually changes, and keep the reduced-motion fallback.

### 3.5 RequestHighlights (feedback/RequestHighlights.tsx)

**Current:** the whole request is rendered in font-mono (line 55). Marks use only a background tint per status (lines 6-11) with status text in sr-only (line 94). Focus is a 2 px ring in accent (lines 88-90).
**Problem:** Status by colour alone (SoT rule 5): sighted users see a faint tint and no word. Mono for the whole request breaks SoT section 10 (JetBrains Mono for quoted evidence only). The tint for on_hold (surface) is almost invisible.
**Redesign:** render the request in Biryani 16/26 in ink, with the evidence spans marked by a status-specific underline, not a fill: solid 2 px ink underline for Confirmed, dotted for Unclear, double for Missing, grey dashed for On hold, plus a small badge at the end of each span showing the point ID and status word on hover and focus. Keep the quoted evidence text in JetBrains Mono 13/20 only inside the point's tooltip or detail. Focused span uses a yellow (#ffd803) background with ink text, which is the highlight role. Keep role="button" and Enter or Space behaviour (lines 70-75).

### 3.6 Button (ui/Button.tsx)

**Current:** primary is bg-accent text-surface (line 7). Padding px-4, min-h and min-w 44 (line 15). Press scale 0.97 and opacity 0.8 on active (line 17). Disabled is opacity 0.5 (line 19). Ghost variant is transparent with hover tint (line 9).
**Problem:** Contrast. Under the new palette, accent becomes yellow and surface becomes white. White text on yellow is about 1.4:1, which fails. The yellow fill also has only about 1.4:1 against the white page, so the button edge is lost. Hover uses opacity 0.9, which looks like a disabled state on yellow. No loading state.
**Redesign:** use liquidcn button with three variants:
- Primary: #ffd803 fill, #272343 text (10.7:1), 1.5 px #272343 border so the edge reads above 3:1, radius 12 px, height 48 px, horizontal padding 20 px, 16/24 Sarala bold label.
- Secondary: #fffffe fill, 1.5 px ink border, ink text, 44 px height.
- Ghost: no border, ink text, tinted #e3f6f5 on hover.
Press: scale 0.97 with a 150 ms ease-out. Loading: keep width, swap label for an inline spinner or "Saving…" as in ui-craft section 4. Disabled: keep 1.5 px border and use a 0.5 opacity fill, with the reason visible in text nearby.

### 3.7 Card (ui/Card.tsx)

**Current:** rounded-lg, 1 px line border, surface fill (Card.tsx:17). No elevation.
**Problem:** Depth. Every container is a card, so nothing groups. The page reads as a stack of boxes (Intake, Review, Interview panes).
**Redesign:** liquidcn card for the focal element only (the current question, the brief summary). Use the secondary surface (#e3f6f5) for supporting panels (request pane, hand-off), no border, 12 px radius, 24 px padding. Section groupings use liquidcn separator instead of nested cards.

### 3.8 Tabs (ui/Tabs.tsx)

**Current:** custom tablist with border-b-2 underline, 44 px targets, arrow-key handling, aria wiring (Tabs.tsx:53-79). Inactive panels are `hidden` (line 96).
**Problem:** Keyboard and ARIA are solid. The visual weight is low for the active state (accent underline in old blue), and tab labels are filenames only.
**Redesign:** keep the behaviour; replace with liquidcn tabs. Active tab: ink text, 2 px ink underline, 44 px height. Tab label: "Brief (.md)", "Context (.md)", and so on, with the file name as secondary text.

### 3.9 Toast (ui/Toast.tsx)

**Current:** a fixed bottom-right stack (Toast.tsx:51-53) with role="status" and aria-live="polite" together (role status already implies polite), dismiss after 3000 ms (line 15), no close button and no pause on hover or focus.
**Problem:** Feedback. Three seconds is too short for "Copy failed, select the text manually" to be read. The toast sits over the Hand-off download buttons and is far from the button that caused it. Errors and confirmations share one style.
**Redesign:** keep the ToastProvider API. Use 5000 ms for messages with text over 40 characters, pause on hover and focus, add a close button of 44 px, and drop the duplicate aria attribute. Use the glass surface for the toast. Errors stay in the place where the problem occurred (inline), not only in the toast. Copy and download confirmation should also appear inline as a label change ("Copied") on the button for 2 seconds.

### 3.10 Intake page (intake/page.tsx)

**Current:** H1 "Intake" 30px semibold (line 14). Read-only card showing the request in mono (lines 15-20). A primary "Start the interview" link (lines 21-23).
**Problem:** Missing core job. The intake page has no paste field, no "who, action, by when" intake line, and no 8000-character limit (SoT sections 3 and 7). The user cannot enter a request here at all. Mono is used for prose (SoT section 10).
**Redesign:** page title "Paste a client request" (Noto Sans bold 32/40). A liquidcn textarea (min 8 rows, 16/24 Biryani, ink border 1.5 px), with a character counter under it that turns to a word ("6,240 of 8,000 characters") when near the limit. Below it, a liquidcn field group for Who, Action and By when, each with a label and an example in secondary text. One primary button, "Check the request" (yellow), disabled until the text is present, with the reason stated. Once a brief exists, show the saved request read-only with a secondary "Edit request" button.

### 3.11 Review page (review/page.tsx)

**Current:** H1, a read-only request with highlights (no onSelect, line 17), and a flat list of points: status chip plus ID plus text (lines 21-30). No next action. Points are in data order, not grouped.
**Problem:** Hierarchy and progressive disclosure. The list does not show evidence, vagueness flags or the count per status. The page is a dead end: no button leads to the interview.
**Redesign:** top summary row with four counts (Confirmed 3, Unclear 2, Missing 1, On hold 0), each a button that filters the list (liquidcn toggle-group). List grouped by status, each point a row with status badge, the point text, and a disclosure "Evidence" that shows the quote in JetBrains Mono 13/20 with the vague words underlined. Primary yellow button at the bottom: "Start the interview". Request highlights become a collapsed panel on this page, not the main content.

### 3.12 Interview layout, three panes (interview/page.tsx)

**Current:** H1 text-2xl bold (line 25), which differs from the other pages' text-3xl semibold. Grid `lg:grid-cols-[1fr_1.3fr_1fr]` (line 29). Below lg the three panes stack in order: request, thread, editor (line 29, flex-col). Hand-off renders below everything (line 52). While hydrating, a single line of text (lines 17-19).
**Problem:** Hierarchy. On a phone the first thing a user sees is the whole request, not the question. At 1280 px the columns are around 380, 500 and 380 px, which makes the request text in mono hard to read. The loading state is a lone line of text.
**Redesign:**
- At 1280 px and up: 320 px request pane, fluid thread (minimum 480 px), 360 px brief editor, 24 px gap, 32 px page margin.
- 1024 to 1279 px: request pane becomes a collapsible drawer on the left, thread and editor side by side.
- Below 1024 px: one column with a liquidcn tabs switch ("Interview", "Brief", "Request"), defaulting to Interview, so the question is always above the fold.
- Hydrating state: layout-matched skeleton (question card and two rows), not a line of text.
- H1 "Interview" in the same style as the other pages (32/40 bold).
- Hand-off moves into a separate step or a bottom sheet triggered from the stepper.

### 3.13 InterviewThread: question card (InterviewThread.tsx:416-492)

**Current:** type chip and status chip (418-428), question as text-base heading (430-432), "Why I'm asking" in muted text (433-435), quick replies as secondary buttons (437-451), a label-wrapped input (453-464), then Submit (primary, 466-472), Ask the client (473-481) and Skip (482-489). Card padding 20 px (line 417).
**Problem:** Hierarchy and Typeform principle. The question, which is the only thing the user must act on, is 16px, smaller than the header above it. Four controls of similar weight sit in one row. Quick replies look like the same family as Ask the client, which has a different consequence.
**Redesign:** question as Sarala bold 24/32, the largest text on the page, with a small "Question 3 of about 7" label above it in 14/20. "Why I'm asking" as one line of 14/20 in secondary text (#2d334a on #e3f6f5). Quick replies as a vertical list of full-width 48 px rows on the tertiary surface (#bae8e8), each a single tap to answer (keep current behaviour). Answer input as a liquidcn input-group with the Submit button inside at the end, so the answer and its action read as one unit. Focus moves to this input when a new question loads (ui-craft section 3, the primary intent is entry). Card padding 24 px.

### 3.14 InterviewThread: answer input (InterviewThread.tsx:453-472)

**Current:** label "Your answer" as a wrapping label, placeholder "Type your answer and press Enter", Submit disabled when empty with no reason shown, and "Saving…" swaps the label (line 471).
**Problem:** Feedback and affordance. A disabled Submit with no explanation looks broken. The label swap changes the button width, so the layout jumps. The input has no autofocus.
**Redesign:** keep the label visible as a field label with help text: "Press Enter to submit". Submit disabled state keeps its width and shows "Type an answer to continue" as help text beneath. "Saving…" keeps the 48 px height and width by reserving the wider label width. Autofocus on each new question (see 3.13).

### 3.15 "Ask the client", "Skip", "Stop" controls (InterviewThread.tsx:286-294, 473-489)

**Current:** Stop is a ghost button in the section header (lines 286-294). Ask the client is secondary with aria-keyshortcuts="Alt+A" (line 477), and the global listener is at lines 244-253. Skip is ghost (lines 482-489). None explain their consequence.
**Problem:** Feedback, progressive disclosure and error prevention. Alt+A is hidden. "Ask the client" moves the point to On hold and adds it to the client list (the change line at 239-241 says so only after the click). Skip has no undo. Stop ends the whole interview and is easy to miss.
**Redesign:**
- Footer row under the input, left to right: Skip (ghost), Ask the client (secondary, with a visible keyboard hint "Alt A" in a liquidcn tooltip and inline kbd), Stop (ghost, moved to the footer with the label "End interview").
- Each control gets a one-line consequence in secondary text under it, for example "Moves this point to On hold and adds a client question."
- Skip shows an undo toast for 5 seconds (see 3.9) instead of silently moving on.
- Confirm "End interview" with a liquidcn dialog only if at least one must point is unclear.

### 3.16 "What changed" line (InterviewThread.tsx:317-324, 190-194)

**Current:** a paragraph above the question, in bg-paper, with text like "P3 Unclear → Confirmed · Clarity 40% → 45%" (line 191) or "Noted, nothing changed." (line 194). It persists until the next answer.
**Problem:** Feedback and hierarchy. It sits above the current question, so the user reads a past result before the next question. The arrow and bullet are typographic noise, and the two statuses are plain words without their chips.
**Redesign:** move it into the thread as a receipt directly beneath the answered question: "P3 · Unclear → Confirmed · Clarity 40% → 45%", with two StatusChips and a 14/20 line. Keep it in the history rather than a banner. Use aria-live="polite" on the receipt. If nothing changed, say "Saved. This point did not change." Use the secondary surface.

### 3.17 "Earlier questions" details (InterviewThread.tsx:297-315)

**Current:** native details with summary "Earlier questions (N)" placed above the change line and the current question. Answers are muted text.
**Problem:** Progressive disclosure and hierarchy. The disclosure is above the focal question, so it pushes the question down and competes with it. The summary has no minimum height, which fails 44 px. The default focus ring is not styled.
**Redesign:** move it below the current question, collapsed. Summary 44 px tall, with the count and the last answer as a preview ("Last: Pin down, answered"). Use liquidcn accordion for the expanded list. Each earlier item shows the question in Sarala bold 16/24 and the answer in Biryani 16/24 in body colour.

### 3.18 "Brief is ready" state (InterviewThread.tsx:326-380)

**Current:** Card with title "Brief is ready" or "Interview stopped" (line 329), clarity number, four count tiles (lines 334-351) using old status fills, a client-questions list in muted list-disc text (lines 353-364), and two CTAs: "Continue to read-back" (primary yellow, lines 366-369) and "Keep refining" (secondary, lines 370-379).
**Problem:** Hierarchy and labelling. "Brief is ready" is also shown when the interview ran out of points (not auto-stopped), which can be misleading. The tiles repeat the editor's counts. The client list is secondary text when it is the next action for the user. Two actions are at different weights but both are primary-looking.
**Redesign:** title "Your brief is ready for review" when all must points are confirmed or on hold; otherwise "Interview finished with N must points still unclear" with a warning in words. Replace tiles with one line of counts using badges. Client questions as a liquidcn card titled "Send these to the client" with a copy button (not a send button, see SoT section 2 rule 4). Primary "Continue to read-back" stays the only yellow. "Keep refining" becomes secondary.

### 3.19 Error state (InterviewThread.tsx:382-411)

**Current:** Card with role="alert", text "The question couldn't load (AI_TIMEOUT)." (line 385), Retry primary (lines 388-397), Skip secondary (lines 398-409).
**Problem:** Error copy. Internal codes (AI_TIMEOUT, HTTP_500) are shown to the user. Retry is yellow, which is fine, but Skip is the same weight as nothing else on the page and has no consequence line. The error does not say whether the answer was saved.
**Redesign:** plain sentence: "We could not load the next question. Your answers are saved." The code goes into a small details disclosure for support, or into the console. Retry is the one primary action. Skip gets the consequence line from 3.15. Use the same error style as form errors everywhere (ink border, badge "Couldn't load", icon).

### 3.20 Loading state (InterviewThread.tsx:412-415)

**Current:** Card with "Loading next question…" in muted text.
**Problem:** Loading (ui-craft section 4): a lone line of text where the layout will appear.
**Redesign:** liquidcn skeleton matching the question card: two bars for the chip row, one wide bar for the question, two for the why line, three pill shapes for the replies. Same card size so nothing shifts. Announce via aria-busy on the card, not via a spinner.

### 3.21 BriefEditor: Brief and Checklist toggle (BriefEditor.tsx:95-112)

**Current:** two Button components; the active one is variant primary (yellow) with aria-pressed (lines 96-111).
**Problem:** Hierarchy. The active mode uses the primary colour, so it competes with the real primary action. Two toggles look like two actions.
**Redesign:** liquidcn toggle-group as a segmented control: active segment ink fill (#272343) with paper text, inactive segment transparent with ink text, 44 px height, 2 px ink border around the group. Keep aria-pressed or switch to radio semantics.

### 3.22 BriefEditor: point rows (BriefEditor.tsx:119-190)

**Current:** each point is its own bordered card (line 131) with the ID in mono (line 137), StatusChip (140), raw kind and priority labels such as out_of_scope and must (141-146), an Edit ghost button (148-156), the text (173), a "To be confirmed" badge when not confirmed (174-178), and the evidence quote for confirmed points (183-187). The focused row gets a 2 px accent ring (line 132).
**Problem:** Consistency and Apple Notes grouping. Eight cards for eight points is noisy. Raw enum strings are developer labels. The "To be confirmed" badge repeats the status chip beside it. Mono is used for the ID (permitted only for evidence, SoT section 10). Accent ring is old colour.
**Redesign:** one grouped list card with hairline dividers, rows 56 px minimum. Row layout: status badge, point text (Biryani 16/24), and at the right a 44 px icon button with a pencil glyph. Kind and priority move into the secondary line as "Scope, must have" with label mapping: out_of_scope becomes "Out of scope", must becomes "Must have", nice becomes "Nice to have". Drop the "To be confirmed" badge, because the status badge already says it. Evidence quote moves into an "Evidence" disclosure (progressive disclosure) in JetBrains Mono 13/20. Focused row gets a 4 px ink left bar and yellow row tint (highlight role).

### 3.23 BriefEditor: inline edit (BriefEditor.tsx:45-73, 160-170)

**Current:** an input with autoFocus, commit on blur and on Enter, cancel on Escape (lines 62-73). Empty text is dropped silently (lines 51-54). The Escape path calls setEditingId(null) and the input then unmounts, which may trigger the blur commit depending on the browser.
**Problem:** Error prevention and feedback. An empty edit silently reverts. Escape may commit in some browsers (this needs testing, it is a risk rather than a confirmed bug). The affordance to edit is hidden behind a ghost button.
**Redesign:** the point text itself is the control (Notion pattern): 44 px tall, with a visible pencil icon always shown at 60% ink, and a focus ring on keyboard focus. Edit mode uses liquidcn input with a label "Edit P3" and help text "Press Enter to save, Escape to cancel." Empty value shows an inline error "Enter the point text or press Escape." Escape cancels without committing; guard the blur handler with a ref so it cannot commit after Escape.

### 3.24 BriefEditor: checklist (BriefEditor.tsx:192-220)

**Current:** checkboxes 20 px inside 44 px labels (lines 199-209), strikethrough and muted text when checked (line 211). Checked state lives in component state (line 29), so it is lost on reload.
**Problem:** Consistency and feedback. Native checkbox styling uses the old accent. Strikethrough plus muted colour is weak for done items. Checked state is not persisted.
**Redesign:** liquidcn checkbox at 20 px visual inside a 44 px row hit area (keep current structure). Checked item moves to a "Done" group below the open items, rather than only striking through. Text keeps ink colour, with the strike at 1 px. Persist checked state in the brief if the engine permits, or state clearly that it resets.

### 3.25 BriefEditor: client questions card (BriefEditor.tsx:222-237)

**Current:** heading "Client questions" in Sarala-style heading font at text-sm (line 224), numbered list in ink, or "No questions for the client yet." (lines 226-229).
**Problem:** Hierarchy. The list is a key output (what to send the client) but is styled as a footnote, and it repeats the list shown on the Stopped card (InterviewThread.tsx:353-364).
**Redesign:** card on the secondary surface with heading "Questions for the client" at Sarala bold 20/28 and a count. Empty state: one line ("No client questions yet. Ask a client question from an unclear point.") with no button, since the action lives in the interview. Keep the numbered list.

### 3.26 Copy buttons (BriefEditor.tsx:239-268; HandoffPanel.tsx:116-131)

**Current:** three secondary "Copy" buttons at the bottom of the editor, plus Copy and Download per tab in HandoffPanel. Feedback is a toast (BriefEditor.tsx:78-80).
**Problem:** Duplication and feedback. The same copy actions appear twice. Feedback appears in a corner far from the button.
**Redesign:** keep the copy actions in one place: the Hand-off panel (Stripe Docs pattern, copy inside the code block, top-right, 44 px). Remove the bottom row of the editor, or reduce it to a single "Copy brief" in the header overflow. The button label changes to "Copied" for 2 seconds (inline indicator).

### 3.27 HandoffPanel: tabs, pre and download (HandoffPanel.tsx:105-155)

**Current:** a card with a yellow "Download all" primary (lines 146-153) and five tabs named by filename (line 107). Each panel shows a pre (lines 110-115) in font-mono text-xs at max height 384 px, with Copy and Download secondary buttons below (116-131). "Download all" triggers five downloads with 200 ms gaps (lines 92-98).
**Problem:** Primary duplication (a second yellow on the page), mono for prose files (SoT section 10 says quotes only), 12 px text, and multiple automatic downloads that some browsers block without warning.
**Redesign:** section title "Hand-off files" (Sarala bold 24/32). Tabs as liquidcn tabs with readable labels ("Brief", "Context", "Plan prompt", "Client questions", "Brief JSON"). The pre uses Biryani 14/22 for Markdown prose and JetBrains Mono 13/20 only for brief.json. Copy sits inside the top-right of the code block. "Download all" becomes a secondary button and bundles a single zip, or shows an explanation that the browser may ask for permission to download several files. Use the secondary surface for the panel.

### 3.28 Read-back and Team placeholders (readback/page.tsx:6-7; team/page.tsx:6-7)

**Current:** H1 plus "Coming soon — owned by Divyansh Rai".
**Problem:** Empty states (ui-craft section 4) and internal wording. The line exposes internal ownership to the end user. The pages can be reached before a brief exists, with no explanation or next step.
**Redesign:** a one-line empty state, for example "Read-back is coming soon. You can review the brief in the meantime." with one secondary button "Back to the brief". Remove names. Gate the page: if no brief exists, show "Start with a request" and a primary link to Intake.

### 3.29 Global layout and fonts (layout.tsx:8-24, 36; globals.css:4-20)

**Current:** Space Grotesk, Inter and JetBrains Mono loaded via next/font/google (layout.tsx:8-24); theme aliases in globals.css (lines 4-20) map --font-heading and --font-sans to Space Grotesk and Inter.
**Problem:** Redesign scope. The new fonts (Noto Sans bold, Sarala, Biryani, JetBrains Mono) need to be loaded and aliased. The current alias names will mislead developers after the swap.
**Redesign:** load Noto Sans (weights 700), Sarala (400 and 700), Biryani (400, 600) and JetBrains Mono (400) with next/font/google, and expose --font-headline, --font-sub and --font-body and --font-mono. Keep Noto Sans as headline (the substitute for Droid Sans as stated). Add a token for focus ring in ink. Keep the reduced-motion block (globals.css:27-36).

---

## 4. Palette rules

### 4.1 Role mapping

| Role | Hex | Token name to use | Usage |
|---|---|---|---|
| Page background | #fffffe | --paper | page, cards with hairline dividers |
| Primary surface | #fffffe | --surface | cards, inputs |
| Secondary surface | #e3f6f5 | --surface-2 | supporting panels: request pane, hand-off, earlier questions, toasts (glass tint) |
| Tertiary surface | #bae8e8 | --surface-3 | quick-reply rows, selected states, confirmed fill, progress track |
| Ink (headline, stroke, button text) | #272343 | --ink | all headings, borders on controls, focus ring, primary button text |
| Body text | #2d334a | --body | all paragraphs and secondary text (no separate muted token) |
| Accent (primary button fill, highlights) | #ffd803 | --accent | one primary action per view, focused evidence highlight |

Remove --muted and --line as separate colours. Secondary text uses --body at a smaller size, not a lighter colour. Dividers use ink at 16 percent alpha. Control borders use solid ink because they need 3:1 against the surface.

### 4.2 Contrast checks (WCAG 2.2 relative luminance)

Luminance values computed from sRGB: #272343 = 0.0204, #2d334a = 0.0342, #ffd803 = 0.7042, #fffffe = 0.9993, #e3f6f5 = 0.8883, #bae8e8 = 0.7400.

| Pair | Ratio | Result |
|---|---|---|
| #272343 on #ffd803 | 10.7:1 | pass (AAA text) |
| #2d334a on #fffffe | 12.5:1 | pass (AAA text) |
| #272343 on #e3f6f5 | 13.3:1 | pass (AAA text) |
| #272343 on #bae8e8 | 11.2:1 | pass (AAA text) |
| #2d334a on #e3f6f5 | 11.1:1 | pass (AAA text) |
| #2d334a on #bae8e8 | 9.4:1 | pass (AAA text) |
| #272343 on #fffffe | 14.9:1 | pass (focus ring, borders) |
| #fffffe on #272343 | 14.9:1 | pass (inverse missing badge) |
| #ffd803 on #fffffe | 1.39:1 | FAIL as text, FAIL as control boundary (needs 3:1); fix with ink border |
| #fffffe on #ffd803 | 1.39:1 | FAIL: current Button.tsx:7 uses text-surface on accent; must change to ink |
| #bae8e8 on #fffffe | 1.33:1 | FAIL as boundary; use only as fill, with ink border for any control |
| #e3f6f5 on #fffffe | 1.08:1 | fill only; never a control boundary |

Current code failing under the new palette: Button primary text (Button.tsx:7), AppShell active step (AppShell.tsx:92, text-surface on accent), any focus ring in accent on white (RequestHighlights.tsx:89, Tabs.tsx:70), and the yellow Download all button (HandoffPanel.tsx:148) if its border is dropped.

### 4.3 Status colours

The new palette has no red or green, so status must be separated by glyph, border style and word, with fill used only as a secondary cue. Proposed set (see 3.4 for details):

- Confirmed: check glyph, solid ink border, #bae8e8 fill, word "Confirmed". Ink on #bae8e8 is 11.2:1.
- Unclear: question-mark glyph, dashed ink border, #fffffe fill, word "Unclear".
- Missing: cross glyph, #272343 fill, #fffffe text (14.9:1), word "Missing".
- On hold: pause glyph, #e3f6f5 fill, word "On hold". Ink on #e3f6f5 is 13.3:1.

Every status badge has a word and a glyph, so SoT rule 5 holds with the colour removed.

### 4.4 Yellow usage rule

Yellow (#ffd803) appears in at most one primary action per view and as the highlight of one focused evidence span or row. Current yellow use that breaks this: active nav step (AppShell.tsx:92), Brief and Checklist toggles (BriefEditor.tsx:98, 106), Retry (InterviewThread.tsx:390), Submit (466-468), Continue to read-back (367), Download all (HandoffPanel.tsx:148), Start the interview (Intake). Interview view currently shows three or four yellow controls at once.

---

## 5. Top 10 changes ranked by user impact

1. **Make the question the focal point of the interview.** Question at Sarala bold 24/32, one primary action (Submit), autofocus in the input, quick replies as full-width rows, earlier questions collapsed below. (InterviewThread.tsx:430-492, 297-315)
2. **Stop showing status by colour alone and remove raw enums.** Badges with glyph, border and word; evidence underline instead of a faint tint; kind and priority labels mapped to words. (RequestHighlights.tsx:6-11, 55; BriefEditor.tsx:140-146)
3. **Cut yellow to one primary per view and fix the contrast failures.** Ink text on yellow with a 1.5 px ink border; button text and active nav in ink; focus ring in ink. (Button.tsx:7; AppShell.tsx:92; HandoffPanel.tsx:148)
4. **Give Intake a real paste form.** Textarea with an 8000-character counter, Who / Action / By when fields, one primary "Check the request" button. (intake/page.tsx:14-23)
5. **Make Review a useful step, not a dead end.** Status count filters, grouped rows, evidence disclosure, primary "Start the interview". (review/page.tsx:12-33)
6. **Move destructive and duplicate chrome out of the header.** "Clear brief" into an overflow menu with a styled confirmation dialog; one clarity indicator with a labelled 80% target. (AppShell.tsx:66-80, 48-56; BriefEditor.tsx:115-117; InterviewThread.tsx:332)
7. **Make the stepper show progress.** Done, current and upcoming states; Hand-off becomes a section under Interview; horizontal scroll on mobile. (AppShell.tsx:10-17, 81-102)
8. **Fix the interview layout for small screens and narrow desktops.** Question first on mobile through a tab switch; 320 / fluid / 360 at 1280 px; skeleton instead of loading text. (interview/page.tsx:17-29; InterviewThread.tsx:412-415)
9. **Replace raw error codes and placeholder wording.** Plain error sentence with saved-state reassurance; empty states with one action on Read-back and Team; no internal names. (InterviewThread.tsx:385; readback/page.tsx:7; team/page.tsx:7)
10. **Rebuild the editor and hand-off for scanning and feedback.** Grouped list rows with a visible inline-edit pencil and Escape-safe editing; tabs with readable names and copy inside the code block; toasts at 5 s with hover pause; one copy location. (BriefEditor.tsx:119-190, 45-73, 239-268; HandoffPanel.tsx:105-155; ui/Toast.tsx:15)

---

Implementation order suggestion: items 3 and 2 first (token and contrast fixes, no layout change), then 1 and 4 (core flow), then 6 to 10. Each step must keep AI_PROVIDER=mock working and pass the axe checks listed in SoT section 14.
