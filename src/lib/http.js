import { NextResponse } from "next/server";

export class HttpError extends Error {
  constructor(status, message, details = null) {
    super(message);
    this.name = "HttpError";
    this.status = status;
    this.details = details;
  }
}

export function jsonOk(data, status = 200) {
  return NextResponse.json(
    {
      ok: true,
      data,
      error: null,
    },
    { status },
  );
}

export function jsonError(message, status = 400, details = null) {
  return NextResponse.json(
    {
      ok: false,
      data: null,
      error: {
        message,
        details,
      },
    },
    { status },
  );
}

export function handleApiError(error) {
  if (error instanceof HttpError) {
    return jsonError(error.message, error.status, error.details);
  }

  console.error("Unhandled API error:", error);
  return jsonError("Internal server error", 500);
}
