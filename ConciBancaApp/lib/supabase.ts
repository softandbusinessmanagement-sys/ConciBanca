import { createClient } from "@supabase/supabase-js";
import type { VercelRequest, VercelResponse } from "@vercel/node";

export function getSupabaseClient(req: VercelRequest, res: VercelResponse) {
  const url = process.env.SUPABASE_URL;
  const publishableKey = process.env.SUPABASE_PUBLISHABLE_KEY;

  if (!url || !publishableKey) {
    res.status(503).json({ error: "Supabase URL and publishable key are not configured." });
    return null;
  }

  const authorization = req.headers.authorization;
  if (typeof authorization !== "string" || !/^Bearer\s+\S+$/i.test(authorization)) {
    res.status(401).json({ error: "Sign in to access this data." });
    return null;
  }

  return createClient(url, publishableKey, {
    auth: { autoRefreshToken: false, persistSession: false },
    global: { headers: { Authorization: authorization } },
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
