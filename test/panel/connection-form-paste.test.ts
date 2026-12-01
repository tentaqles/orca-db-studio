// pasteConnectionString threads a pasted sslmode into the draft and clears a stale override. C2, C6
import { read, update } from 'orca'
import { beforeEach, describe, expect, test } from 'vitest'
import {
  closeForm,
  formDraft,
  openNewForm,
  pasteConnectionString,
  setSslMode,
  sslModeOf,
} from '../../src/panel/connection-form-state'

beforeEach(() => {
  closeForm()
  openNewForm('postgres')
})

describe('pasteConnectionString SSL', () => {
  test('carries sslmode=require into the draft as a verified connection', () => {
    pasteConnectionString('postgres://u:p@h.rds.amazonaws.com:5432/db?sslmode=require')
    expect(read(formDraft)?.sslMode).toBe('verify')
  })

  test('carries sslmode=no-verify into the draft', () => {
    pasteConnectionString('postgres://u:p@h:5432/db?sslmode=no-verify')
    expect(read(formDraft)?.sslMode).toBe('no-verify')
  })

  test('carries sslmode=disable into the draft', () => {
    pasteConnectionString('postgres://u:p@h:5432/db?sslmode=disable')
    expect(read(formDraft)?.sslMode).toBe('disable')
  })

  test('a replacement URL without sslmode clears a previous override', () => {
    pasteConnectionString('postgres://u:p@h:5432/db?sslmode=disable')
    expect(read(formDraft)?.sslMode).toBe('disable')
    pasteConnectionString('postgres://u:p@h.rds.amazonaws.com:5432/db')
    expect(read(formDraft)?.sslMode).toBeUndefined()
  })
})

describe('a draft persisted by v0.5.0, with the ssl flag', () => {
  function legacyDraft(ssl: boolean) {
    update(formDraft, (draft) => draft && { ...draft, ssl })
    const draft = read(formDraft)
    if (!draft) throw new Error('no draft')
    return draft
  }

  test('ssl=true comes up verifying', () => {
    expect(sslModeOf(legacyDraft(true))).toBe('verify')
  })

  test('ssl=false stays off', () => {
    expect(sslModeOf(legacyDraft(false))).toBe('disable')
  })

  test('choosing the host default drops the flag, so it cannot come back', () => {
    legacyDraft(true)
    setSslMode(undefined)
    const draft = read(formDraft)
    expect(draft && sslModeOf(draft)).toBeUndefined()
  })
})
