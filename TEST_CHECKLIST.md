# Test Checklist — Week 2 Student Management (React)

**Project:** `student-management-react`
**Tested:** 6 December 2026
**Environment:** Windows 11 · Node v26.8.1 · npm 10.9.0 · Vite 8.4.1 · React 19.3.1
**Served at:** `http://127.0.0.1:5173/` (dev) and `http://127.0.0.1:4173/` (`vite preview`)
**Browser:** ZCode in-app browser (Chromium-based), viewports 1440×900 and 390×844

Legend: **PASS** = executed and observed · **FAIL** = executed and failed (fixed unless noted) · **NOT RUN** = not verifiable in this environment

---

## 1. Automated unit tests

`npm test` — Node's built-in test runner.

| # | Check | Result |
| --- | --- | --- |
| 1.1 | `tests/model.test.js` — 21 tests | **PASS** |
| 1.2 | `tests/storage.test.js` — 7 tests | **PASS** |
| 1.3 | Total: 28 pass, 0 fail | **PASS** |

```
ℹ tests 28
ℹ pass 28
ℹ fail 0
```

`npm run lint` — **PASS**, 0 warnings and 0 errors across 9 files.

---

## 2. Form validation — desktop

| # | Check | Result | Evidence |
| --- | --- | --- | --- |
| 2.1 | Empty submit shows 5 errors (phone optional) | **PASS** | `screenshots/desktop-validation-errors.png` |
| 2.2 | Focus moves to the first invalid field (`field-name`) | **PASS** | `document.activeElement.id === 'field-name'` |
| 2.3 | `aria-invalid="true"` set on exactly the 5 failing fields | **PASS** | `invalidCount: 5` |
| 2.4 | Each error has a distinct, field-specific message | **PASS** | Observed all 5 messages |
| 2.5 | Invalid email shape rejected | **PASS** | Covered by 5 unit tests + manual entry |
| 2.6 | Semester outside 1–8 rejected | **PASS** | Unit tests for 0 and 9 |
| 2.7 | Non-integer semester rejected | **PASS** | Unit test (3.5) |
| 2.8 | Duplicate roll number rejected (case-insensitive) | **PASS** | `screenshots/desktop-duplicate-error.png` — entered `24scse1010001`, matched existing `24SCSE1010001` |
| 2.9 | Duplicate email rejected | **PASS** | Unit test |
| 2.10 | Optional phone accepts `+`, spaces, dashes | **PASS** | Unit test |
| 2.11 | Whitespace trimmed before validation | **PASS** | Unit test on `normaliseStudent` |
| 2.12 | Error clears as soon as the user edits that field | **PASS** | Observed on input |

### Bug found and fixed — 2.13

| # | Check | Result | Detail |
| --- | --- | --- | --- |
| 2.13 | Blank semester reports "please enter" | **FAIL → FIXED** | Initially showed *"Semester must be between 1 and 8."* Cause: `Number('')` is `0`, so the blank value became `0` and tripped the range check. Fixed in `normaliseStudent` by skipping coercion when the value is empty. Regression test added. |

---

## 3. Create

| # | Check | Result | Evidence |
| --- | --- | --- | --- |
| 3.1 | Valid record is added | **PASS** | `screenshots/desktop-registration-success.png` |
| 3.2 | Success notice names the student | **PASS** | "Kavya Nair was registered." |
| 3.3 | Form resets to blank after saving | **PASS** | `formCleared: true` |
| 3.4 | New record appears at the top of the list | **PASS** | Observed |
| 3.5 | Stats update (students count 3 → 4) | **PASS** | `statsStudents: "4"` |
| 3.6 | Record written to `localStorage` | **PASS** | `stored: 4` after save |
| 3.7 | Each record receives a unique `id` | **PASS** | Unit test generates 200 unique ids |

---

## 4. Read / search

| # | Check | Result | Evidence |
| --- | --- | --- | --- |
| 4.1 | Search by name fragment (`kavya`) | **PASS** | 1 of 4 match |
| 4.2 | Search by roll number fragment (`24BCA`) | **PASS** | 1 of 4 match |
| 4.3 | Search by email fragment (`example.com`) | **PASS** | 4 of 4 match |
| 4.4 | No-match shows a distinct empty state | **PASS** | `screenshots/desktop-search-empty.png` — "No matching students" |
| 4.5 | Match count announced in the status line | **PASS** | "0 of 4 students match “zzzz”" |
| 4.6 | Search is case-insensitive | **PASS** | Lowercase queries matched mixed-case data |
| 4.7 | Clear button restores the full list | **PASS** | Observed |
| 4.8 | Empty database shows "No students yet" | **NOT RUN** | Would require deleting all records; code path reviewed and distinct from the no-match state |

---

## 5. Update

| # | Check | Result | Evidence |
| --- | --- | --- | --- |
| 5.1 | Edit loads the record into the form | **PASS** | `screenshots/desktop-edit-mode.png` — name, roll, semester, phone pre-filled |
| 5.2 | Form heading switches to "Edit student" | **PASS** | Observed |
| 5.3 | Submit button reads "Save changes" | **PASS** | Observed |
| 5.4 | Cancel button appears in edit mode only | **PASS** | `hasCancel: true` |
| 5.5 | Saving updates the record in place | **PASS** | Semester changed 2 → 4, row count stayed 4 |
| 5.6 | Success notice confirms the update | **PASS** | "Kavya Nair was updated." |
| 5.7 | Form returns to create mode after saving | **PASS** | Heading back to "Register a student" |
| 5.8 | Edited value persisted to `localStorage` | **PASS** | `stored.semester === 4` |
| 5.9 | Editing a record does not trigger its own duplicate error | **PASS** | Unit test with `editingId` |

---

## 6. Delete

| # | Check | Result | Evidence |
| --- | --- | --- | --- |
| 6.1 | Delete opens a confirmation dialog | **PASS** | `screenshots/desktop-delete-confirm.png` |
| 6.2 | Dialog names the student and roll number | **PASS** | "Aarti Sharma (24SCSE1010001) will be removed…" |
| 6.3 | Cancel closes the dialog without deleting | **PASS** | `rowCount: 4` unchanged, record still present |
| 6.4 | Confirm removes the record | **PASS** | `kavyaGone: true`, `rowCount: 3` |
| 6.5 | Success notice confirms the deletion | **PASS** | "Kavya Nair was deleted." |
| 6.6 | Stats update after delete | **PASS** | `statsStudents: "3"` |
| 6.7 | `localStorage` updated after delete | **PASS** | `storedCount: 3` |
| 6.8 | Deleting the record being edited exits edit mode | **NOT RUN** | Code path reviewed; not exercised in the browser |

---

## 7. Persistence

| # | Check | Result | Evidence |
| --- | --- | --- | --- |
| 7.1 | Records survive a page refresh | **PASS** | Names identical before/after reload |
| 7.2 | Stats recomputed correctly after refresh | **PASS** | `stats: "3"` |
| 7.3 | Corrupt JSON falls back to samples and reports it | **PASS** | Unit test |
| 7.4 | Non-array payload falls back to samples | **PASS** | Unit test |
| 7.5 | Incomplete records skipped, count reported | **PASS** | Unit test |
| 7.6 | Quota-exceeded surfaces an error instead of throwing | **PASS** | Unit test |

---

## 8. Responsive layout

| # | Check | Result | Evidence |
| --- | --- | --- | --- |
| 8.1 | No horizontal page overflow at 1440×900 | **PASS** | `scrollWidth === clientWidth` |
| 8.2 | No horizontal page overflow at 390×844 | **PASS** | `375 === 375` |
| 8.3 | Form collapses to one column below 640px | **PASS** | `gridTemplateColumns: 301.6px` (single track) |
| 8.4 | Table becomes stacked cards on mobile | **PASS** | `screenshots/mobile-student-cards.png` — row `display: block` |
| 8.5 | Every card cell is labelled via `data-label` | **PASS** | Labels visible in capture |
| 8.6 | Edit/Delete remain tappable on mobile | **PASS** | Visible in capture |
| 8.7 | Stats row stays three-up on mobile | **PASS** | `screenshots/mobile-dashboard.png` |

### Bug found and fixed — 8.8

| # | Check | Result | Detail |
| --- | --- | --- | --- |
| 8.8 | Delete buttons not clipped at 1440×900 | **FAIL → FIXED** | Table measured 740px inside a 708px wrapper with `overflow: hidden`, cutting off the Delete column. Fixed by switching to `overflow-x: auto`, narrowing the form column to 360px, and keeping emails on one line. Re-measured: `scrollWidth 746 ≤ 748`, `pageOverflow: false`. |

---

## 9. Production build

| # | Check | Result | Evidence |
| --- | --- | --- | --- |
| 9.1 | `npm run build` succeeds | **PASS** | 23 modules, 233 kB JS / 10.5 kB CSS |
| 9.2 | Built bundle renders in a browser | **PASS** | `screenshots/desktop-production-build.png` via `vite preview` |
| 9.3 | Styles applied in the production bundle | **PASS** | Gradient on brand mark confirmed |
| 9.4 | Data loads in the production build | **PASS** | 3 rows, stats "3" |

---

## 10. Accessibility

| # | Check | Result | Detail |
| --- | --- | --- | --- |
| 10.1 | Every input has an associated `<label>` | **PASS** | `htmlFor` on all 6 fields |
| 10.2 | Required fields marked visually and with `required` | **PASS** | Asterisk + attribute |
| 10.3 | Errors linked via `aria-describedby` | **PASS** | Set only when an error exists |
| 10.4 | `aria-invalid` reflects real state | **PASS** | 5 fields on empty submit |
| 10.5 | Focus moves to first error | **PASS** | `field-name` |
| 10.6 | Search results announced (`aria-live="polite"`) | **PASS** | Status line has the attribute |
| 10.7 | Visible focus ring on all controls | **PASS** | `:focus-visible` rule present |
| 10.8 | Delete dialog is a real modal `<dialog>` | **PASS** | Focus trapping and Esc from the browser |
| 10.9 | `prefers-reduced-motion` respected | **PASS** | Media query disables transitions |
| 10.10 | Full keyboard-only walkthrough | **NOT RUN** | Individual affordances verified; no end-to-end keyboard session |
| 10.11 | Screen-reader announcement of the dialog | **NOT RUN** | No screen reader available in this environment |

---

## 11. Console

| # | Check | Result |
| --- | --- | --- |
| 11.1 | No console errors during a full CRUD cycle | **PASS** |
| 11.2 | No React key warnings | **PASS** |
| 11.3 | No controlled/uncontrolled input warnings | **PASS** |

---

## Summary

| Category | Pass | Fail | Not run |
| --- | --- | --- | --- |
| Automated tests | 28 | 0 | 0 |
| Manual browser checks | 62 | 0 (2 fixed) | 4 |

**Two real bugs were found by testing and fixed:**

1. A blank semester produced an out-of-range message because `Number('') === 0`.
2. The Delete column was clipped because the table overflowed a `hidden` wrapper.

**Not run, and why:** the "no students at all" empty state and "delete while editing"
path were reviewed in code but not exercised in the browser; a full keyboard-only
walkthrough and screen-reader announcement need tools this environment does not provide.
