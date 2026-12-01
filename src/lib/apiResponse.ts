export class PreviewCookieVerificationError extends Error {
  readonly isPreviewCookieCheck = true;

  constructor(
    message = 'The AI Studio Preview authentication proxy intercepted the API request for cookie verification before it reached the AeroLearn backend. Open the current Preview URL in a new browser tab so Google AI Studio can complete first-party cookie verification, then try again.'
  ) {
    super(message);
    this.name = 'PreviewCookieVerificationError';
  }
}

export function isPreviewCookieVerificationError(
  err: unknown
): err is PreviewCookieVerificationError {
  return err instanceof PreviewCookieVerificationError;
}

function isCookieCheckRedirectUrl(url: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url, 'http://localhost');
    return (
      parsed.pathname === '/__cookie_check.html' ||
      parsed.pathname.endsWith('/__cookie_check.html')
    );
  } catch {
    return url.includes('/__cookie_check.html');
  }
}

export async function parseApiJsonResponse<T>(
  res: Response,
  fallbackErrorMessage: string
): Promise<T> {
  const redirectedToCookieCheck =
    Boolean(res.redirected) &&
    typeof res.url === 'string' &&
    isCookieCheckRedirectUrl(res.url);

  const rawText = await res.text();
  const trimmed = rawText.trim();
  const looksLikeHtml =
    trimmed.toLowerCase().startsWith('<!doctype') ||
    trimmed.toLowerCase().startsWith('<html');
  const hasCookieCheckTitle = /<title>\s*Cookie check\s*<\/title>/i.test(trimmed);

  if (redirectedToCookieCheck || (looksLikeHtml && hasCookieCheckTitle)) {
    throw new PreviewCookieVerificationError();
  }

  let parsed: unknown = null;
  let isValidJson = false;

  if (trimmed && !looksLikeHtml) {
    try {
      parsed = JSON.parse(trimmed);
      isValidJson = true;
    } catch {
      isValidJson = false;
    }
  }

  if (isValidJson) {
    if (!res.ok) {
      const apiError =
        typeof parsed === 'object' &&
        parsed !== null &&
        'error' in parsed &&
        typeof (parsed as { error?: unknown }).error === 'string'
          ? (parsed as { error: string }).error
          : `${fallbackErrorMessage} (HTTP ${res.status})`;
      throw new Error(apiError);
    }
    return parsed as T;
  }

  if (res.status === 401) {
    throw new Error('Authentication session expired. Please sign in again with Google.');
  }
  if (res.status === 403) {
    throw new Error('Access denied by security policy. Please reload the page and try again.');
  }
  if (res.status === 404) {
    throw new Error('API endpoint not found on the server. Please reload the application.');
  }
  if (res.status === 429) {
    throw new Error('Too many AI requests. Please wait a moment before trying again.');
  }
  if (res.status === 502 || res.status === 503 || res.status === 504) {
    throw new Error(
      `Service temporarily unavailable or starting up (HTTP ${res.status}). Please wait a few seconds and try again.`
    );
  }

  if (looksLikeHtml) {
    throw new Error(
      `Received an unexpected HTML page instead of JSON from the API (HTTP ${res.status}). Please refresh the page and try again.`
    );
  }

  throw new Error(`${fallbackErrorMessage} (HTTP ${res.status}).`);
}
