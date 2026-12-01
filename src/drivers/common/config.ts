// Which engine a connection reaches and how: the part of a connection the worker saves and reads.

export type Engine = 'postgres' | 'mysql' | 'sqlite'

export interface SqliteConfig {
  engine: 'sqlite'
  path: string
}

/**
 * How a PostgreSQL connection uses TLS. `verify` checks the certificate chain and the host name;
 * `no-verify` encrypts without checking who answers, for a server with a self-signed certificate.
 */
export type SslMode = 'disable' | 'verify' | 'no-verify'

export interface PostgresConfig {
  engine: 'postgres'
  host: string
  port: number
  database: string
  user: string
  /** Undefined lets the driver decide from the host: `verify` on a managed host, `disable` elsewhere. */
  sslMode?: SslMode
}

export interface MysqlConfig {
  engine: 'mysql'
  host: string
  port: number
  database: string
  user: string
}

/** The SQL flavour an editor highlights for. */
export type SqlDialect = 'postgres' | 'mysql' | 'mariadb' | 'sqlite'

export type ConnectionConfig = PostgresConfig | MysqlConfig | SqliteConfig
