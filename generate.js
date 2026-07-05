const fs = require('fs');
const path = require('path');

const files = {
  'database/supabase/client.ts': `import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
`,
  'database/supabase/auth.ts': `import { supabase } from './client';

export const getSession = async () => {
  const { data, error } = await supabase.auth.getSession();
  return { data, error };
};
`,
  'database/sqlite/repositories/customers.ts': `import * as SQLite from 'expo-sqlite';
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
`,
  'database/sqlite/repositories/sales.ts': `import * as SQLite from 'expo-sqlite';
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
`,
  'database/sqlite/repositories/collections.ts': `import * as SQLite from 'expo-sqlite';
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
`,
  'sync/queue.ts': `import * as SQLite from 'expo-sqlite';

export const getPendingWrites = async (db: SQLite.SQLiteDatabase) => {
  const customers = await db.getAllAsync("SELECT * FROM customers WHERE sync_status != 'synced'");
  const sales = await db.getAllAsync("SELECT * FROM sales WHERE sync_status != 'synced'");
  const collections = await db.getAllAsync("SELECT * FROM collections WHERE sync_status != 'synced'");
  return { customers, sales, collections };
};
`,
  'sync/pull.ts': `import * as SQLite from 'expo-sqlite';
import { supabase } from '../database/supabase/client';

export const pullChanges = async (db: SQLite.SQLiteDatabase) => {
  // Logic to fetch changes since last_sync_timestamp and update local db
};
`,
  'sync/push.ts': `import * as SQLite from 'expo-sqlite';
import { getPendingWrites } from './queue';
import { supabase } from '../database/supabase/client';

export const pushChanges = async (db: SQLite.SQLiteDatabase) => {
  const pending = await getPendingWrites(db);
  // Logic to push these to supabase and mark as synced locally
};
`,
  'sync/merge.ts': `export const applyLWW = (localRow: any, remoteRow: any) => {
  const localTime = new Date(localRow.updated_at).getTime();
  const remoteTime = new Date(remoteRow.updated_at).getTime();
  return localTime > remoteTime ? localRow : remoteRow;
};
`,
  'sync/sync-manager.ts': `import * as SQLite from 'expo-sqlite';
import { pullChanges } from './pull';
import { pushChanges } from './push';

export const triggerSync = async (db: SQLite.SQLiteDatabase) => {
  try {
    await pullChanges(db);
    // await mergeChanges(db); // internal to pull usually or distinct step
    await pushChanges(db);
  } catch (error) {
    console.error('Sync failed', error);
  }
};
`
};

for (const [filePath, content] of Object.entries(files)) {
  const fullPath = path.join(__dirname, filePath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, content);
  console.log('Created:', filePath);
}
