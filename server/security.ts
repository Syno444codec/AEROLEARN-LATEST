import type { NextFunction, Request, Response } from 'express';

function normalizeOrigin(raw: string): string | null {
  try {
    const url = new URL(raw.trim());
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    return `${url.protocol}//${url.host}`.toLowerCase();
  } catch {
    return null;
  }
}

export function getAllowedOrigins(): Set<string> {
  const allowed = new Set<string>();

  const candidates: string[] = [];
  if (process.env.APP_URL) candidates.push(process.env.APP_URL);
  if (process.env.ALLOWED_ORIGINS) {
    candidates.push(
      ...process.env.ALLOWED_ORIGINS.split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    );
  }

  for (const candidate of candidates) {
    const normalized = normalizeOrigin(candidate);
    if (normalized) allowed.add(normalized);
  }

  if (process.env.NODE_ENV !== 'production') {
    allowed.add('http://localhost:3000');
    allowed.add('http://127.0.0.1:3000');
  }

  return allowed;
}

function getRequestHostOrigin(req: Request): string | null {
  const forwardedHost = req.headers['x-forwarded-host'];
  const hostHeader =
    (Array.isArray(forwardedHost) ? forwardedHost[0] : forwardedHost) || req.headers.host;
  if (!hostHeader || typeof hostHeader !== 'string') return null;

  const forwardedProto = req.headers['x-forwarded-proto'];
  const protoRaw = Array.isArray(forwardedProto) ? forwardedProto[0] : forwardedProto;
  const proto = protoRaw === 'http' || protoRaw === 'https' ? protoRaw : req.protocol || 'https';
  return normalizeOrigin(`${proto}://${hostHeader.split(',')[0].trim()}`);
}

export function securityHeadersMiddleware(req: Request, res: Response, next: NextFunction): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-DNS-Prefetch-Control', 'off');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  // Preserve Google OAuth popup postMessage interoperability
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');

  const isHttps =
    req.secure ||
    req.headers['x-forwarded-proto'] === 'https' ||
    process.env.NODE_ENV === 'production';
  if (isHttps) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }

  next();
}

export function createApiCorsMiddleware(explicitOrigins?: Set<string>) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const originHeader = req.headers.origin;
    if (!originHeader || typeof originHeader !== 'string') {
      if (req.method === 'OPTIONS') {
        res.status(204).end();
        return;
      }
      next();
      return;
    }

    const normalizedOrigin = normalizeOrigin(originHeader);
    const allowed = explicitOrigins ?? getAllowedOrigins();
    const requestHostOrigin = getRequestHostOrigin(req);

    const isAllowed =
      Boolean(normalizedOrigin) &&
      (allowed.has(normalizedOrigin!) ||
        (requestHostOrigin !== null && normalizedOrigin === requestHostOrigin));

    if (!isAllowed) {
      res.status(403).json({ error: 'CORS origin not permitted.' });
      return;
    }

    res.setHeader('Access-Control-Allow-Origin', normalizedOrigin!);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Max-Age', '600');

    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }

    next();
  };
}
