import { Collection } from "@/types";
import { generateUUID } from "@/utils/crypto";
import * as SQLite from "expo-sqlite";

export const getCollections = async (
  db: SQLite.SQLiteDatabase,
  businessId: string,
  customerId?: string,
): Promise<Collection[]> => {
  if (customerId) {
    return await db.getAllAsync<Collection>(
      "SELECT * FROM collections WHERE customer_id = ? AND business_id = ? AND deleted_at IS NULL ORDER BY collection_date DESC",
      [customerId, businessId],
    );
  }
  return await db.getAllAsync<Collection>(
    "SELECT * FROM collections WHERE business_id = ? AND deleted_at IS NULL ORDER BY collection_date DESC",
    [businessId],
  );
};

export const createCollection = async (
  db: SQLite.SQLiteDatabase,
  data: Omit<
    Collection,
    "id" | "created_at" | "updated_at" | "deleted_at" | "sync_status"
  >,
): Promise<string> => {
  const id = generateUUID();
  const now = new Date().toISOString();

  await db.runAsync(
    "INSERT INTO collections (id, business_id, customer_id, amount, payment_method, collection_date, created_at, updated_at, deleted_at, sync_status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    [
      id,
      data.business_id,
      data.customer_id,
      data.amount,
      data.payment_method,
      data.collection_date,
      now,
      now,
      null,
      "created",
    ],
  );
  return id;
};

// Collections generally shouldn't be edited by design (as per AGENTS.md), but they can be soft-deleted (voided).
export const deleteCollection = async (
  db: SQLite.SQLiteDatabase,
  id: string,
) => {
  const now = new Date().toISOString();
  await db.runAsync(
    `UPDATE collections SET deleted_at = ?, updated_at = ?, sync_status = 'updated' WHERE id = ?`,
    [now, now, id],
  );
};
