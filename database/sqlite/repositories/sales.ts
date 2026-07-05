import * as SQLite from 'expo-sqlite';
import { Sale } from '../../../types';

export const getSales = async (db: SQLite.SQLiteDatabase): Promise<Sale[]> => {
  return await db.getAllAsync<Sale>('SELECT * FROM sales WHERE deleted_at IS NULL');
};

export const createSale = async (db: SQLite.SQLiteDatabase, sale: Sale) => {
  await db.runAsync(
    'INSERT INTO sales (id, business_id, customer_id, amount, description, date, created_at, updated_at, deleted_at, sync_status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [sale.id, sale.business_id, sale.customer_id, sale.amount, sale.description, sale.date, sale.created_at, sale.updated_at, sale.deleted_at, sale.sync_status]
  );
};
