// The form to create, test, edit and delete a saved connection. C1, C2, C3
import { Button, Callout, Card, Input, Row, read, Select, Stack, set } from 'orca'
import { DEFAULT_TONE, ENVIRONMENTS, TONES } from '../environment-label'
import type { Environment, SslMode, Tone } from '../protocol'
import {
  closeForm,
  deleteFromForm,
  type Engine,
  editDraft,
  type FormDraft,
  formBusy,
  formDraft,
  formPassword,
  pasteConnectionString,
  saveForm,
  setEngine,
  setEnvironment,
  setSslMode,
  sslModeOf,
  testForm,
} from './connection-form-state'
import { SqliteFields } from './sqlite-fields'

const ENGINES = [
  { value: 'postgres', label: 'PostgreSQL' },
  { value: 'mysql', label: 'MySQL / MariaDB' },
  { value: 'sqlite', label: 'SQLite' },
]

/** Orca's Select drops an empty value, so "no environment" is a word of its own here. */
const NO_ENVIRONMENT = 'none'
const ENVIRONMENT_OPTIONS = [
  { value: NO_ENVIRONMENT, label: 'None' },
  ...ENVIRONMENTS.map((value) => ({ value, label: value })),
]
const TONE_OPTIONS = TONES.map((value) => ({ value, label: value }))

/** The host's default is a word of its own for the same reason. */
const HOST_DEFAULT = 'default'
const SSL_OPTIONS = [
  { value: HOST_DEFAULT, label: 'Default (verify on managed hosts, off elsewhere)' },
  { value: 'verify', label: 'Verify certificate' },
  { value: 'no-verify', label: 'Do not verify (self-signed)' },
  { value: 'disable', label: 'Off' },
]

interface FormPartProps {
  draft: FormDraft
}

/** PostgreSQL only: the certificate is checked unless the person chooses otherwise here. C6 */
function SslFields({ draft }: FormPartProps) {
  const mode = sslModeOf(draft)
  return (
    <>
      <Select
        label="SSL"
        value={mode ?? HOST_DEFAULT}
        options={SSL_OPTIONS}
        onChange={(value) => setSslMode(value === HOST_DEFAULT ? undefined : (value as SslMode))}
      />
      {mode === 'no-verify' ? (
        <Callout tone="warning" title="Certificate not verified">
          The connection is encrypted, but nothing checks which server answers. Someone on the
          network path could read the password and the data. Use this only for a server you trust,
          such as a local or QA database with a self-signed certificate.
        </Callout>
      ) : null}
    </>
  )
}

function ServerFields({ draft }: FormPartProps) {
  return (
    <>
      <Input label="Host" value={draft.host} onChange={(host) => editDraft({ host })} />
      <Input label="Port" value={draft.port} onChange={(port) => editDraft({ port })} />
      <Input
        label="Database"
        value={draft.database}
        onChange={(database) => editDraft({ database })}
      />
      <Input label="User" value={draft.user} onChange={(user) => editDraft({ user })} />
      <Input
        label="Password"
        type="password"
        value={read(formPassword)}
        placeholder={draft.hasPassword ? 'Unchanged' : ''}
        onChange={(password) => set(formPassword, password)}
      />
      {draft.engine === 'postgres' ? <SslFields draft={draft} /> : null}
    </>
  )
}

function EnvironmentFields({ draft }: FormPartProps) {
  // A draft persisted before labels joined the form has neither field.
  const environment = draft.environment ?? ''
  return (
    <>
      <Select
        label="Environment"
        value={environment === '' ? NO_ENVIRONMENT : environment}
        options={ENVIRONMENT_OPTIONS}
        onChange={(value) => setEnvironment(value === NO_ENVIRONMENT ? '' : (value as Environment))}
      />
      <Select
        label="Color"
        value={environment === '' ? 'neutral' : (draft.tone ?? DEFAULT_TONE[environment])}
        options={TONE_OPTIONS}
        disabled={environment === ''}
        onChange={(tone) => editDraft({ tone: tone as Tone })}
      />
    </>
  )
}

function ConnectionFields({ draft }: FormPartProps) {
  return (
    <>
      {draft.engine === 'sqlite' ? null : (
        <Input
          label="Connection string"
          type="password"
          placeholder="postgres://user:password@host:5432/database"
          onChange={pasteConnectionString}
        />
      )}
      <Input label="Name" value={draft.name} onChange={(name) => editDraft({ name })} />
      <Select
        label="Engine"
        value={draft.engine}
        options={ENGINES}
        onChange={(value) => setEngine(value as Engine)}
      />
      {draft.engine === 'sqlite' ? <SqliteFields draft={draft} /> : <ServerFields draft={draft} />}
      <EnvironmentFields draft={draft} />
    </>
  )
}

function FormButtons({ draft }: FormPartProps) {
  const busy = read(formBusy) !== null
  return (
    <Row gap="sm" justify="end">
      {draft.ref === undefined ? null : (
        <Button variant="ghost" tone="danger" disabled={busy} onPress={deleteFromForm}>
          Delete
        </Button>
      )}
      <Button variant="ghost" onPress={closeForm}>
        Cancel
      </Button>
      <Button disabled={busy} onPress={testForm}>
        Test
      </Button>
      <Button tone="accent" disabled={busy} onPress={saveForm}>
        Save
      </Button>
    </Row>
  )
}

export function ConnectionForm() {
  const draft = read(formDraft)
  if (!draft) return null
  return (
    <Card title={draft.ref === undefined ? 'New connection' : 'Edit connection'}>
      <Stack gap="sm">
        <ConnectionFields draft={draft} />
        {draft.notice ? (
          <Callout
            tone={draft.notice.tone}
            title={draft.notice.tone === 'danger' ? 'Could not continue' : 'Tested'}
          >
            {draft.notice.text}
          </Callout>
        ) : null}
        <FormButtons draft={draft} />
      </Stack>
    </Card>
  )
}
