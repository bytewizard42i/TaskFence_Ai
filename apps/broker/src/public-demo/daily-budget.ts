import { Database } from "bun:sqlite";

export interface PublicDemoDailyBudgetCounter {
  tryConsume(utcDayIdentifier: string, maximumRequestsPerUtcDay: number): boolean;
  close(): void;
}

interface StoredDailyBudgetRow {
  request_count: number;
}

export class InMemoryPublicDemoDailyBudgetCounter
  implements PublicDemoDailyBudgetCounter
{
  private readonly requestCountByUtcDay = new Map<string, number>();

  tryConsume(
    utcDayIdentifier: string,
    maximumRequestsPerUtcDay: number,
  ): boolean {
    const currentRequestCount =
      this.requestCountByUtcDay.get(utcDayIdentifier) ?? 0;
    if (currentRequestCount >= maximumRequestsPerUtcDay) {
      return false;
    }
    this.requestCountByUtcDay.set(utcDayIdentifier, currentRequestCount + 1);
    return true;
  }

  close(): void {
    this.requestCountByUtcDay.clear();
  }
}

/**
 * Persistent application-level cost ceiling for the public demonstration.
 *
 * The transaction makes concurrent processes share one counter. A container
 * restart reopens the same SQLite file and therefore cannot replenish the
 * current UTC day's allowance.
 */
export class SqlitePublicDemoDailyBudgetCounter
  implements PublicDemoDailyBudgetCounter
{
  private readonly database: Database;

  constructor(databasePath: string) {
    this.database = new Database(databasePath, {
      create: true,
      readwrite: true,
      strict: true,
    });
    this.database.run("PRAGMA journal_mode = WAL");
    this.database.run("PRAGMA synchronous = FULL");
    this.database.run("PRAGMA busy_timeout = 5000");
    this.database.run(`
      CREATE TABLE IF NOT EXISTS public_demo_daily_budget (
        utc_day TEXT PRIMARY KEY,
        request_count INTEGER NOT NULL CHECK (request_count >= 0),
        updated_at TEXT NOT NULL
      ) STRICT
    `);
  }

  tryConsume(
    utcDayIdentifier: string,
    maximumRequestsPerUtcDay: number,
  ): boolean {
    return this.database
      .transaction((): boolean => {
        const storedBudget = this.database
          .query<StoredDailyBudgetRow, [string]>(
            "SELECT request_count FROM public_demo_daily_budget WHERE utc_day = ?",
          )
          .get(utcDayIdentifier);

        if (
          storedBudget !== null &&
          storedBudget.request_count >= maximumRequestsPerUtcDay
        ) {
          return false;
        }

        const nextRequestCount = (storedBudget?.request_count ?? 0) + 1;
        this.database
          .query<unknown, [string, number, string]>(`
            INSERT INTO public_demo_daily_budget (
              utc_day,
              request_count,
              updated_at
            ) VALUES (?, ?, ?)
            ON CONFLICT (utc_day) DO UPDATE SET
              request_count = excluded.request_count,
              updated_at = excluded.updated_at
          `)
          .run(
            utcDayIdentifier,
            nextRequestCount,
            new Date().toISOString(),
          );
        return true;
      })
      .immediate();
  }

  close(): void {
    this.database.close();
  }
}
