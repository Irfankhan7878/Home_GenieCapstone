import { Context } from "hono";
import { errorResponse } from "../utils/response";

export function errorHandler(err: Error, c: Context) {
  console.error(`[Unhandled Error] ${c.req.method} ${c.req.url}:`, err);
  return errorResponse(
    c,
    err.message || "Internal Server Error",
    500,
    "An unexpected error occurred processing your request"
  );
}
