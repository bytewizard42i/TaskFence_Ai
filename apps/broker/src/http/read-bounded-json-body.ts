export class TaskFenceRequestBodyError extends Error {
  readonly httpStatus: 400 | 413 | 415;

  constructor(message: string, httpStatus: 400 | 413 | 415) {
    super(message);
    this.name = "TaskFenceRequestBodyError";
    this.httpStatus = httpStatus;
  }
}

/**
 * Reads JSON through a byte ceiling instead of calling Request.json(), which
 * would buffer an arbitrarily large body before the schema can reject it.
 */
export async function readBoundedJsonRequestBody(
  request: Request,
  maximumRequestBodyBytes: number,
): Promise<unknown> {
  const contentType = request.headers.get("Content-Type")?.split(";", 1)[0]?.trim();
  if (contentType !== "application/json") {
    throw new TaskFenceRequestBodyError(
      "The request Content-Type must be application/json.",
      415,
    );
  }

  const contentLengthHeader = request.headers.get("Content-Length")?.trim();
  if (contentLengthHeader !== undefined) {
    const declaredContentLength = Number(contentLengthHeader);
    if (!Number.isSafeInteger(declaredContentLength) || declaredContentLength < 0) {
      throw new TaskFenceRequestBodyError(
        "The request Content-Length header is invalid.",
        400,
      );
    }
    if (declaredContentLength > maximumRequestBodyBytes) {
      throw new TaskFenceRequestBodyError(
        "The request body exceeds the TaskFence public demonstration limit.",
        413,
      );
    }
  }

  if (request.body === null) {
    throw new TaskFenceRequestBodyError(
      "The request body must contain valid JSON.",
      400,
    );
  }

  const requestBodyReader = request.body.getReader();
  const receivedChunks: Uint8Array[] = [];
  let receivedByteCount = 0;

  while (true) {
    const nextChunk = await requestBodyReader.read();
    if (nextChunk.done) {
      break;
    }
    receivedByteCount += nextChunk.value.byteLength;
    if (receivedByteCount > maximumRequestBodyBytes) {
      await requestBodyReader.cancel(
        "TaskFence stopped reading a request body that exceeded its limit.",
      );
      throw new TaskFenceRequestBodyError(
        "The request body exceeds the TaskFence public demonstration limit.",
        413,
      );
    }
    receivedChunks.push(nextChunk.value);
  }

  const completeRequestBody = new Uint8Array(receivedByteCount);
  let nextWriteOffset = 0;
  for (const receivedChunk of receivedChunks) {
    completeRequestBody.set(receivedChunk, nextWriteOffset);
    nextWriteOffset += receivedChunk.byteLength;
  }

  try {
    const requestBodyText = new TextDecoder("utf-8", { fatal: true }).decode(
      completeRequestBody,
    );
    return JSON.parse(requestBodyText) as unknown;
  } catch {
    throw new TaskFenceRequestBodyError(
      "The request body must contain valid UTF-8 JSON.",
      400,
    );
  }
}
