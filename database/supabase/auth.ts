import { supabase } from './client';

export const getSession = async () => {
  const { data, error } = await supabase.auth.getSession();
  return { data, error };
};
