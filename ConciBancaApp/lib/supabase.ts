import { createClient } from "@supabase/supabase-js";
import type { VercelResponse } from "@vercel/node";

export function getSupabaseClient(res: VercelResponse) {
  const url = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey) {
    res.status(503).json({ error: "Supabase server credentials are not configured." });
    return null;
  }

  return createClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export function methodNotAllowed(res: VercelResponse) {
  res.setHeader("Allow", "GET");
  return res.status(405).json({ error: "Method not allowed." });
}

export function databaseError(res: VercelResponse, error: Error) {
  console.error("Supabase query failed:", error.message);
  return res.status(500).json({ error: "Unable to load data from Supabase." });
}
