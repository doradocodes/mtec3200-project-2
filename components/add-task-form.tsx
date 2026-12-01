"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import type { Member } from "@/lib/sample-data";

type AddTaskFormProps = {
  members: Member[];
  onCancel: () => void;
  // Allow the caller to finish the database insert before the form closes.
  onSave: (task: { title: string; ownerId: string; dueDate: string }) => Promise<void>;
};

const fieldClassName =
  "mt-2 h-12 w-full rounded-lg border border-neutral-400 bg-white px-3 text-sm text-neutral-950 outline-none focus-visible:border-neutral-900 focus-visible:ring-2 focus-visible:ring-neutral-400";

export function AddTaskForm({ members, onCancel, onSave }: AddTaskFormProps) {
  const [titleError, setTitleError] = useState("");
  const [ownerError, setOwnerError] = useState("");
  // Track the Supabase save operation so the submit button cannot be tapped twice.
  const [isSaving, setIsSaving] = useState(false);
  // Keep failed database writes visible on the form for correction or retry.
  const [saveError, setSaveError] = useState("");

  // Validate the form and wait for the caller's Supabase insert to finish.
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // Prevent duplicate inserts while a previous submission is pending.
    if (isSaving) return;
    const formData = new FormData(event.currentTarget);
    const title = String(formData.get("title") ?? "").trim();
    const ownerId = String(formData.get("ownerId") ?? "");
    const dueDate = String(formData.get("dueDate") ?? "");

    if (!title) {
      setTitleError("Enter a task name.");
      return;
    }

    if (!members.some((member) => member.id === ownerId)) {
      setOwnerError("Select a member from this meeting.");
      return;
    }

    // Clear an earlier save failure before retrying.
    setSaveError("");
    // Mark the form busy while the task is persisted.
    setIsSaving(true);
    try {
      // Wait until the meeting page confirms that Supabase saved the task.
      await onSave({ title, ownerId, dueDate });
    } catch (error) {
      // Surface the returned database message instead of hiding the failure.
      setSaveError(error instanceof Error ? error.message : "Unable to save the task.");
    } finally {
      // Re-enable submission after either success or failure.
      setIsSaving(false);
    }
  }

  return (
    <section className="w-full pt-10" aria-labelledby="add-task-heading">
      <h1 id="add-task-heading" className="text-2xl font-semibold">Add a task</h1>
      <p className="mt-2 text-sm text-neutral-600">Record what needs doing and who will take care of it.</p>

      <form onSubmit={handleSubmit} className="mt-7 space-y-5">
        <div>
          <label htmlFor="task-title" className="text-sm font-semibold">Task name</label>
          <input
            id="task-title"
            name="title"
            type="text"
            required
            maxLength={120}
            placeholder="e.g. Bring tables"
            className={fieldClassName}
            aria-invalid={Boolean(titleError)}
            aria-describedby={titleError ? "task-title-error" : undefined}
            onChange={() => setTitleError("")}
          />
          {titleError && <p id="task-title-error" role="alert" className="mt-2 text-sm text-red-700">{titleError}</p>}
        </div>

        <div>
          <label htmlFor="task-owner" className="text-sm font-semibold">Assigned to</label>
          <select id="task-owner" name="ownerId" required defaultValue="" className={fieldClassName} aria-invalid={Boolean(ownerError)} aria-describedby={ownerError ? "task-owner-error" : undefined} onChange={() => setOwnerError("")}>
            <option value="" disabled>Select a member</option>
            {members.map((member) => (
              <option key={member.id} value={member.id}>{member.displayName}</option>
            ))}
          </select>
          {ownerError && <p id="task-owner-error" role="alert" className="mt-2 text-sm text-red-700">{ownerError}</p>}
        </div>

        <div>
          <label htmlFor="task-due-date" className="text-sm font-semibold">Due date</label>
          <input id="task-due-date" name="dueDate" type="date" required className={fieldClassName} />
        </div>

        {/* Show Supabase insert failures without changing the form layout. */}
        {saveError && <p role="alert" className="text-sm text-red-700">{saveError}</p>}
        {/* Explain the new persisted behavior in the existing form helper text. */}
        <p className="text-xs leading-5 text-neutral-600">New tasks are saved to this meeting.</p>
        <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" className="h-11 rounded-lg border-2 border-neutral-900 bg-white px-5 text-neutral-950" onClick={onCancel} disabled={isSaving}>Cancel</Button>
          <Button type="submit" className="h-11 rounded-lg bg-neutral-900 px-5 text-white hover:bg-neutral-700" disabled={isSaving}>{isSaving ? "Saving..." : "Add task"}</Button>
        </div>
      </form>
    </section>
  );
}
