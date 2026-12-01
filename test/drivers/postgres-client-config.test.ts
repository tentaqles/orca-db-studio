// How a connection's SSL mode and host become the options the pg client connects with. C6
import { describe, expect, test } from 'vitest'
import type { PostgresConfig } from '../../src/drivers'
import { clientConfig } from '../../src/drivers/postgres/driver'

const base: PostgresConfig = {
  engine: 'postgres',
  host: 'db.internal',
  port: 5432,
  database: 'shop',
  user: 'app',
}

const VERIFIED = { rejectUnauthorized: true }

describe('clientConfig ssl', () => {
  test('verify checks the certificate chain and the host name', () => {
    expect(clientConfig({ ...base, sslMode: 'verify' }, 'pw').ssl).toEqual(VERIFIED)
  })

  test('no-verify is the only mode that turns the check off', () => {
    expect(clientConfig({ ...base, sslMode: 'no-verify' }, 'pw').ssl).toEqual({
      rejectUnauthorized: false,
    })
  })

  test('disable connects without SSL, even to a managed host', () => {
    const host = 'warehouse.postgres.database.azure.com'
    expect(clientConfig({ ...base, sslMode: 'disable' }, 'pw').ssl).toBe(false)
    expect(clientConfig({ ...base, host, sslMode: 'disable' }, 'pw').ssl).toBe(false)
  })

  test.each([
    'warehouse.postgres.database.azure.com',
    'WAREHOUSE.POSTGRES.DATABASE.AZURE.COM',
    'shop.abc123.eu-west-1.rds.amazonaws.com',
    'db.abcdefgh.supabase.co',
    'ep-cool-name-123456.eu-central-1.aws.neon.tech',
    'abc.def.tsdb.cloud.timescale.com',
    'dpg-abc123.frankfurt-postgres.render.com',
  ])('a managed host without a mode (%s) is verified', (host) => {
    expect(clientConfig({ ...base, host }, 'pw').ssl).toEqual(VERIFIED)
  })

  test.each(['db.internal', 'localhost', '127.0.0.1', 'postgres.database.azure.com.evil.example'])(
    'any other host without a mode (%s) connects without SSL, whatever PGSSLMODE says',
    (host) => {
      // pg reads PGSSLMODE only when ssl is undefined; `false` keeps the environment out of it.
      expect(clientConfig({ ...base, host }, 'pw').ssl).toBe(false)
    },
  )

  test('carries the target and the secret with it', () => {
    expect(clientConfig({ ...base, sslMode: 'verify' }, 'pw')).toEqual({
      host: 'db.internal',
      port: 5432,
      database: 'shop',
      user: 'app',
      password: 'pw',
      ssl: VERIFIED,
    })
  })
})
