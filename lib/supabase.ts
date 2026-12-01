// Import the createClient helper used to construct the application Supabase client.
import { createClient } from "@supabase/supabase-js";

// Read the public Supabase project URL from the Next.js environment variables.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

// Read the public publishable key from the Next.js environment variables.
const supabasePublishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

// Stop with a clear setup error if the public Supabase project URL is missing.
if (!supabaseUrl) {
  // Explain exactly which environment variable must be configured.
  throw new Error("NEXT_PUBLIC_SUPABASE_URL is missing from .env.local.");
}

// Stop with a clear setup error if the public Supabase publishable key is missing.
if (!supabasePublishableKey) {
  // Explain exactly which environment variable must be configured.
  throw new Error("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY is missing from .env.local.");
}

// Create one reusable Supabase client for browser and server code in this app.
export const supabase = createClient(supabaseUrl, supabasePublishableKey);
