import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import { cache } from "react";

export interface HouseholdRow {
  id: number;
  name: string;
  location: string;
  size: number;
  occupants: number;
  primary_appliances: string;
  monthly_bdt_budget: number;
  created_at: string;
}

export interface ApplianceRow {
  id: number;
  household_id: number;
  name: string;
  rated_watts: number;
  daily_hours: number;
  category: string;
  priority: string;
}

export interface ReadingRow {
  ts: string;
  household_id: number;
  kwh: number;
  temperature_c: number | null;
  humidity: number | null;
  appliance_load: number | null;
  is_holiday: number | null;
  source: string | null;
}

export interface SettingRow {
  household_id: number;
  tariff_bdt: number;
  currency: string;
  peak_start: number;
  peak_end: number;
}

// `node:sqlite` is available in Node 22+ but its TypeScript types are still
// being stabilised; cast through unknown to avoid `Property X does not exist`
// errors while keeping runtime behaviour intact.
type Statement = {
  bind(params?: unknown[]): void;
  step(): boolean;
  getAsObject(): Record<string, unknown>;
  reset(): void;
};

function dbPath(): string {
  return path.resolve(process.cwd(), "..", "..", "data", "local.db");
}

const getDb = cache(() => {
  const dbFile = dbPath();
  if (!fs.existsSync(dbFile)) {
    console.warn(`[db] not found at ${dbFile}, using whatever SQLite opens`);
  }
  const db = new (DatabaseSync as unknown as new (file: string, opts?: { readOnly?: boolean }) => any)(dbFile, {
    readOnly: true,
  });
  return db as { prepare(sql: string): Statement };
});

function rowsOf<T>(stmt: Statement): T[] {
  const out: T[] = [];
  while (stmt.step()) out.push(stmt.getAsObject() as unknown as T);
  stmt.reset();
  return out;
}

export const queries = {
  households(): HouseholdRow[] {
    try {
      const db = getDb();
      const stmt = db.prepare("SELECT * FROM households ORDER BY id");
      return rowsOf<HouseholdRow>(stmt);
    } catch {
      return [];
    }
  },
  household(id: number): HouseholdRow | null {
    try {
      const db = getDb();
      const stmt = db.prepare("SELECT * FROM households WHERE id = ?");
      stmt.bind([id]);
      if (!stmt.step()) {
        stmt.reset();
        return null;
      }
      const row = stmt.getAsObject() as unknown as HouseholdRow;
      stmt.reset();
      return row;
    } catch {
      return null;
    }
  },
  appliances(householdId: number): ApplianceRow[] {
    try {
      const db = getDb();
      const stmt = db.prepare(
        "SELECT * FROM appliances WHERE household_id = ? ORDER BY rated_watts DESC",
      );
      stmt.bind([householdId]);
      const out: ApplianceRow[] = [];
      while (stmt.step()) out.push(stmt.getAsObject() as unknown as ApplianceRow);
      stmt.reset();
      return out;
    } catch {
      return [];
    }
  },
  settings(householdId: number): SettingRow | null {
    try {
      const db = getDb();
      const stmt = db.prepare("SELECT * FROM settings WHERE household_id = ?");
      stmt.bind([householdId]);
      if (!stmt.step()) {
        stmt.reset();
        return null;
      }
      const row = stmt.getAsObject() as unknown as SettingRow;
      stmt.reset();
      return row;
    } catch {
      return null;
    }
  },
  readings(householdId: number, limit = 720): ReadingRow[] {
    try {
      const db = getDb();
      const stmt = db.prepare(
        "SELECT * FROM energy_readings WHERE household_id = ? ORDER BY ts DESC LIMIT ?",
      );
      stmt.bind([householdId, limit]);
      const out: ReadingRow[] = [];
      while (stmt.step()) out.push(stmt.getAsObject() as unknown as ReadingRow);
      stmt.reset();
      return out.reverse();
    } catch {
      return [];
    }
  },
  readingsRange(householdId: number, fromIso: string, toIso: string): ReadingRow[] {
    try {
      const db = getDb();
      const stmt = db.prepare(
        "SELECT * FROM energy_readings WHERE household_id = ? AND ts BETWEEN ? AND ? ORDER BY ts",
      );
      stmt.bind([householdId, fromIso, toIso]);
      const out: ReadingRow[] = [];
      while (stmt.step()) out.push(stmt.getAsObject() as unknown as ReadingRow);
      stmt.reset();
      return out;
    } catch {
      return [];
    }
  },
  lastReading(householdId: number): ReadingRow | null {
    try {
      const db = getDb();
      const stmt = db.prepare(
        "SELECT * FROM energy_readings WHERE household_id = ? ORDER BY ts DESC LIMIT 1",
      );
      stmt.bind([householdId]);
      if (!stmt.step()) {
        stmt.reset();
        return null;
      }
      const row = stmt.getAsObject() as unknown as ReadingRow;
      stmt.reset();
      return row;
    } catch {
      return null;
    }
  },
};