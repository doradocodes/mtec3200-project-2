"use client";

// Load React state and lifecycle support for the Supabase meeting query.
import { useEffect, useState } from "react";
// Use Next.js client navigation for links to individual meeting pages.
import Link from "next/link";
// Import the shared Supabase client for database access.
import { supabase } from "@/lib/supabase";
// Reuse the meeting shape used by the rest of the application.
import type { Meeting } from "@/lib/sample-data";

export default function Home() {
  // Start with no meetings until the Supabase query completes.
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  // Track whether the meeting list is currently loading.
  const [isLoading, setIsLoading] = useState(true);
  // Preserve a readable error if the meeting query fails.
  const [loadError, setLoadError] = useState("");

  // Load every meeting whenever the home screen is mounted.
  useEffect(() => {
    // Prevent state updates after the home screen leaves the page.
    let isActive = true;

    // Query all saved meetings and map Supabase fields to app fields.
    async function loadMeetings() {
      // Clear a previous error before starting the query.
      setLoadError("");
      // Select the meeting fields needed for the home-screen directory.
      const { data, error } = await supabase
        .from("meetings")
        .select("id, title, event_date, creator, shareable_link, organizer_contact")
        .order("title");

      // Report a load failure without replacing the list.
      if (error) {
        if (isActive) {
          setLoadError("Unable to load meetings. Please try again.");
          setIsLoading(false);
        }
        return;
      }

      // Convert snake_case meeting records into camelCase application records.
      const loadedMeetings: Meeting[] = (data ?? []).map((row) => ({
        id: row.id,
        title: row.title,
        eventDate: row.event_date ?? undefined,
        creator: row.creator,
        shareableLink: row.shareable_link,
        organizerContact: row.organizer_contact,
      }));

      // Update the home screen only if the component remains mounted.
      if (isActive) {
        setMeetings(loadedMeetings);
        setIsLoading(false);
      }
    }

    // Begin loading every saved meeting.
    void loadMeetings();

    // Disconnect the active flag when the home screen unmounts.
    return () => {
      isActive = false;
    };
  }, []);

  return (
    <main className="min-h-screen bg-white text-neutral-950">
      <div className="mx-auto flex min-h-screen w-full max-w-md flex-col px-6 pb-6 pt-8">
        <header className="flex items-center justify-between text-xl font-bold tracking-tight">
          <span aria-label="Studio Commitments">src</span>
        </header>
        <section className="flex flex-1 flex-col pt-10" aria-labelledby="meetings-heading">
          <h1 id="meetings-heading" className="text-2xl font-semibold">Meetings</h1>
          {/* Show a loading message while the meetings table is queried. */}
          {isLoading ? (
            <p className="mt-6 text-sm text-neutral-600">Loading meetings...</p>
          ) : loadError ? (
            <p role="alert" className="mt-6 text-sm text-red-700">{loadError}</p>
          ) : meetings.length === 0 ? (
            <p className="mt-6 text-sm text-neutral-600">No meetings yet.</p>
          ) : (
            <ul className="mt-6 space-y-3">
              {meetings.map((meeting) => (
                <li key={meeting.id}>
                  <Link
                    href={`/meetings/${meeting.id}`}
                    className="block rounded-lg border-2 border-neutral-900 px-4 py-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900"
                  >
                    <span className="block font-semibold">{meeting.title}</span>
                    {meeting.eventDate && (
                      <span className="mt-1 block text-sm text-neutral-600">{meeting.eventDate}</span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
