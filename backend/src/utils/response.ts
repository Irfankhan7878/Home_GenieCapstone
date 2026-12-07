import { Context } from "hono";
import { ContentfulStatusCode } from "hono/utils/http-status";

export interface ApiResponse<T = unknown> {
  success: boolean;
  message?: string;
  data?: T;
  error?: string | unknown;
}

export function successResponse<T>(
  c: Context,
  data: T,
  message?: string,
  status: ContentfulStatusCode = 200
) {
  return c.json<ApiResponse<T>>(
    {
      success: true,
      message,
      data,
    },
    status
  );
}

export function errorResponse(
  c: Context,
  error: string | unknown,
  status: ContentfulStatusCode = 400,
  message?: string
) {
  return c.json<ApiResponse>(
    {
      success: false,
      message: message || (typeof error === "string" ? error : "An error occurred"),
      error,
    },
    status
  );
}
