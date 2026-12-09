import type { VercelRequest, VercelResponse } from "@vercel/node";
import { methodNotAllowed } from "../lib/supabase.ts";

export default function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "GET") return methodNotAllowed(res);

  return res.status(200).json({ status: "ok", service: "ConciBanca API" });
}
