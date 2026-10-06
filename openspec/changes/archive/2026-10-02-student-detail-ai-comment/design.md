# Design

## Context

See proposal.md for motivation. The miniprogram already has `pages/common/student-detail` (head + timeline) and `pages/teacher/score` (S07). Admin rank rows and teacher board rows already navigate to student-detail; design mockups lack a dedicated student-detail screen and any comment UI. Demo state lives in `data/demo-store.js` with role selected on the welcome screen.

## Goals / Non-Goals

**Goals:**
- One shared student-detail page with role-gated comment actions
- Teacher path: student → score adjust → 「查看详情」 → detail
- Parent path: hide empty comment block; show read-only when present
- Design HTML updated to document S07 entry + new detail screen
- Demo mock generation only (local text templates)

**Non-Goals:**
- Real LLM / cloud function calls
- Persisting comments to a remote DB
- Editable comment drafts beyond regenerate
- Parent-initiated generation
- Changing admin ranking navigation targets (already open student-detail)

## Decisions

### 1. Shared page, role-gated UI
Reuse `pages/common/student-detail` for teacher/admin; parent may keep `pages/parent/timeline` but must render the same comment-block rules (extract a small comment block component if duplication hurts).

**Why:** Spec requires the same detail shape; one implementation reduces drift.  
**Alt:** Separate teacher/admin/parent pages — rejected as redundant for demo.

### 2. Comment stored on student in demo-store
Add optional `semesterComment: string | null` (or map by studentId) on demo state; generate writes locally so parent/admin see the same text in-session.

**Why:** Parent visibility requires shared state without a backend.  
**Alt:** Teacher-only in-memory on the page — fails parent visibility.

### 3. Mock generator from logs
A pure function builds a paragraph from name, score, and recent add/deduct reasons (2–3 template variants). Brief loading state is optional for demo realism.

**Why:** Matches demo architecture; no new dependencies.  
**Alt:** Call WeChat cloud AI — out of scope this change.

### 4. Score adjust CTA placement
Put 「查看详情」 on the score-adjust student head card (text button / link), not competing with 确认加分.

**Why:** Secondary navigation; primary remains submit.  
**Alt:** Bottom third button in btn-row — crowded next to 取消/确认.

### 5. Design screens
Update `designs/index.html`: annotate S07 with 「查看详情」; add S11-style student detail (teacher with generate/copy; note parent hides empty block). Implementation aligns to that mock.

## Risks / Trade-offs

- [Board/rank still open detail directly] → Acceptable; teacher default from roster remains score adjust; board tap-to-detail is a read shortcut.
- [Mock comment quality] → Templates should cite reasons lightly; regenerate swaps variant.
- [Parent timeline vs common detail] → If two pages diverge, extract comment + timeline section; tasks should prefer one component.

## Migration Plan

Demo-only; no production migration. After apply: refresh simulator, walk teacher generate → switch role to parent and confirm comment shows; clear comment (or reset demo) and confirm parent hide.

## Open Questions

- None that block specs/tasks; real AI wiring is deferred to a later change.
