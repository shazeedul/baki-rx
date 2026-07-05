import * as SQLite from 'expo-sqlite';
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
