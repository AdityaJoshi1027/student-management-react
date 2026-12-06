# Student Management — React (Week 2)

A student registration and records dashboard built with **React 19 + Vite** and plain
CSS. Records are created, searched, edited and deleted entirely in the browser and
persisted with `localStorage`.

This is Week 2 of a four-week full-stack internship. It is a **standalone frontend**:
there is no backend and no database yet. Week 3 adds a Node/Express/MySQL API and Week 4
connects the two.

**Repository:** <https://github.com/AdityaJoshi1027/student-management-react>
**Live demo:** <https://adityajoshi1027.github.io/student-management-react/>

> The live demo runs entirely in your browser. Records you add are saved to *your*
> `localStorage`, so they are private to your browser and vanish if you clear site data.
> That is exactly the limitation Week 3 and Week 4 fix with a real database.

---

## Contents

- [Quick start](#quick-start)
- [Features](#features)
- [Project structure](#project-structure)
- [How it works](#how-it-works)
- [localStorage — and why it is not a database](#localstorage--and-why-it-is-not-a-database)
- [Testing](#testing)
- [Screenshots](#screenshots)
- [Build and deploy](#build-and-deploy)
- [Limitations](#limitations)

---

## Quick start

**Prerequisites:** Node.js 20 or newer and npm.

```bash
# 1. Install dependencies (uses the committed package-lock.json)
npm install

# 2. Start the dev server
npm run dev
# → http://localhost:5173
```

Other commands:

```bash
npm run build     # production build into dist/
npm run preview   # serve the production build locally
npm test          # unit tests (Node's built-in test runner)
npm run lint      # oxlint
```

---

## Features

| Feature | Detail |
| --- | --- |
| **Register** | Six fields — name, roll number, email, course, semester, optional phone. Each record gets a stable `id`. |
| **Validate** | Required fields, email shape, semester 1–8, roll-number format, optional phone shape. Per-field inline messages; focus jumps to the first error. |
| **Unique roll number** | Duplicates rejected case-insensitively (`24scse1` collides with `24SCSE1`). Same rule for email. |
| **List** | Responsive table on desktop that becomes a stack of cards below 640px. |
| **Search** | Live filter across name, roll number and email, with a match count and a distinct empty state. |
| **Edit** | Loads the record into the form, switches to "edit" mode, excludes itself from the duplicate check. |
| **Delete** | Native `<dialog>` confirmation naming the student and roll number. Cancel is the default; nothing is removed until confirmed. |
| **Persist** | Every change is written to `localStorage`. Malformed stored data is handled rather than crashing. |
| **Accessible** | Labelled controls, `aria-invalid` + `aria-describedby` on errors, visible focus rings, keyboard-operable, `prefers-reduced-motion` respected. |
| **No extra libraries** | React and React DOM only. No UI kit, no state manager, no router, no date library. |

---

## Project structure

```
student-management-react/
├── index.html
├── package.json
├── package-lock.json            # committed for reproducible installs
├── vite.config.js
├── .gitignore
├── README.md
├── docs/
│   └── DATA_MODEL.md            # field definitions shared with Weeks 3 and 4
├── public/
│   └── favicon.svg
├── screenshots/                 # genuine captures of the running app
├── tests/
│   ├── model.test.js            # validation rules
│   └── storage.test.js          # localStorage handling
└── src/
    ├── main.jsx                 # React entry point
    ├── App.jsx                  # app shell + all CRUD state and handlers
    ├── index.css                # page-level resets
    ├── App.css                  # design tokens, layout, components
    ├── data/
    │   ├── model.js             # field list, normalisation, validation, id generation
    │   └── storage.js           # localStorage read/write with error handling
    └── components/
        ├── StudentForm.jsx      # presentational form (no validation logic)
        ├── StudentTable.jsx     # responsive table / card list
        ├── Toolbar.jsx          # stats + search
        └── ConfirmDialog.jsx    # native <dialog> confirmation
```

### Why it is split this way

`App.jsx` owns **all** state. The four components in `components/` are presentational:
they receive data and callbacks as props and never touch `localStorage` or the
validation rules. That separation is what makes the form reusable in Week 4, where the
same components talk to an API instead of local storage.

`data/model.js` has **no React imports**, so it can be unit tested directly with Node and
reused on the server side later.

---

## How it works

### State

One `records` array in `App.jsx` is the single source of truth. Adding, editing and
deleting all produce a new array, and a single `useEffect` writes that array to
`localStorage` whenever it changes. Because persistence lives in one effect rather than
in three handlers, there is no way to add a record that forgets to save itself.

Search text and the in-progress form values are separate state. The filtered list is
derived with `useMemo`, so typing in the search box never mutates the stored records.

### Validation

`validateStudent(record, existing, editingId)` returns an object of
`field → message`. An empty object means valid. The form renders one message per field
and sets `aria-invalid` only on the fields that failed.

Passing `editingId` is what lets an edited record keep its own roll number without
triggering a false "already registered" error.

### The delete dialog

`<dialog>` is used instead of a hand-built overlay, so the browser provides focus
trapping, backdrop handling and Esc-to-close. The component listens for the dialog's
`cancel` event (Esc / backdrop) and routes it through React state, keeping the DOM and
React in sync.

---

## localStorage — and why it is not a database

Records are stored under one key:

```
student-management:records:v1
```

The value is a JSON array of student objects.

**This is a demo convenience, not production storage.** Specifically:

| localStorage | A real database (Week 3) |
| --- | --- |
| One browser profile on one device | Shared by every user |
| No access control — any script on the page can read it | Credentials and permissions |
| ~5 MB limit, synchronous | Effectively unlimited, indexed |
| No query language, no indexes | SQL with indexes and joins |
| No concurrency control | Transactions |
| Cleared by the user, or by clearing site data | Backed up and durable |

Opening the site in a different browser, in a private window, or after clearing site data
shows the sample records again — the earlier records are gone. That is expected.

**Error handling.** `loadStudents()` never throws. Missing data falls back to the sample
records; unparseable JSON falls back and reports the problem in the UI; individual
incomplete records are skipped and counted. `saveStudents()` returns
`{ ok, error }` so a full quota surfaces as a visible message instead of a silent failure.

---

## Testing

### Automated — run and passing

```bash
npm test
```

28 tests across two files, using Node's built-in `node:test` runner (no test framework
dependency):

- **`tests/model.test.js`** (21) — required fields, name length, email accept/reject
  cases, semester bounds and non-integers, case-insensitive duplicate roll number and
  email, self-exclusion while editing, roll-number and phone formats, id uniqueness, and
  a regression test that a blank semester reports "please enter" rather than "out of range".
- **`tests/storage.test.js`** (7) — sample fallback on first load, save/load round trip,
  malformed JSON, non-array payload, incomplete-record skipping, unknown-field stripping,
  and quota-exceeded reporting.

### Manual — executed in a browser

Verified against the running dev server at 1440×900 and 390×844. Results are in
[`TEST_CHECKLIST.md`](TEST_CHECKLIST.md), including two bugs found and fixed during
testing.

---

## Screenshots

Captured from the running application, not mocked up.

| File | Shows |
| --- | --- |
| `desktop-dashboard.png` | Full dashboard with sample records |
| `desktop-validation-errors.png` | All required-field errors on an empty submit |
| `desktop-duplicate-error.png` | Duplicate roll number rejected (lowercase input) |
| `desktop-registration-success.png` | Successful registration + success notice |
| `desktop-edit-mode.png` | Edit form pre-filled, Save/Cancel visible |
| `desktop-delete-confirm.png` | Delete confirmation dialog |
| `desktop-search-empty.png` | Search with no matches |
| `desktop-production-build.png` | `npm run preview` serving the built bundle |
| `mobile-dashboard.png` | Top of the app at 390px |
| `mobile-student-cards.png` | Table rendered as cards on mobile |
| `mobile-validation-errors.png` | Validation errors on mobile |

---

## Build and deploy

```bash
npm run build      # output in dist/
npm run preview    # check the build locally first
```

`dist/` is a plain static bundle and can be hosted anywhere. No environment variables are
needed: this week has no backend.

### GitHub Pages — already set up

This repository deploys automatically to
<https://adityajoshi1027.github.io/student-management-react/> via GitHub Actions.

How it works:

- `.github/workflows/deploy.yml` runs on every push to `main`: install, test, build, publish.
- `vite.config.js` sets `base: '/student-management-react/'`. **This is required** — Pages
  serves the app from a subpath, so without it the built `index.html` requests
  `/assets/...` instead of `/student-management-react/assets/...` and the site shows a
  blank page.
- The repository setting is **Settings → Pages → Source: GitHub Actions** (not "Deploy from
  a branch"). If that is ever switched back to a branch, the workflow's deploys are ignored.

To deploy your own fork, push the repo, then set Pages to "GitHub Actions" once. After that
every push deploys itself.

### Netlify / Vercel

Build command `npm run build`, publish directory `dist`. For Netlify, set the base directory
to the repo root and leave the publish directory as `dist`. No redirects are needed — the app
has no client-side router.

---

## Limitations

- **No backend.** Nothing leaves the browser; two devices cannot share records.
- **`localStorage` only.** See the comparison table above.
- **No authentication.** Anyone with the browser can see and edit every record.
- **Fixed course list.** Adding a course means editing `COURSES` in
  `src/data/model.js`. That is deliberate for Week 2 — a free-text course field would
  fragment the data — but a real system would load courses from a table.
- **No pagination.** Fine for a demo; a few hundred rows would need it.
- **Sample data on first run.** The three seeded records are fictional and exist so the
  dashboard is not empty.
