import { NextResponse } from "next/server";

export async function POST() {
  const response = NextResponse.json({ success: true });
  response.cookies.delete("rihana_user_id");
  response.cookies.delete("rihana_username");
  return response;
}
