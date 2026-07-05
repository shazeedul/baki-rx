import * as SQLite from 'expo-sqlite';

export const getPendingWrites = async (db: SQLite.SQLiteDatabase) => {
  const customers = await db.getAllAsync("SELECT * FROM customers WHERE sync_status != 'synced'");
  const sales = await db.getAllAsync("SELECT * FROM sales WHERE sync_status != 'synced'");
  const collections = await db.getAllAsync("SELECT * FROM collections WHERE sync_status != 'synced'");
  return { customers, sales, collections };
};
