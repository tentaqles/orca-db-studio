// Parsing a connection string, including how sslmode maps to the SSL mode. C2, C6
import { describe, expect, test } from 'vitest'
import { parseConnectionString } from '../src/connection-string'

describe('parseConnectionString', () => {
  test('reads the parts of a postgres URL', () => {
    const parsed = parseConnectionString('postgres://app:s3cret@db.local:5433/shop')
    expect(parsed).toMatchObject({
      engine: 'postgres',
      host: 'db.local',
      port: 5433,
      database: 'shop',
      user: 'app',
      password: 's3cret',
    })
  })

  function sslModeOf(query: string) {
    return parseConnectionString(`postgres://u:p@h:5432/db${query}`)?.sslMode
  }

  test('leaves the SSL mode undefined when the URL says nothing about it', () => {
    expect(sslModeOf('')).toBeUndefined()
  })

  test.each(['allow', 'prefer', 'require', 'verify-ca', 'verify-full'])(
    'sslmode=%s verifies the certificate',
    (mode) => {
      expect(sslModeOf(`?sslmode=${mode}`)).toBe('verify')
    },
  )

  test('sslmode=disable turns SSL off', () => {
    expect(sslModeOf('?sslmode=disable')).toBe('disable')
  })

  test('only sslmode=no-verify turns the certificate check off', () => {
    expect(sslModeOf('?sslmode=no-verify')).toBe('no-verify')
  })

  test.each(['', 'REQUIRE', 'noverify', 'off'])(
    'an sslmode this plugin does not know (%j) verifies, it never weakens the connection',
    (mode) => {
      expect(sslModeOf(`?sslmode=${mode}`)).toBe('verify')
    },
  )

  test('is undefined for a string this plugin does not understand', () => {
    expect(parseConnectionString('not a url')).toBeUndefined()
    expect(parseConnectionString('redis://h:6379')).toBeUndefined()
  })
})
