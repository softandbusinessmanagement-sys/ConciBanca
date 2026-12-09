import type { VercelRequest, VercelResponse } from "@vercel/node";
import { databaseError, getSupabaseClient, methodNotAllowed } from "../lib/supabase.ts";

type Reconciliation = {
  name: string;
  company: string;
  period_start: string;
  period_end: string;
  bank_balance: number;
  statement_balance: number;
  status: string;
};

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "GET") return methodNotAllowed(res);

  const supabase = getSupabaseClient(req, res);
  if (!supabase) return;

  const { data, error } = await supabase
    .from("reconciliations")
    .select("name, company, period_start, period_end, bank_balance, statement_balance, status")
    .order("period_start", { ascending: false })
    .returns<Reconciliation[]>();

  if (error) return databaseError(res, error);

  return res.status(200).json(
    data.map(
      ({
        name,
        company,
        period_start,
        period_end,
        bank_balance,
        statement_balance,
        status,
      }) => ({
        name,
        company,
        periodStart: period_start,
        periodEnd: period_end,
        bankBalance: bank_balance,
        statementBalance: statement_balance,
        status,
      }),
    ),
  );
}
