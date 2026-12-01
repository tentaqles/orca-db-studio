// configOf maps a cleaned form to a driver config, including its SSL mode, and a connection
// saved by v0.5.0 with the ssl flag still loads. C6
import { mockHost, mountWorker } from 'orca/testing'
import { describe, expect, test } from 'vitest'
import { SAVED_CONNECTIONS_KEY, type ServerForm } from '../../src/protocol'
import * as worker from '../../src/worker/index'
import { configOf } from '../../src/worker/saved-connections'

const base: ServerForm = {
  name: 'db',
  engine: 'postgres',
  host: 'db.example.com',
  port: 5432,
  database: 'shop',
  user: 'app',
}

describe('configOf SSL threading', () => {
  test.each(['disable', 'verify', 'no-verify'] as const)(
    'carries sslMode=%s through for a Postgres connection',
    (sslMode) => {
      expect(configOf({ ...base, sslMode })).toMatchObject({ engine: 'postgres', sslMode })
    },
  )

  test('leaves the mode absent when the form carries none, so the host decides', () => {
    expect(configOf(base)).not.toHaveProperty('sslMode')
  })

  test('drops a stray mode on a non-Postgres engine', () => {
    const mysql = { ...base, engine: 'mysql' as const, port: 3306, sslMode: 'verify' as const }
    expect(configOf(mysql)).not.toHaveProperty('sslMode')
  })

  test('refuses a mode the form does not offer', () => {
    const form = { ...base, sslMode: 'prefer' } as unknown as ServerForm
    expect(() => configOf(form)).toThrow('Choose an SSL mode')
  })
})

describe('a connection saved by v0.5.0, with the ssl flag', () => {
  async function start(ssl: boolean | undefined) {
    const { name, engine, host: address, port, database, user } = base
    const server = { id: 'old', name, engine, host: address, port, database, user }
    const stored = { ...server, ...(ssl === undefined ? {} : { ssl }) }
    const host = mockHost({ storage: { [SAVED_CONNECTIONS_KEY]: [stored] } })
    return { host, w: await mountWorker(worker, { host }) }
  }

  test('ssl=true loads as a verified connection, never an unverified one', async () => {
    const { w } = await start(true)
    const { form } = await w.request('connection.get', { ref: 'old' })
    expect(form).toEqual({ ...base, sslMode: 'verify' })
    expect(configOf(form)).toMatchObject({ sslMode: 'verify' })
  })

  test('ssl=false loads with SSL off, as it was', async () => {
    const { w } = await start(false)
    const { form } = await w.request('connection.get', { ref: 'old' })
    expect(form).toEqual({ ...base, sslMode: 'disable' })
  })

  test('without the flag the host still decides', async () => {
    const { w } = await start(undefined)
    const { form } = await w.request('connection.get', { ref: 'old' })
    expect(form).toEqual(base)
  })

  test('saving it again stores the mode and drops the flag', async () => {
    const { host, w } = await start(true)
    await w.request('connection.save', { ref: 'old', form: { ...base, sslMode: 'no-verify' } })
    expect(host.data().storage[SAVED_CONNECTIONS_KEY]).toEqual([
      { id: 'old', ...base, sslMode: 'no-verify' },
    ])
  })
})
