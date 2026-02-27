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
  const message = String(error?.message || "");
  const name = String(error?.name || "");

  if (error instanceof HttpError) {
    return jsonError(error.message, error.status, error.details);
  }

  if (
    name.includes("Mongo") ||
    message.includes("querySrv") ||
    message.includes("ECONNREFUSED") ||
    message.includes("ENOTFOUND")
  ) {
    return jsonError(
      "Database connection failed. Please verify MongoDB URI and Atlas network access.",
      503,
    );
  }

  if (message.startsWith("Invalid database environment variables:")) {
    return jsonError("Server configuration error: database environment variables are invalid.", 500);
  }

  if (message.startsWith("Invalid auth environment variables:")) {
    return jsonError("Server configuration error: auth environment variables are invalid.", 500);
  }

  console.error("Unhandled API error:", error);
  return jsonError("Internal server error", 500);
}
