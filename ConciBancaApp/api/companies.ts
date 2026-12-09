import type { VercelRequest, VercelResponse } from "@vercel/node";
import { databaseError, getSupabaseClient, methodNotAllowed } from "../lib/supabase.ts";

type Company = {
  name: string;
  short_name: string;
  account: string;
  bank: string;
  currency: string;
};

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "GET") return methodNotAllowed(res);

  const supabase = getSupabaseClient(req, res);
  if (!supabase) return;

  const { data, error } = await supabase
    .from("companies")
    .select("name, short_name, account, bank, currency")
    .order("name")
    .returns<Company[]>();

  if (error) return databaseError(res, error);

  return res.status(200).json(
    data.map(({ name, short_name, account, bank, currency }) => ({
      name,
      shortName: short_name,
      account,
      bank,
      currency,
    })),
  );
}
