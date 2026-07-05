import * as SQLite from 'expo-sqlite';
import { getPendingWrites } from './queue';
import { supabase } from '../database/supabase/client';

export const pushChanges = async (db: SQLite.SQLiteDatabase) => {
  const pending = await getPendingWrites(db);
  // Logic to push these to supabase and mark as synced locally
};
