// Load Suspense support for runtime dynamic-route parameters.
import { Suspense } from "react";
// Import the client meeting board component.
import MeetingPage from "./meeting-page";

// Allow this dynamic route to render from runtime URL data.
export const instant = false;

// Render the dynamic meeting route and pass its runtime ID to the client board.
export default async function Page({
  params,
}: PageProps<"/meetings/[meetingId]">) {
  // Resolve the meeting ID from the dynamic route segment.
  const { meetingId } = await params;
  // Stream the client board behind a Suspense fallback.
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-white px-6 pt-8 text-neutral-950">
          <p className="text-sm text-neutral-600">Loading meeting...</p>
        </main>
      }
    >
      <MeetingPage meetingId={meetingId} />
    </Suspense>
  );
}
