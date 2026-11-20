import net from 'node:net';

/**
 * Strict IP canonicalization.
 * - Standard IPv4 returned as canonical dotted quad (rejects leading zeros / octal notation).
 * - Standard IPv6 returned in lowercase RFC 5952 compressed representation via WHATWG URL parser.
 * - IPv4-mapped IPv6 (e.g., ::ffff:192.168.1.1) normalized to standard IPv4.
 * - Returns null for invalid or unparseable input.
 */
export function canonicalizeIP(ipStr) {
  if (typeof ipStr !== 'string') return null;
  const trimmed = ipStr.trim();
  const type = net.isIP(trimmed);
  if (type === 0) return null;

  if (type === 4) {
    const parts = trimmed.split('.');
    if (parts.length !== 4) return null;
    const nums = parts.map((p) => {
      if (!/^\d+$/.test(p)) return -1;
      // Disallow leading zeros on multi-digit octets (anti-octal ambiguity)
      if (p.length > 1 && p.startsWith('0')) return -1;
      const n = parseInt(p, 10);
      return n >= 0 && n <= 255 ? n : -1;
    });
    if (nums.some((n) => n === -1)) return null;
    return nums.join('.');
  }

  if (type === 6) {
    const lower = trimmed.toLowerCase();

    // Check for IPv4-mapped IPv6 dotted notation (e.g., ::ffff:192.168.1.1 or 0:0:0:0:0:ffff:192.168.1.1)
    const mappedMatch = lower.match(
      /^(?:::ffff:|(?:0+:){5}ffff:)(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})$/
    );
    if (mappedMatch) {
      return canonicalizeIP(mappedMatch[1]);
    }

    // Use WHATWG URL host parser for RFC 5952 canonical formatting
    try {
      const u = new URL('http://[' + lower + ']');
      let host = u.hostname;
      if (host.startsWith('[') && host.endsWith(']')) {
        host = host.slice(1, -1);
      }

      // Check if URL parser normalized to ::ffff:xxxx:xxxx hex representation of IPv4-mapped
      const hexMapped = host.match(/^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
      if (hexMapped) {
        const high = parseInt(hexMapped[1], 16);
        const low = parseInt(hexMapped[2], 16);
        const o1 = (high >> 8) & 0xff;
        const o2 = high & 0xff;
        const o3 = (low >> 8) & 0xff;
        const o4 = low & 0xff;
        return [o1, o2, o3, o4].join('.');
      }

      return host;
    } catch {
      return null;
    }
  }

  return null;
}

/**
 * Resolve client IP address from Next.js request.
 * - If TRUST_PROXY is 'true', inspects X-Forwarded-For.
 * - Rejects comma-separated lists (requires single proxy-asserted IP).
 * - Never trusts forwarding headers if TRUST_PROXY !== 'true'.
 * - Returns canonicalized IP string or null.
 */
export function resolveClientIp(request) {
  if (!request) return null;

  const trustProxy = process.env.TRUST_PROXY === 'true';

  if (trustProxy) {
    const xff = request.headers?.get ? request.headers.get('x-forwarded-for') : null;
    if (xff) {
      const trimmed = xff.trim();
      // Strict rule: reject comma-separated multiple IPs to avoid proxy-spoofing ambiguities
      if (trimmed.includes(',')) {
        return null;
      }
      return canonicalizeIP(trimmed);
    }
  }

  // Fallback to request.ip if provided by Next.js runtime environment (e.g. Node socket)
  if (typeof request.ip === 'string') {
    return canonicalizeIP(request.ip);
  }

  return null;
}

// Sentinel value for database storage when IP cannot be determined
export const IP_SENTINEL_UNKNOWN = 'unknown';
