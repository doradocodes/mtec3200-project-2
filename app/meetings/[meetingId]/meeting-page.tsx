"use client";

// Load React state and lifecycle support for meeting-specific records.
import { useEffect, useState } from "react";
// Provide navigation back to the meeting directory.
import Link from "next/link";
// Import the shared Supabase client for database access.
import { supabase } from "@/lib/supabase";
// Reuse existing meeting controls for the task board.
import { AddTaskForm } from "@/components/add-task-form";
// Reuse existing member controls for this meeting.
import { MemberSettings } from "@/components/member-settings";
// Reuse the existing shadcn button styles.
import { Button } from "@/components/ui/button";
// Reuse application record types for meetings, members, and tasks.
import type { Meeting, Member, Task } from "@/lib/sample-data";

// Format dates consistently with the existing meeting task board.
function formatDate(date: string) {
  // Parse a date-only value as UTC to avoid timezone shifts.
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
}

// Render the public task board for one meeting.
export default function MeetingPage({ meetingId }: { meetingId: string }) {
  // Store the selected meeting record after it is loaded.
  const [meeting, setMeeting] = useState<Meeting | null>(null);
  // Store tasks belonging to the selected meeting.
  const [tasks, setTasks] = useState<Task[]>([]);
  // Store members belonging to the selected meeting.
  const [members, setMembers] = useState<Member[]>([]);
  // Keep track of temporary members that do not yet exist in Supabase.
  const [temporaryMemberIds, setTemporaryMemberIds] = useState<string[]>([]);
  // Track the initial meeting, member, and task query.
  const [isLoading, setIsLoading] = useState(true);
  // Preserve one readable error state for data loading failures.
  const [loadError, setLoadError] = useState("");
  // Track whether the add-task form is open.
  const [isAddingTask, setIsAddingTask] = useState(false);
  // Track whether member settings are open.
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  // Preserve assignment validation feedback.
  const [assignmentError, setAssignmentError] = useState("");

  // Load meeting-specific records whenever the route meeting ID changes.
  useEffect(() => {
    // Prevent state updates after this route leaves the screen.
    let isActive = true;

    // Load the meeting, its members, and its tasks from Supabase.
    async function loadMeetingData() {
      // Clear a previous load error before querying.
      setLoadError("");
      // Mark the combined data load as active.
      setIsLoading(true);

      // Request the meeting row identified by the dynamic route.
      const meetingResult = await supabase
        .from("meetings")
        .select("id, title, event_date, creator, shareable_link, organizer_contact")
        .eq("id", meetingId)
        .maybeSingle();
      // Request the global member roster because members are shared by all meetings.
      const membersResult = await supabase
        .from("members")
        .select("id, display_name, contact_information");
      // Request tasks whose meeting_id matches the route.
      const tasksResult = await supabase
        .from("tasks")
        .select("id, meeting_id, title, owner_id, due_date, status, created_at, updated_at")
        .eq("meeting_id", meetingId);

      // Report a meeting query failure with its returned Supabase message.
      if (meetingResult.error) {
        if (isActive) {
          setLoadError(`Unable to load meeting: ${meetingResult.error.message}`);
          setIsLoading(false);
        }
        return;
      }

      // Report a missing meeting separately from database query failures.
      if (!meetingResult.data) {
        if (isActive) {
          setLoadError("Meeting not found.");
          setIsLoading(false);
        }
        return;
      }

      // Identify whether the member query prevented the page from loading.
      if (membersResult.error) {
        if (isActive) {
          setLoadError(`Unable to load meeting members: ${membersResult.error.message}`);
          setIsLoading(false);
        }
        return;
      }

      // Identify whether the task query prevented the page from loading.
      if (tasksResult.error) {
        if (isActive) {
          setLoadError(`Unable to load meeting tasks: ${tasksResult.error.message}`);
          setIsLoading(false);
        }
        return;
      }

      // Convert the selected meeting to the application field shape.
      const loadedMeeting: Meeting = {
        id: meetingResult.data.id,
        title: meetingResult.data.title,
        eventDate: meetingResult.data.event_date ?? undefined,
        creator: meetingResult.data.creator,
        shareableLink: meetingResult.data.shareable_link,
        organizerContact: meetingResult.data.organizer_contact,
      };
      // Convert member records to the application field shape.
      const loadedMembers: Member[] = (membersResult.data ?? []).map((row) => ({
        // Normalize database IDs because HTML select values are always strings.
        id: String(row.id),
        displayName: row.display_name,
        contactInformation: row.contact_information ?? undefined,
      }));
      // Convert task records to the application field shape.
      const loadedTasks: Task[] = (tasksResult.data ?? []).map((row) => ({
        // Keep task IDs consistent with the string-based application model.
        id: String(row.id),
        meetingId: row.meeting_id,
        title: row.title,
        // Keep owner IDs consistent with normalized select option values.
        ownerId: row.owner_id === null ? null : String(row.owner_id),
        dueDate: row.due_date,
        status: row.status === "done" ? "done" : "open",
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      }));

      // Apply the loaded records only if this route is still active.
      if (isActive) {
        setMeeting(loadedMeeting);
        setMembers(loadedMembers);
        // Freshly loaded members all exist in Supabase.
        setTemporaryMemberIds([]);
        setTasks(loadedTasks);
        setIsLoading(false);
      }
    }

    // Begin loading records for this meeting.
    void loadMeetingData();

    // Disconnect the active flag when this route unmounts.
    return () => {
      isActive = false;
    };
  }, [meetingId]);

  // Add a member to the shared global roster locally.
  function addMember(displayName: string) {
    // Remember this temporary ID so it cannot be saved as a database owner.
    const id = crypto.randomUUID();
    // Track the member until member creation is persisted separately.
    setTemporaryMemberIds((current) => [...current, id]);
    // Append a local member without a meeting-specific foreign key.
    setMembers((current) => [...current, {
      id,
      displayName,
    }]);
  }

  // Remove a member and unassign that member's local tasks.
  function deleteMember(id: string) {
    // Capture the update time for unassigned tasks.
    const updatedAt = new Date().toISOString();
    // Remove the selected member from the local member list.
    setMembers((current) => current.filter((member) => member.id !== id));
    // Unassign any local task currently owned by the removed member.
    setTasks((current) => current.map((task) =>
      task.ownerId === id ? { ...task, ownerId: null, updatedAt } : task,
    ));
  }

  // Assign a task to an existing member from this meeting.
  function assignTask(taskId: string, ownerId: string) {
    // Reject assignment values that do not match a meeting member.
    if (!members.some((member) => member.id === ownerId)) {
      setAssignmentError("Select an existing member to assign this task.");
      return;
    }
    // Clear a previous assignment error.
    setAssignmentError("");
    // Capture the update time for the assignment.
    const updatedAt = new Date().toISOString();
    // Update the matching task locally.
    setTasks((current) => current.map((task) =>
      task.id === taskId ? { ...task, ownerId, updatedAt } : task,
    ));
  }

  // Toggle a task between open and done locally.
  function toggleTask(id: string) {
    // Capture the update time for the status change.
    const updatedAt = new Date().toISOString();
    // Update the matching task status locally.
    setTasks((currentTasks) =>
      currentTasks.map((task) =>
        task.id === id
          ? {
              ...task,
              status: task.status === "done" ? "open" : "done",
              updatedAt,
            }
          : task,
      ),
    );
  }

  // Save a new task to Supabase before returning to the meeting board.
  async function addTask(task: { title: string; ownerId: string; dueDate: string }) {
    // Temporary members have no database record to satisfy the owner foreign key.
    if (temporaryMemberIds.includes(task.ownerId)) {
      // Explain why this local-only member cannot own a saved task.
      throw new Error("This member is temporary and cannot be assigned to a saved task. Select a member saved in Supabase.");
    }
    // Create timestamps for the required task timestamp columns.
    const now = new Date().toISOString();
    // Let Supabase generate the task ID instead of sending a UUID to a bigint column.
    const { data, error } = await supabase
      .from("tasks")
      .insert({
        meeting_id: meetingId,
        title: task.title,
        owner_id: task.ownerId,
        due_date: task.dueDate,
        status: "open",
        created_at: now,
        updated_at: now,
      })
      .select("id, meeting_id, title, owner_id, due_date, status, created_at, updated_at")
      .single();
    // Keep the form open and surface Supabase's error when the insert fails.
    if (error) throw new Error(`Unable to save task: ${error.message}`);
    // Treat a successful response without a returned row as an explicit failure.
    if (!data) throw new Error("Unable to save task: Supabase returned no task record.");
    // Convert the inserted database row into the application task shape.
    const savedTask: Task = {
      // Use strings for IDs throughout the task board and its form controls.
      id: String(data.id),
      meetingId: String(data.meeting_id),
      title: data.title,
      ownerId: data.owner_id === null ? null : String(data.owner_id),
      dueDate: data.due_date,
      status: data.status === "done" ? "done" : "open",
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };
    // Show the saved record on the meeting board immediately.
    setTasks((currentTasks) => [...currentTasks, savedTask]);
    // Return from the add-task form only after the insert succeeds.
    setIsAddingTask(false);
  }

  // Render the same responsive task-board layout for the selected meeting.
  return (
    <main className="min-h-screen bg-white text-neutral-950">
      <div className="mx-auto flex min-h-screen w-full max-w-md flex-col px-6 pb-6 pt-8">
        <header className="flex items-center justify-between text-xl font-bold tracking-tight">
          <Link href="/" aria-label="Back to meetings" className="focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900">
            src
          </Link>
          {/* Hide Settings while another meeting screen panel is open. */}
          {!isSettingsOpen && !isAddingTask && (
            <Button type="button" variant="outline" onClick={() => setIsSettingsOpen(true)}>
              Settings
            </Button>
          )}
        </header>

        {/* Show member settings when requested. */}
        {isSettingsOpen ? (
          <MemberSettings members={members} onAdd={addMember} onDelete={deleteMember} onBack={() => setIsSettingsOpen(false)} />
        ) : isAddingTask ? (
          // Show the existing add-task form for this meeting.
          <AddTaskForm
            members={members}
            onCancel={() => setIsAddingTask(false)}
            onSave={addTask}
          />
        ) : (
          <section className="flex flex-1 flex-col pt-10" aria-labelledby="meeting-title">
            {/* Show loading and error states before meeting content. */}
            {isLoading ? (
              <p className="text-sm text-neutral-600">Loading meeting...</p>
            ) : loadError ? (
              <p role="alert" className="text-sm text-red-700">{loadError}</p>
            ) : meeting ? (
              <>
                <h1 id="meeting-title" className="text-2xl font-semibold">
                  Event: {meeting.title}
                </h1>
                {/* Show the meeting date when it is available. */}
                {meeting.eventDate && (
                  <p className="mt-1 text-sm text-neutral-600">
                    {formatDate(meeting.eventDate)}
                  </p>
                )}

                {/* Render the existing task list or its empty state. */}
                {tasks.length === 0 ? (
                  <p className="mt-6 text-sm text-neutral-600">No tasks yet.</p>
                ) : (
                  <ul className="mt-6 space-y-5">
                    {tasks.map((task) => {
                      // Find the current owner for task assignment controls.
                      const owner = members.find((member) => member.id === task.ownerId);
                      return (
                        <li key={task.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4">
                          <div className="flex min-w-0 items-start gap-3">
                            <input
                              id={`task-${task.id}`}
                              type="checkbox"
                              checked={task.status === "done"}
                              onChange={() => toggleTask(task.id)}
                              aria-label={`Mark ${task.title} as done`}
                              className="mt-1 size-6 shrink-0 cursor-pointer accent-neutral-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900"
                            />
                            <div className="min-w-0">
                              <label htmlFor={`task-${task.id}`} className="cursor-pointer text-base font-medium">
                                {task.title}
                              </label>
                              <p className="mt-1 text-xs text-neutral-600">
                                Due {formatDate(task.dueDate)}
                              </p>
                            </div>
                          </div>
                          <div className="flex min-w-0 items-center gap-2 pt-1 text-sm">
                            {members.length > 0 ? (
                              <select
                                id={`assign-${task.id}`}
                                aria-label={`Assign ${task.title}`}
                                value={owner?.id ?? ""}
                                onChange={(event) => assignTask(task.id, event.target.value)}
                                className="h-10 w-36 max-w-[40vw] rounded-lg border border-neutral-400 bg-white px-2 text-sm"
                              >
                                <option value="" disabled>{task.ownerId === null ? "Select a member" : "Unknown member"}</option>
                                {members.map((member) => <option key={member.id} value={member.id}>{member.displayName}</option>)}
                              </select>
                            ) : (
                              <>
                                <span aria-hidden="true" className="size-6 shrink-0 rounded-full border-2 border-neutral-900" />
                                <span>{owner?.displayName ?? (task.ownerId === null ? "Unassigned" : "Unknown member")}</span>
                              </>
                            )}
                          </div>
                          {assignmentError && <p role="alert" className="mt-3 text-sm text-red-700">{assignmentError}</p>}
                        </li>
                      );
                    })}
                  </ul>
                )}

                <Button
                  type="button"
                  variant="outline"
                  className="mt-7 h-11 w-fit rounded-lg border-2 border-neutral-900 bg-white px-6 text-neutral-950"
                  onClick={() => setIsAddingTask(true)}
                  disabled={members.length === 0}
                  aria-describedby={members.length === 0 ? "add-member-first" : undefined}
                >
                  Add task
                  <span className="sr-only"> task</span>
                </Button>
                {members.length === 0 && <p id="add-member-first" className="mt-2 text-sm text-neutral-600">Add a member in Settings before adding a task.</p>}

                <div className="mt-auto pt-12">
                  <p id="share-unavailable" className="mb-2 text-center text-xs text-neutral-600">
                    Sharing will be available when meeting pages are saved.
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    className="h-12 w-full rounded-lg border-2 border-neutral-900 bg-white text-neutral-950"
                    disabled
                    aria-describedby="share-unavailable"
                  >
                    Share link
                  </Button>
                </div>
              </>
            ) : null}
          </section>
        )}
      </div>
    </main>
  );
}
