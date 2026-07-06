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
    const fetchBusinessId = async (currentSession: Session | null) => {
      if (!currentSession) {
        setBusinessId(null);
        return;
      }
      
      try {
        const { data, error } = await supabase
          .from('business_members')
          .select('business_id')
          .eq('profile_id', currentSession.user.id)
          .limit(1)
          .single();
          
        if (data && data.business_id) {
          setBusinessId(data.business_id);
        } else {
          console.warn("User has no business assigned");
          // Fallback business ID for local testing if needed
          setBusinessId('local_demo_business');
        }
      } catch (err) {
        console.error("Error fetching business_id", err);
        setBusinessId('local_demo_business');
      }
    };

    supabase.auth.getSession().then(({ data: { session: currentSession } }) => {
      setSession(currentSession);
      fetchBusinessId(currentSession).finally(() => {
        setIsLoading(false);
      });
    });

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, currentSession) => {
      setSession(currentSession);
      fetchBusinessId(currentSession);
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  return (
    <AuthContext.Provider value={{ session, businessId, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
