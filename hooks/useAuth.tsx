import React, { createContext, useContext, useEffect, useState } from 'react';
import { Session } from '@supabase/supabase-js';
import { supabase } from '../database/supabase/client';
import * as SecureStore from 'expo-secure-store';

export type BusinessMembership = {
  business_id: string;
  role: string;
  businesses: {
    name: string;
  } | null;
};

type AuthContextType = {
  session: Session | null;
  businessId: string | null;
  availableBusinesses: BusinessMembership[];
  isLoading: boolean;
  signOut: () => Promise<void>;
  switchBusiness: (id: string) => Promise<void>;
};

const AuthContext = createContext<AuthContextType>({
  session: null,
  businessId: null,
  availableBusinesses: [],
  isLoading: true,
  signOut: async () => {},
  switchBusiness: async () => {},
});

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [availableBusinesses, setAvailableBusinesses] = useState<BusinessMembership[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchBusinesses = async (currentSession: Session | null) => {
    if (!currentSession) {
      setBusinessId(null);
      setAvailableBusinesses([]);
      return;
    }
    
    try {
      const { data, error } = await supabase
        .from('business_members')
        .select(`
          business_id, 
          role, 
          businesses ( name )
        `)
        .eq('profile_id', currentSession.user.id);
        
      if (error) throw error;
      
      const memberships = (data as unknown as BusinessMembership[]) || [];
      setAvailableBusinesses(memberships);
      
      if (memberships.length === 0) {
        setBusinessId(null);
      } else if (memberships.length === 1) {
        const id = memberships[0].business_id;
        await SecureStore.setItemAsync(`active_business:${currentSession.user.id}`, id);
        setBusinessId(id);
      } else {
        const savedId = await SecureStore.getItemAsync(`active_business:${currentSession.user.id}`);
        if (savedId && memberships.some(m => m.business_id === savedId)) {
          setBusinessId(savedId);
        } else {
          setBusinessId(null); // Force selection
        }
      }
    } catch (err) {
      console.error("Error fetching business_members", err);
      // Fallback
      setAvailableBusinesses([]);
      setBusinessId(null);
    }
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session: currentSession } }) => {
      setSession(currentSession);
      fetchBusinesses(currentSession).finally(() => {
        setIsLoading(false);
      });
    });

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, currentSession) => {
      setSession(currentSession);
      setIsLoading(true);
      fetchBusinesses(currentSession).finally(() => {
        setIsLoading(false);
      });
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  const switchBusiness = async (id: string) => {
    if (session) {
      await SecureStore.setItemAsync(`active_business:${session.user.id}`, id);
    }
    setBusinessId(id);
  };

  const signOut = async () => {
    setIsLoading(true);
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
    } catch (err) {
      console.error("Sign out failed", err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthContext.Provider value={{ session, businessId, availableBusinesses, isLoading, signOut, switchBusiness }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
