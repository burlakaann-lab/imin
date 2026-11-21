import { buildExport } from "@/lib/account/export";
import { getCurrentUser } from "@/lib/auth/session";

/** Експорт даних: лише для власника, віддається файлом. */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const body = JSON.stringify(await buildExport(user), null, 2);
  return new Response(body, {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": 'attachment; filename="imin-my-data.json"',
      "cache-control": "no-store",
    },
  });
}
