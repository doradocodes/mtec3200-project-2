# Progress

- **2026-11-24:** Replaced the starter page with the responsive shared
  meeting task board home screen, including representative members, tasks,
  completion states, progress, and meeting-link controls.
- **2026-11-24:** Initialized shadcn/ui with the Base UI preset and added the
  generated component configuration, button component, and utility helper.
- **2026-11-24:** Updated home-screen controls to use the shadcn/ui Button
  component while retaining their existing styles and task toggle behavior.
- **2026-11-24:** Added typed fictional meeting, member, and task sample data
  with field descriptions and both open and completed tasks.
- **2026-11-24:** Added the task form and connected the meeting board to sample
  data; tasks can be added in memory for the current page session.
- **2026-11-24:** Simplified the meeting board and add-task form to follow the
  wireframe layout, preserving sample task creation and completion controls.
- **2026-11-24:** Added member settings for adding and deleting members;
  deleted members' tasks become unassigned and can be reassigned.
- **2026-11-24:** Moved the unassigned-task member selector into the task's
  owner position.
- **2026-11-24:** Enabled changing assigned members directly from the task
  board using the member selector.
- **2026-12-01:** Installed the Supabase JavaScript library and added a shared
  Supabase client in `lib/supabase.ts` that reads the public URL and publishable
  key from `.env.local`.
- **2026-12-01:** Replaced the home screen's initial sample task list with tasks
  loaded from the Supabase `tasks` table while preserving the existing layout.
- **2026-12-01:** Changed the home screen into a Supabase meeting directory and
  added a dynamic meeting task page that loads members and tasks by
  `meeting_id`.
- **2026-12-01:** Improved meeting-page Supabase error reporting to identify
  whether loading the meeting, its members, or its tasks failed and show the
  returned database error.
- **2026-12-01:** Updated the member model to use a global roster without
  `meeting_id`, and removed the obsolete member filter from meeting-page loads.
- **2026-12-01:** Connected the Add task form to insert new meeting tasks into
  Supabase and return to the task board only after a successful save.
- **2026-12-01:** Normalized Supabase member and task-owner IDs to strings so
  selected member IDs pass the Add task form's membership validation.
- **2026-12-01:** Let Supabase generate new task IDs and prevent assigning
  locally added, unsaved members to persisted tasks.
