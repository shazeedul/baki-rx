import * as SQLite from 'expo-sqlite';
import { Collection } from '../../../types';

export const getCollections = async (db: SQLite.SQLiteDatabase): Promise<Collection[]> => {
  return await db.getAllAsync<Collection>('SELECT * FROM collections WHERE deleted_at IS NULL');
};

export const createCollection = async (db: SQLite.SQLiteDatabase, collection: Collection) => {
  await db.runAsync(
    'INSERT INTO collections (id, business_id, customer_id, amount, payment_method, date, created_at, updated_at, deleted_at, sync_status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [collection.id, collection.business_id, collection.customer_id, collection.amount, collection.payment_method, collection.date, collection.created_at, collection.updated_at, collection.deleted_at, collection.sync_status]
  );
};
