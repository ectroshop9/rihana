import { NextRequest, NextResponse } from "next/server";

const SCRIPT_URL = process.env.GOOGLE_SHEETS_WEBHOOK_URL;
const ADMIN_TOKEN = process.env.GOOGLE_SHEETS_ADMIN_TOKEN;

async function callAppsScript(payload: Record<string, unknown>) {
  if (!SCRIPT_URL || !ADMIN_TOKEN) {
    throw new Error("Missing GOOGLE_SHEETS_WEBHOOK_URL or GOOGLE_SHEETS_ADMIN_TOKEN in environment variables");
  }

  const res = await fetch(SCRIPT_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...payload, token: ADMIN_TOKEN }),
    redirect: "follow",
  });

  const text = await res.text();

  let data: Record<string, unknown>;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(`Invalid JSON response from Apps Script: ${text.slice(0, 120)}`);
  }

  if (!res.ok) {
    return {
      status: "error",
      message: typeof data.message === "string" ? data.message : `Apps Script HTTP ${res.status}`,
    };
  }

  return data;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const action = body?.action;

    if (action === "get_columns") {
      const data = await callAppsScript({ action });
      return NextResponse.json(data);
    }

    if (action === "update_columns") {
      const rawCols = Array.isArray(body.columns) ? body.columns : [];
      const columnLabels = rawCols
        .map((c: unknown) =>
          typeof c === "string"
            ? c.trim()
            : c && typeof c === "object" && "label" in c
            ? String((c as { label?: unknown }).label ?? "").trim()
            : ""
        )
        .filter(Boolean);

      if (columnLabels.length === 0) {
        return NextResponse.json(
          { status: "error", message: "No valid columns provided" },
          { status: 400 }
        );
      }

      const data = await callAppsScript({ action, columns: columnLabels });
      return NextResponse.json(data);
    }

    if (action === "test_row") {
      const data = await callAppsScript({
        action,
        sampleRow: body?.sampleRow && typeof body.sampleRow === "object" ? body.sampleRow : {},
      });
      return NextResponse.json(data);
    }

    return NextResponse.json(
      { status: "error", message: "Invalid action" },
      { status: 400 }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unexpected server error";
    return NextResponse.json(
      { status: "error", message },
      { status: 500 }
    );
  }
}