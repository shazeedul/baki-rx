import React, { createContext, useContext, useEffect, useState } from 'react';
import { Session } from '@supabase/supabase-js';
import { supabase } from '../database/supabase/client';

type AuthContextType = {
  session: Session | null;
  businessId: string | null;
  isLoading: boolean;
};

const AuthContext = createContext<AuthContextType>({ session: null, businessId: null, isLoading: true });

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setIsLoading(false);
      // TODO: Fetch businessId from business_members table once authenticated
    });

    supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      // TODO: Refetch businessId on change
    });
  }, []);

  return (
    <AuthContext.Provider value={{ session, businessId, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
