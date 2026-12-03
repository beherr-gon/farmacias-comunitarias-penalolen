import { Pool } from "pg";
import { FarmaciaService, FarmaciaState } from "./FarmaciaService";

export class StateStore {
  private pool: Pool | null = null;
  private initialized = false;
  private connected = false;

  private getConnectionString(): string | undefined {
    return (
      process.env.POSTGRES_URL ||
      process.env.DATABASE_URL ||
      process.env.POSTGRES_PRISMA_URL ||
      undefined
    );
  }

  public isConfigured(): boolean {
    return Boolean(this.getConnectionString());
  }

  public isConnected(): boolean {
    return this.connected;
  }

  private getPool(): Pool | null {
    const rawConnectionString = this.getConnectionString();
    if (!rawConnectionString) return null;

    if (!this.pool) {
      let connectionString = rawConnectionString;
      const isLocal =
        connectionString.includes("localhost") || connectionString.includes("127.0.0.1");

      try {
        const parsed = new URL(connectionString);
        parsed.searchParams.delete("channel_binding");
        if (!isLocal) {
          parsed.searchParams.delete("sslmode");
        }
        connectionString = parsed.toString();
      } catch {
        // Keep original string if URL parsing fails
      }

      this.pool = new Pool({
        connectionString,
        ssl: isLocal ? undefined : { rejectUnauthorized: false },
        max: 5,
        connectionTimeoutMillis: 5000,
      });
    }
    return this.pool;
  }

  private async ensureTable(pool: Pool): Promise<void> {
    if (this.initialized) return;
    await pool.query(`
      CREATE TABLE IF NOT EXISTS farmacia_state (
        id TEXT PRIMARY KEY,
        data JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);
    this.initialized = true;
  }

  public async syncFromDb(service: FarmaciaService): Promise<void> {
    const pool = this.getPool();
    if (!pool) return;

    try {
      await this.ensureTable(pool);
      const result = await pool.query<{ data: FarmaciaState }>(
        "SELECT data FROM farmacia_state WHERE id = 'main' LIMIT 1"
      );
      if (result.rows.length > 0 && result.rows[0].data) {
        service.importState(result.rows[0].data);
      } else {
        await this.saveToDb(service);
      }
      this.connected = true;
    } catch (error) {
      this.connected = false;
      console.warn("⚠️ No se pudo sincronizar estado desde PostgreSQL:", error);
    }
  }

  public async saveToDb(service: FarmaciaService): Promise<void> {
    const pool = this.getPool();
    if (!pool) return;

    try {
      await this.ensureTable(pool);
      const state = service.exportState();
      await pool.query(
        `INSERT INTO farmacia_state (id, data, updated_at)
         VALUES ('main', $1::jsonb, NOW())
         ON CONFLICT (id) DO UPDATE
         SET data = EXCLUDED.data, updated_at = NOW()`,
        [JSON.stringify(state)]
      );
      this.connected = true;
    } catch (error) {
      this.connected = false;
      console.warn("⚠️ No se pudo guardar estado en PostgreSQL:", error);
    }
  }
}
