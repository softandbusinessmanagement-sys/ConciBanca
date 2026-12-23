import type { VercelRequest, VercelResponse } from "@vercel/node";
import { databaseError, getSupabaseClient, methodNotAllowed } from "../lib/supabase.ts";

type DashboardMetrics = {
  bank_movements: number;
  accounting_movements: number;
  matched: number;
  difference: number;
  percentage: number;
};

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "GET") return methodNotAllowed(res);

  const supabase = getSupabaseClient(req, res);
  if (!supabase) return;

  const { data, error } = await supabase
    .from("dashboard_metrics")
    .select("bank_movements, accounting_movements, matched, difference, percentage")
    .eq("id", 1)
    .maybeSingle<DashboardMetrics>();

  if (error) return databaseError(res, error);
  if (!data) return res.status(404).json({ error: "Dashboard metrics have not been seeded." });

  return res.status(200).json({
    bankMovements: data.bank_movements,
    accountingMovements: data.accounting_movements,
    matched: data.matched,
    difference: data.difference,
    percentage: data.percentage,
  });
}
