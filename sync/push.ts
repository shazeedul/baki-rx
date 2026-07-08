import { supabase } from "@/database/supabase/client";
import * as SQLite from "expo-sqlite";
import { getPendingWrites } from "./queue";

export const pushChanges = async (db: SQLite.SQLiteDatabase) => {
  const pending = await getPendingWrites(db);

  // Helper to remove local-only fields before pushing
  const prepareForRemote = (rows: any[]) => {
    return rows.map((row) => {
      const { sync_status, ...rest } = row;
      return rest;
    });
  };

  // Push customers
  if (pending.customers.length > 0) {
    const { error } = await supabase
      .from("customers")
      .upsert(prepareForRemote(pending.customers));
    if (error) throw new Error(`Failed to push customers: ${error.message}`);

    // Mark as synced locally
    const ids = pending.customers.map((c) => `'${c.id}'`).join(",");
    await db.runAsync(
      `UPDATE customers SET sync_status = 'synced' WHERE id IN (${ids})`,
    );
  }

  // Push sales
  if (pending.sales.length > 0) {
    const { error } = await supabase
      .from("sales")
      .upsert(prepareForRemote(pending.sales));
    if (error) throw new Error(`Failed to push sales: ${error.message}`);

    const ids = pending.sales.map((s) => `'${s.id}'`).join(",");
    await db.runAsync(
      `UPDATE sales SET sync_status = 'synced' WHERE id IN (${ids})`,
    );
  }

  // Push collections
  if (pending.collections.length > 0) {
    const { error } = await supabase
      .from("collections")
      .upsert(prepareForRemote(pending.collections));
    if (error) throw new Error(`Failed to push collections: ${error.message}`);

    const ids = pending.collections.map((c) => `'${c.id}'`).join(",");
    await db.runAsync(
      `UPDATE collections SET sync_status = 'synced' WHERE id IN (${ids})`,
    );
  }
};
