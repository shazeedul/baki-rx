import * as SQLite from 'expo-sqlite';
import { supabase } from '../database/supabase/client';

export const pullChanges = async (db: SQLite.SQLiteDatabase) => {
  // Logic to fetch changes since last_sync_timestamp and update local db
};
