const DEFAULT_ALLOWED_WEB_ORIGIN = "http://localhost:3000";

export function readAllowedWebOrigins(
  environment: Record<string, string | undefined> = process.env,
): readonly string[] {
  const configuredOrigins =
    environment.TASKFENCE_ALLOWED_ORIGINS ??
    environment.TASKFENCE_ALLOWED_ORIGIN ??
    DEFAULT_ALLOWED_WEB_ORIGIN;
  const candidateOrigins = configuredOrigins.split(",").map((origin) => origin.trim());

  if (candidateOrigins.some((origin) => origin.length === 0)) {
    throw new Error(
      "TASKFENCE_ALLOWED_ORIGINS must contain only comma-separated exact origins.",
    );
  }

  const validatedOrigins = candidateOrigins.map((candidateOrigin) => {
    let parsedOrigin: URL;
    try {
      parsedOrigin = new URL(candidateOrigin);
    } catch {
      throw new Error(
        "TASKFENCE_ALLOWED_ORIGINS must contain only valid absolute origins.",
      );
    }

    if (
      parsedOrigin.origin !== candidateOrigin ||
      parsedOrigin.pathname !== "/" ||
      parsedOrigin.search.length > 0 ||
      parsedOrigin.hash.length > 0
    ) {
      throw new Error(
        "TASKFENCE_ALLOWED_ORIGINS must contain exact origins without paths, queries, or fragments.",
      );
    }

    return parsedOrigin.origin;
  });

  return [...new Set(validatedOrigins)];
}

export function requestOriginIsAllowed(
  request: Request,
  allowedWebOrigins: readonly string[],
  requireExactBrowserOrigin = false,
): boolean {
  const requestOrigin = request.headers.get("origin");
  if (requestOrigin === null) {
    return !requireExactBrowserOrigin;
  }
  return allowedWebOrigins.includes(requestOrigin);
}

export function createCorsHeaders(
  request: Request,
  allowedWebOrigins: readonly string[],
): Headers {
  const corsHeaders = new Headers({ Vary: "Origin" });
  const requestOrigin = request.headers.get("origin");
  if (requestOrigin !== null && allowedWebOrigins.includes(requestOrigin)) {
    corsHeaders.set("Access-Control-Allow-Origin", requestOrigin);
    corsHeaders.set("Access-Control-Allow-Methods", "POST, OPTIONS");
    corsHeaders.set("Access-Control-Allow-Headers", "Content-Type");
  }
  return corsHeaders;
}
