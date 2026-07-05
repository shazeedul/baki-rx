import * as SQLite from 'expo-sqlite';
import { Customer } from '../../../types';

export const getCustomers = async (db: SQLite.SQLiteDatabase): Promise<Customer[]> => {
  return await db.getAllAsync<Customer>('SELECT * FROM customers WHERE deleted_at IS NULL');
};

export const createCustomer = async (db: SQLite.SQLiteDatabase, customer: Customer) => {
  await db.runAsync(
    'INSERT INTO customers (id, business_id, name, phone, address, created_by, created_at, updated_at, deleted_at, sync_status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [customer.id, customer.business_id, customer.name, customer.phone, customer.address, customer.created_by, customer.created_at, customer.updated_at, customer.deleted_at, customer.sync_status]
  );
};
