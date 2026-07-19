const DEFAULT_ALLOWED_WEB_ORIGIN = "http://localhost:3000";

export function readAllowedWebOrigin(): string {
  const configuredOrigin =
    process.env.TASKFENCE_ALLOWED_ORIGIN ?? DEFAULT_ALLOWED_WEB_ORIGIN;
  const parsedOrigin = new URL(configuredOrigin);

  if (parsedOrigin.origin !== configuredOrigin || parsedOrigin.pathname !== "/") {
    throw new Error(
      "TASKFENCE_ALLOWED_ORIGIN must be one exact origin without a path.",
    );
  }

  return parsedOrigin.origin;
}

export function requestOriginIsAllowed(
  request: Request,
  allowedWebOrigin: string,
  requireExactBrowserOrigin = false,
): boolean {
  const requestOrigin = request.headers.get("origin");
  if (requestOrigin === null) {
    return !requireExactBrowserOrigin;
  }
  return requestOrigin === allowedWebOrigin;
}

export function createCorsHeaders(
  request: Request,
  allowedWebOrigin: string,
): Headers {
  const corsHeaders = new Headers({ Vary: "Origin" });
  if (request.headers.get("origin") === allowedWebOrigin) {
    corsHeaders.set("Access-Control-Allow-Origin", allowedWebOrigin);
    corsHeaders.set("Access-Control-Allow-Methods", "POST, OPTIONS");
    corsHeaders.set("Access-Control-Allow-Headers", "Content-Type");
  }
  return corsHeaders;
}
