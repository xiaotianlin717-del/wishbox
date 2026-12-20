import { jsonError, requireUser } from "@/lib/server/api";
import { exportUserData } from "@/lib/server/auth";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const user = await requireUser();
    const data = exportUserData(user.id);
    return new NextResponse(JSON.stringify({ exportedAt: data.exportedAt, data }, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": 'attachment; filename="wishbox-data-export.json"',
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return jsonError(error);
  }
}
