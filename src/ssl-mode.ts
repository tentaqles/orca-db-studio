// How a connection's SSL mode is read from a URL's sslmode and from what older versions saved. C6
import type { SslMode } from './drivers'

export const SSL_MODES: readonly SslMode[] = ['disable', 'verify', 'no-verify']

/**
 * The mode a URL's `sslmode` asks for; undefined when the URL has none, so the host decides.
 * Every value that asks for or allows SSL is verified, chain and host name: there is no mode that
 * falls back to plain text or to an unchecked certificate. Only `no-verify`, node-postgres' own
 * word for it, turns the check off.
 */
export function sslModeOfUrl(sslmode: string | null): SslMode | undefined {
  if (sslmode === null) return undefined
  if (sslmode === 'disable') return 'disable'
  if (sslmode === 'no-verify') return 'no-verify'
  // allow, prefer, require, verify-ca, verify-full, and anything unknown.
  return 'verify'
}

/**
 * The mode for the `ssl` flag v0.4.0 and v0.5.0 saved. They did not verify the certificate; a
 * connection saved then comes up verifying, and the person turns the check off if they need to.
 */
export function sslModeOfLegacyFlag(ssl: unknown): SslMode | undefined {
  if (ssl === true) return 'verify'
  if (ssl === false) return 'disable'
  return undefined
}
