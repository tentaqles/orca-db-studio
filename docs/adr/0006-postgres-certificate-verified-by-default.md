# 0006. PostgreSQL over SSL verifies the server certificate unless the connection opts out

Status: accepted

## Context

Since v0.4.0 the PostgreSQL driver connected with `ssl: { rejectUnauthorized: false }` whenever SSL was on. The traffic was encrypted, but nothing checked which server answered, so anyone on the network path could present their own certificate and read the password and the data. `verify-ca` and `verify-full` behaved like `require`.

- The plugin runs as a trusted worker and holds database passwords. A connection that looks secure and is not is worse than one that fails.
- Managed PostgreSQL (AWS RDS, Azure, Supabase, Neon, Timescale, Render) serves certificates that chain to public CAs, which Node's built-in trust store already holds. No CA file is needed for them.
- A local or QA server often has a self-signed certificate. That is a real need, and it has to stay possible.
- libpq's `sslmode=require` encrypts without verifying. node-postgres reads `require` as verified and has its own `sslmode=no-verify` for the unverified case.
- `pg` reads `PGSSLMODE` from the environment when its `ssl` option is undefined, and Node reads `NODE_TLS_REJECT_UNAUTHORIZED`. Either could weaken a connection without the person choosing it.

## Decision

A PostgreSQL connection carries an `sslMode` of `disable`, `verify` or `no-verify`, or none.

| Connection | SSL | Certificate chain and host name |
| --- | --- | --- |
| `verify` | on | checked against Node's trust store; a failure refuses the connection |
| `no-verify` | on | not checked |
| `disable` | off | n/a |
| none, on a managed host (the driver's `hostNeedsSsl` list) | on | checked, as `verify` |
| none, on any other host | off | n/a |

A URL's `sslmode`, pasted into the form or read from a worktree's `.env`, maps onto it:

| `sslmode` | Mode |
| --- | --- |
| absent | none: the host decides |
| `disable` | `disable` |
| `no-verify` | `no-verify` |
| `allow`, `prefer`, `require`, `verify-ca`, `verify-full` | `verify` |
| anything else, including an empty value | `verify` |

- `no-verify` is the only way to skip the check, and it is chosen per connection: the SSL field of the connection form, or `sslmode=no-verify` in the URL. The form shows a warning while it is selected.
- A failed verification is an error that names the cause and the opt-out. The driver never retries without verification and never falls back to plain text.
- The driver always passes `ssl` to `pg` explicitly (`false`, or an object with `rejectUnauthorized` set), so `PGSSLMODE` and `NODE_TLS_REJECT_UNAUTHORIZED` cannot change how a connection is secured.
- The connection the driver opens to cancel a query uses the same client config as the session.
- A connection saved by v0.4.0 or v0.5.0 holds `ssl: true` or `ssl: false`. It loads as `verify` or `disable`; the next save writes `sslMode` and drops the flag.

## Consequences

- A saved connection or a `.env` URL that reached a self-signed server with `sslmode=require` now fails until the person chooses `no-verify`. That is the point of the change, and the error says what to do.
- `allow` and `prefer` are stricter than in libpq: they require SSL and verify it. `verify-ca` also checks the host name, as `verify-full` does.
- There is no way to supply a CA file, a client certificate or the operating system's trust store. A server whose certificate chains to a private CA, or a network that inspects TLS with its own root, works only with `no-verify`. `sslrootcert`, `sslcert` and `sslkey` in a URL are ignored. Revisit with the rest of `C6`.
- A host without a mode that is not in the managed list still connects without SSL, as before. Only the mode decides now, not the environment.
- MySQL/MariaDB connections are unchanged.
