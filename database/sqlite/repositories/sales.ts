import { Sale } from "@/types";
import { generateUUID } from "@/utils/crypto";
import * as SQLite from "expo-sqlite";

export const getSales = async (
  db: SQLite.SQLiteDatabase,
  businessId: string,
  customerId?: string,
): Promise<Sale[]> => {
  if (customerId) {
    return await db.getAllAsync<Sale>(
      "SELECT * FROM sales WHERE customer_id = ? AND business_id = ? AND deleted_at IS NULL ORDER BY sale_date DESC",
      [customerId, businessId],
    );
  }
  return await db.getAllAsync<Sale>(
    "SELECT * FROM sales WHERE business_id = ? AND deleted_at IS NULL ORDER BY sale_date DESC",
    [businessId],
  );
};

export const getSale = async (
  db: SQLite.SQLiteDatabase,
  id: string,
  businessId: string,
): Promise<Sale | null> => {
  return await db.getFirstAsync<Sale>(
    "SELECT * FROM sales WHERE id = ? AND business_id = ?",
    [id, businessId],
  );
};

export const createSale = async (
  db: SQLite.SQLiteDatabase,
  data: Omit<
    Sale,
    "id" | "created_at" | "updated_at" | "deleted_at" | "sync_status"
  >,
): Promise<string> => {
  const id = generateUUID();
  const now = new Date().toISOString();

  await db.runAsync(
    "INSERT INTO sales (id, business_id, customer_id, amount, description, sale_date, created_at, updated_at, deleted_at, sync_status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    [
      id,
      data.business_id,
      data.customer_id,
      data.amount,
      data.description,
      data.sale_date,
      now,
      now,
      null,
      "created",
    ],
  );
  return id;
};

export const updateSale = async (
  db: SQLite.SQLiteDatabase,
  id: string,
  data: Partial<Omit<Sale, "id" | "business_id" | "created_at" | "deleted_at">>,
) => {
  const now = new Date().toISOString();
  await db.runAsync(
    `UPDATE sales 
     SET customer_id = COALESCE(?, customer_id), 
         amount = COALESCE(?, amount), 
         description = COALESCE(?, description), 
         sale_date = COALESCE(?, sale_date),
         updated_at = ?, 
         sync_status = 'updated' 
     WHERE id = ?`,
    [
      data.customer_id || null,
      data.amount || null,
      data.description || null,
      data.sale_date || null,
      now,
      id,
    ],
  );
};

export const deleteSale = async (db: SQLite.SQLiteDatabase, id: string) => {
  const now = new Date().toISOString();
  await db.runAsync(
    `UPDATE sales SET deleted_at = ?, updated_at = ?, sync_status = 'updated' WHERE id = ?`,
    [now, now, id],
  );
};
