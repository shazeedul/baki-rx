import * as SQLite from 'expo-sqlite';
import { pullChanges } from './pull';
import { pushChanges } from './push';

export const triggerSync = async (db: SQLite.SQLiteDatabase): Promise<{ success: boolean; error?: string }> => {
  try {
    await pullChanges(db);
    await pushChanges(db);
    return { success: true };
  } catch (error: any) {
    console.error('Sync failed', error);
    return { success: false, error: error.message };
  }
};

export const triggerPull = async (db: SQLite.SQLiteDatabase, tables: string[]): Promise<{ success: boolean; error?: string }> => {
  try {
    await pullChanges(db, tables);
    return { success: true };
  } catch (error: any) {
    console.error('Pull failed', error);
    return { success: false, error: error.message };
  }
};
