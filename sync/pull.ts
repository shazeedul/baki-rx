import { supabase } from "@/database/supabase/client";
import * as SQLite from "expo-sqlite";
import { applyLWW } from "./merge";

export const pullChanges = async (
  db: SQLite.SQLiteDatabase,
  targetTables?: string[],
) => {
  const tables = targetTables || ["customers", "sales", "collections"];

  for (const table of tables) {
    // 1. Get last sync timestamp
    const meta = await db.getFirstAsync<{ last_sync_timestamp: string }>(
      "SELECT last_sync_timestamp FROM sync_metadata WHERE table_name = ?",
      [table],
    );
    const lastSync = meta?.last_sync_timestamp || new Date(0).toISOString();

    // 2. Fetch remote changes
    const { data: remoteRows, error } = await supabase
      .from(table)
      .select("*")
      .gt("updated_at", lastSync);

    if (error) throw new Error(`Failed to fetch ${table}: ${error.message}`);
    if (!remoteRows || remoteRows.length === 0) continue;

    // Get valid columns for this table to prevent SQLite errors from extra Supabase columns
    const tableInfo = await db.getAllAsync<{ name: string }>(
      `PRAGMA table_info(${table})`,
    );
    const validColumns = new Set(tableInfo.map((c) => c.name));

    // 3. Merge and update local db
    for (const remoteRow of remoteRows) {
      const localRow = await db.getFirstAsync<any>(
        `SELECT * FROM ${table} WHERE id = ?`,
        [remoteRow.id],
      );

      let rowToSave = remoteRow;
      if (localRow && localRow.sync_status !== "synced") {
        // Conflict resolution if local has unsynced changes
        rowToSave = applyLWW(localRow, remoteRow);
      }

      // If remote won, update local. If local won, we leave it alone (it will be pushed later)
      if (rowToSave === remoteRow) {
        // Upsert into local DB
        const keys: string[] = [];
        const values: any[] = [];

        for (const [key, val] of Object.entries(remoteRow)) {
          if (validColumns.has(key)) {
            keys.push(key);
            // expo-sqlite will crash with "Error finalizing statement" if bound to undefined
            let safeVal = val === undefined ? null : val;

            // SQLite local schema has NOT NULL constraint on created_by
            if (key === "created_by" && safeVal === null) {
              safeVal = "unknown";
            }

            values.push(safeVal);
          }
        }

        // We ensure sync_status is 'synced' for pulled rows
        if (validColumns.has("sync_status")) {
          keys.push("sync_status");
          values.push("synced");
        }

        const placeholders = keys.map(() => "?").join(",");
        const cols = keys.join(",");

        try {
          await db.runAsync(
            `INSERT OR REPLACE INTO ${table} (${cols}) VALUES (${placeholders})`,
            values,
          );
        } catch (dbError) {
          console.error(`SQLite Error on table ${table}:`, dbError);
          console.error(
            `Query: INSERT OR REPLACE INTO ${table} (${cols}) VALUES (${placeholders})`,
          );
          console.error(`Values:`, values);
          throw dbError;
        }
      }
    }

    // 4. Update sync metadata
    const maxUpdated = remoteRows.reduce(
      (max, row) =>
        new Date(row.updated_at) > new Date(max) ? row.updated_at : max,
      lastSync,
    );

    try {
      await db.runAsync(
        "INSERT OR REPLACE INTO sync_metadata (table_name, last_sync_timestamp) VALUES (?, ?)",
        [table, maxUpdated || lastSync],
      );
    } catch (dbError) {
      console.error(`SQLite Error on sync_metadata:`, dbError);
      console.error(`Values:`, [table, maxUpdated || lastSync]);
      throw dbError;
    }
  }
};
