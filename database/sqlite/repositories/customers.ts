import { Customer } from "@/types";
import { generateUUID } from "@/utils/crypto";
import * as SQLite from "expo-sqlite";

export const getCustomers = async (
  db: SQLite.SQLiteDatabase,
  businessId: string,
): Promise<Customer[]> => {
  return await db.getAllAsync<Customer>(
    "SELECT * FROM customers WHERE business_id = ? AND deleted_at IS NULL ORDER BY name ASC",
    [businessId],
  );
};

export const getCustomer = async (
  db: SQLite.SQLiteDatabase,
  id: string,
  businessId: string,
): Promise<Customer | null> => {
  return await db.getFirstAsync<Customer>(
    "SELECT * FROM customers WHERE id = ? AND business_id = ?",
    [id, businessId],
  );
};

export const createCustomer = async (
  db: SQLite.SQLiteDatabase,
  data: Omit<
    Customer,
    "id" | "created_at" | "updated_at" | "deleted_at" | "sync_status"
  >,
): Promise<string> => {
  const id = generateUUID();
  const now = new Date().toISOString();

  await db.runAsync(
    "INSERT INTO customers (id, business_id, name, phone, address, created_by, created_at, updated_at, deleted_at, sync_status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    [
      id,
      data.business_id,
      data.name,
      data.phone,
      data.address,
      data.created_by,
      now,
      now,
      null,
      "created",
    ],
  );

  return id;
};

export const updateCustomer = async (
  db: SQLite.SQLiteDatabase,
  id: string,
  data: Partial<
    Omit<
      Customer,
      "id" | "business_id" | "created_at" | "created_by" | "deleted_at"
    >
  >,
) => {
  const now = new Date().toISOString();
  // Simple approach for updating specific fields, in reality might want a dynamic query builder
  await db.runAsync(
    `UPDATE customers 
     SET name = COALESCE(?, name), 
         phone = COALESCE(?, phone), 
         address = COALESCE(?, address), 
         updated_at = ?, 
         sync_status = 'updated' 
     WHERE id = ?`,
    [data.name || null, data.phone || null, data.address || null, now, id],
  );
};

export const deleteCustomer = async (db: SQLite.SQLiteDatabase, id: string) => {
  const now = new Date().toISOString();
  await db.runAsync(
    `UPDATE customers SET deleted_at = ?, updated_at = ?, sync_status = 'updated' WHERE id = ?`,
    [now, now, id],
  );
};
