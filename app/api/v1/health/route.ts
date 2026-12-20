import { NextResponse } from "next/server";
import { getDb } from "@/lib/server/db";

export async function GET() {
  const db = getDb();
  return NextResponse.json({
    ok: true,
    service: "wishbox",
    version: "1.0.0",
    mockPayment: process.env.NODE_ENV !== "production" || process.env.ALLOW_MOCK_PAYMENT === "true",
    counts: {
      users: db.users.length,
      boxes: db.wishBoxes.length,
    },
  });
}
