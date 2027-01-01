import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabasePublishableKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

export const supabaseMissingConfig = [
  ["VITE_SUPABASE_URL", supabaseUrl],
  ["VITE_SUPABASE_PUBLISHABLE_KEY", supabasePublishableKey],
]
  .filter(([, value]) => !value)
  .map(([name]) => name);

export const supabase =
  supabaseMissingConfig.length === 0
    ? createClient(supabaseUrl, supabasePublishableKey)
    : null;
