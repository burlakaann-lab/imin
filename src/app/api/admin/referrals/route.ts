import { NextResponse } from "next/server";
import { isAdminUser } from "@/lib/admin/guard";
import { listReferrals, referralsCsv } from "@/lib/admin/referrals";
import { getCurrentUser } from "@/lib/auth/session";

/** Завантаження відповідей «звідки дізнались» у CSV. Лише для адміністраторів. */
export async function GET() {
  const user = await getCurrentUser();
  if (!user || !(await isAdminUser(user))) return new NextResponse(null, { status: 404 });
  return new NextResponse(referralsCsv(await listReferrals()), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": 'attachment; filename="imin-referrals.csv"',
      "cache-control": "no-store",
    },
  });
}
