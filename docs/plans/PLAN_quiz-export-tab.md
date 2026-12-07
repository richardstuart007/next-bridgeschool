# PLAN_quiz-export-tab — next-bridgeschool

## Title
Quiz Export tab on /owner — fixed list of 7 sb_subject values, download quiz.json, manual R2 copy

## Background / agreed decisions
- Producer of `quiz.json` (JSON format v1) for the bridgequiz-native app. Format is fixed by the
  app — no renaming, aliasing or reshaping of any field.
- **No R2 upload code.** The tab builds the JSON and the browser downloads it as `quiz.json`; the
  user uploads it manually to the R2 bucket at key `Quiz/quiz.json`. No credentials, no new
  package, nothing written to R2 from this project.
- **Fixed subject list, no checkboxes.** The subjects are the ones behind bridgeschool-native's
  `VIDEOS` catalogue, keyed by `sb_subject` (with `sb_owner` it is the table's primary key;
  `sb_sbid` is an identity value and could drift). Verified identical on local and prod
  (2026-10-25): 7 subjects, 151 questions, all with ≥1 answer.

  | sb_sbid | sb_subject | sb_title | sb_level | questions |
  |---|---|---|---|---|
  | 6 | Cue1st2ndControls | Cue 1st and 2nd Controls | Advanced | 17 |
  | 1006 | Lebensohl | Lebensohl | Advanced | 25 |
  | 17 | TwoWayCheckback | Two Way Checkback | Advanced | 24 |
  | 5 | BergenRaises | Bergen Raises | Intermediate | 34 |
  | 11 | MichaelsCueBid | Michaels Cue Bid | Intermediate | 25 |
  | 15 | Quantitative4NT | Quantitative 4NT | Intermediate | 10 |
  | 16 | Redoubles | Re-doubles | Intermediate | 16 |

- Owner: reuse existing `Default_owner` ('Richard') from `constants_other.ts` — no new owner constant.
- Reads via `table_fetch` with `skipCache: true` (maintenance-style export must see live data).
- No question limit here (the app caps each quiz at 50).

## Plan
- [x] 1. `src/root/constants/constants_other.ts` — add two new constants (no existing constant
      covers either):
      - `QUIZ_EXPORT_SUBJECTS` — the 7 `sb_subject` values above, with a comment saying it mirrors
        bridgeschool-native's `VIDEOS` catalogue and must be kept in step with it by hand.
      - `QUIZ_EXPORT_FILENAME = 'quiz.json'` — the download file name (same as the R2 object name).
- [x] 2. Server action `src/ui/owner/quizExport/action.ts` (`'use server'`, named exports only):
      - `fetch_QuizExportSubjects()` — `table_fetch` on `tsb_subject` where
        `sb_owner = Default_owner` and `sb_subject IN QUIZ_EXPORT_SUBJECTS`,
        `orderBy: 'sb_level, sb_title'`, `skipCache: true`. Returns the rows plus the list of any
        `QUIZ_EXPORT_SUBJECTS` entries not found in the DB.
      - `build_QuizExport()` — fetches the subjects as above, then `table_fetch` on
        `tqq_questions` where `qq_sbid IN <found sb_sbids>`, `orderBy: 'qq_sbid, qq_seq'`,
        `skipCache: true`; drops questions whose `qq_ans` is not an array with ≥1 element (same
        filter as QuizServer). Builds JSON v1:
        - `exported_at` — `new Date().toISOString()`
        - `subjects` — only subjects that end up with ≥1 question; exactly `sb_sbid, sb_owner,
          sb_subject, sb_title, sb_level`
        - `questions` — exactly `qq_qqid, qq_sbid, qq_seq, qq_detail, qq_ans, qq_rounds,
          qq_north, qq_east, qq_south, qq_west, qq_help`; values exactly as stored (null stays
          null, `qq_ans` never reordered, no parsing/trimming)
        Returns `{ ok, json (string, JSON.stringify with 2-space indent), subjectCount,
        questionCount, bytes, exported_at, missingSubjects, error }`.
      - Errors logged with `write_Logging` (`'E'`, consequence + `(error as Error).message`);
        a successful export logged `'I'` with the counts.
- [x] 3. Client component `src/ui/owner/quizExport/QuizExport.tsx` (`'use client'`):
      - On mount, loads `fetch_QuizExportSubjects()` and shows the fixed list read-only, grouped
        by `LEVELS` order (same as the dashboard) — `sb_title` and `sb_cntquestions` per row.
        Any listed subject not found in the DB is shown as a warning.
      - An "Export" `MyButton` calls `build_QuizExport()`, then downloads the returned JSON as
        `QUIZ_EXPORT_FILENAME` via a Blob + object URL.
      - Shows the result: subject count, question count, file size, `exported_at` — or the error.
      - Shows a short note of the manual step: upload the downloaded file to R2 at
        `Quiz/quiz.json` (Content-Type `application/json`).
      - All derived values computed above the JSX return (no calculation in JSX).
- [x] 4. `src/app/owner/page.tsx` — add `{ label: 'Quiz Export', content: <QuizExport /> }` after
      the existing tabs; update the file header description.
- [x] 5. `npx tsc --noEmit` passes.
- [x] 6. Write the export to a project folder instead of a browser download (agreed 2026-10-25,
      user sent `#code` on the recommended answers):
      - New constant `QUIZ_EXPORT_FOLDER = 'exports'` in `constants_other.ts` (with the existing
        `QUIZ_EXPORT_FILENAME` → file `exports/quiz.json` at the project root). File is committed
        to git (not gitignored) so each export's diff is a history of what the app received.
      - `build_QuizExport` writes the file with `node:fs/promises` (creating the folder if needed,
        overwriting the file) and returns the written path; the JSON text is no longer returned.
      - `build_QuizExport` also reads the DB name (`tdb_database`, `db_dbid = 1`, same as
        `nav-side.tsx`, `skipCache: true`) and returns it, so the tab shows which DB the file came
        from.
      - `QuizExport.tsx` — drop the Blob download; result shows path, DB name, counts, size,
        exported_at; note text updated.
      - `npx tsc --noEmit` passes.
- [x] 7. JSON format v2 — one quiz per video (trf_reference) in bridgequiz-native. Verified on
      local and prod (2026-10-25): all 151 exported questions have `qq_rfid` set, they map to
      exactly 11 references (2, 3, 19, 21, 22, 1, Lebensohl 14–18), none missing, none whose
      `rf_sbid` differs from the question's `qq_sbid`.
      - `action.ts` — add `qq_rfid` to `QUESTION_COLUMNS`, the `QuizExport_Question` type and the
        exported question object, directly after `qq_sbid`.
      - `action.ts` — new `table_fetch` on `trf_reference`, columns `rf_rfid, rf_sbid, rf_desc`,
        `rf_sbid IN <found sb_sbids>`, `orderBy: 'rf_sbid, rf_ref'`, `skipCache: true`; keep only
        rows whose `rf_rfid` is the `qq_rfid` of at least one exported question; export exactly
        those 3 columns as top-level `references`, placed between `subjects` and `questions`.
      - Integrity guard (agreed 2026-10-26 via `#code`) — if any exported question's `qq_rfid`
        is not in `references`, fail the export with an error and do not write the file.
      - Show `referenceCount` in the tab result and the success log line (agreed 2026-10-26 via
        `#code`).
      - Update the action/component headers from "version 1" to "version 2".
      - `npx tsc --noEmit` passes.

## Changes
### src/root/constants/constants_other.ts
- Added `QUIZ_EXPORT_SUBJECTS` (the 7 agreed `sb_subject` values, commented as mirroring
  bridgeschool-native's `VIDEOS` catalogue) and `QUIZ_EXPORT_FILENAME = 'quiz.json'`.

### src/ui/owner/quizExport/action.ts (new)
- `fetch_QuizExportSubjects` — `table_fetch` on `tsb_subject` (`sb_owner = Default_owner`,
  `sb_subject IN QUIZ_EXPORT_SUBJECTS`, ordered `sb_level, sb_title`, `skipCache: true`); returns
  the rows plus any listed subjects not found.
- `build_QuizExport` — fetches those subjects, then `tqq_questions` (`qq_sbid IN`, ordered
  `qq_sbid, qq_seq`, `skipCache: true`, selecting only the 11 export columns); drops questions with
  empty `qq_ans`; keeps only subjects with ≥1 question; builds JSON v1 (`exported_at`, 5 subject
  columns, 11 question columns, values as stored), pretty-printed with 2-space indent. Logs `'I'`
  on success (counts + bytes) and `'E'` on failure via `write_logging`.
- Local `QuizExport_Question` type types `qq_help` as `string | null` (the shared
  `table_Questions` type says `string`; left untouched).

### src/ui/owner/quizExport/QuizExport.tsx (new)
- Tab component: loads the subject list on mount, shows it read-only grouped by `LEVELS` with
  `sb_title` and `sb_cntquestions`, warns about missing listed subjects, shows the manual-R2-upload
  note. "Export" `MyButton` calls `build_QuizExport`, downloads the JSON as `quiz.json` via a Blob,
  then shows subjects/questions/size/exported_at or the error. All derived values computed above
  the JSX return.

### src/app/owner/page.tsx
- Added the `Quiz Export` tab after Session Storage; updated the header description.

### Step 6 — write to project folder instead of browser download
- `src/root/constants/constants_other.ts` — added `QUIZ_EXPORT_FOLDER = 'exports'` and
  `QUIZ_EXPORT_PATH` (folder + `QUIZ_EXPORT_FILENAME`, derived once so the action and the tab
  don't each re-build the same path string).
- `src/ui/owner/quizExport/action.ts` — `build_QuizExport` now reads `db_name` from
  `tdb_database` (`db_dbid = 1`, `skipCache: true`, same read as `nav-side.tsx`), writes the JSON
  to `<project root>/exports/quiz.json` with `node:fs/promises` (`mkdir` recursive, then
  overwrite), and returns `filePath` + `db_name` instead of the JSON text. The success log line now
  includes the DB name and path.
- `src/ui/owner/quizExport/QuizExport.tsx` — removed the Blob download (`downloadJson`); result
  line shows path, DB name, counts and size; note text points at `exports/quiz.json`.

### Step 7 — JSON format v2 (one quiz per reference)
- `src/ui/owner/quizExport/action.ts` — `qq_rfid` added to `QUESTION_COLUMNS`, the
  `QuizExport_Question` type and the exported question object, directly after `qq_sbid` (now 12
  question columns). New `REFERENCE_COLUMNS` (`rf_rfid, rf_sbid, rf_desc`) + `QuizExport_Reference`
  type; new `table_fetch` on `trf_reference` (`rf_sbid IN` found sbids, `orderBy: 'rf_sbid, rf_ref'`,
  `skipCache: true`), filtered to references used by ≥1 exported question, written as top-level
  `references` between `subjects` and `questions`. Integrity guard: any exported question whose
  `qq_rfid` is not in `references` throws (error lists the `qq_qqid`s), so no file is written.
  `referenceCount` added to `QuizExport_Result` and the success log line. Headers updated to
  version 2.
- `src/ui/owner/quizExport/QuizExport.tsx` — result line now includes the reference count.

## Testing
- [ ] Open /owner, select the Quiz Export tab, and confirm 7 subjects are listed: Intermediate
      (Bergen Raises 34, Michaels Cue Bid 25, Quantitative 4NT 10, Re-doubles 16) then Advanced
      (Cue 1st and 2nd Controls 17, Lebensohl 25, Two Way Checkback 24), totalling 151 questions,
      with no "not found" warning
- [ ] Click Export and confirm nothing downloads in the browser, and the tab shows "Wrote
      exports/quiz.json from database <name>" (the DB you are running against), 7 subjects,
      11 references, 151 questions, a file size and an exported_at timestamp
- [ ] Confirm exports/quiz.json now exists at the project root; click Export again and confirm it
      is overwritten (exported_at changes) rather than a second file being created
- [ ] Confirm git status lists exports/quiz.json as a new file (not ignored)
- [ ] Open exports/quiz.json and confirm: top-level keys are exactly exported_at, subjects,
      references, questions (in that order); each subject has exactly sb_sbid, sb_owner,
      sb_subject, sb_title, sb_level; each reference has exactly rf_rfid, rf_sbid, rf_desc; each
      question has exactly the 12 qq_ columns with qq_rfid directly after qq_sbid (no qq_points,
      qq_owner, qq_subject); questions run in qq_sbid then qq_seq order; null hands/qq_help appear
      as null
- [ ] Confirm references holds 11 entries in rf_sbid then rf_ref order: 2 (5), 3 (6), 19 (11),
      21 (15), 22 (16), 1 (17), then Lebensohl 14–18 (1006) — and every question's qq_rfid is one
      of them
- [ ] Spot-check one question against /admin questions: qq_ans[0] in the file is the correct answer
- [ ] Owner > Logging: confirm a build_QuizExport 'I' row "QUIZ EXPORT | <db name> | 7 subjects,
      11 references, 151 questions, … bytes → exports/quiz.json"
- [ ] Upload the file manually to R2 at Quiz/quiz.json, then open
      https://pub-13d8924a0e08436b9490bcbee03bb453.r2.dev/Quiz/quiz.json and confirm it loads as JSON
