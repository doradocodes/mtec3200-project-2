# Supabase Database Schema

This schema uses one row per record in three Supabase tables: `meetings`,
`members`, and `tasks`. Members are a global roster shared across meetings.
Column names use Supabase/PostgreSQL snake_case.

## `meetings`

Stores the shared meeting pages described by the PRD.

| Column | Supabase/PostgreSQL type | Required | Notes |
|---|---|---|---|
| `id` | `text` | Yes | Unique identifier used to associate members and tasks with a meeting. |
| `title` | `text` | Yes | Name shown on the shared meeting page. |
| `event_date` | `date` | No | Optional event date. |
| `creator` | `text` | Yes | Display name of the person who created the meeting page. |
| `shareable_link` | `text` | Yes | Public path for sharing the meeting. |
| `organizer_contact` | `text` | Yes | Instructions for contacting the organizer about an assignment. |

### Sample rows

| id | title | event_date | creator | shareable_link | organizer_contact |
|---|---|---|---|---|---|
| `meeting-example-1` | `Community Open Studio` | `2026-12-12` | `Studio organizer` | `/meetings/example-open-studio` | `Contact the organizer through the studio group chat.` |

## `members`

Stores the global member roster available to every meeting.

| Column | Supabase/PostgreSQL type | Required | Notes |
|---|---|---|---|
| `id` | `text` | Yes | Unique member identifier. |
| `display_name` | `text` | Yes | Name shown on the meeting page. |
| `contact_information` | `text` | No | Optional member contact information. |

### Sample rows

| id | display_name | contact_information |
|---|---|---|---|
| `member-example-1` | `Member A` | `null` |
| `member-example-2` | `Member B` | `null` |
| `member-example-3` | `Member C` | `null` |

## `tasks`

Stores tasks belonging to a meeting and optionally assigned to a member.

| Column | Supabase/PostgreSQL type | Required | Notes |
|---|---|---|---|
| `id` | `text` | Yes | Unique task identifier. |
| `meeting_id` | `text` | Yes | Foreign key referencing `meetings.id`. |
| `title` | `text` | Yes | Short description of the work to be done. |
| `owner_id` | `text` | No | Foreign key referencing `members.id`; `null` means the task is unassigned. |
| `due_date` | `date` | Yes | Date the task is due. |
| `status` | `text` | Yes | Allowed values are `open` or `done`. |
| `created_at` | `timestamptz` | Yes | UTC timestamp when the task was created. |
| `updated_at` | `timestamptz` | Yes | UTC timestamp when the task was last changed. |

### Sample rows

| id | meeting_id | title | owner_id | due_date | status | created_at | updated_at |
|---|---|---|---|---|---|---|---|
| `task-example-1` | `meeting-example-1` | `Bring tables for the open studio` | `member-example-1` | `2026-12-11` | `open` | `2026-11-24T15:00:00Z` | `2026-11-24T15:00:00Z` |
| `task-example-2` | `meeting-example-1` | `Print and post event flyers` | `member-example-2` | `2026-12-05` | `done` | `2026-11-24T15:00:00Z` | `2026-11-25T18:30:00Z` |
| `task-example-3` | `meeting-example-1` | `Restock ink for the shared printing station` | `member-example-3` | `2026-12-10` | `open` | `2026-11-24T15:00:00Z` | `2026-11-24T15:00:00Z` |
