import React, { useState } from 'react';
import { View, Text, TextInput, Button, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { supabase } from '../../database/supabase/client';
import { useAuth } from '../../hooks/useAuth';
import { router } from 'expo-router';

export default function OnboardingScreen() {
  const { session, switchBusiness } = useAuth();
  const [loading, setLoading] = useState(false);
  const [businessName, setBusinessName] = useState('');

  const handleCreateBusiness = async () => {
    if (!businessName.trim()) {
      Alert.alert('Error', 'Please enter a business name');
      return;
    }

    setLoading(true);
    try {
      // Create new business (assuming RLS allows authenticated users to insert, or this calls an RPC)
      // NOTE: AGENTS.md §11 states this might need an Edge Function if RLS doesn't allow it.
      // For now, we will try to insert directly. If it fails due to RLS, it must be handled on the Supabase side.
      const { data: businessData, error: businessError } = await supabase
        .from('businesses')
        .insert([{ name: businessName.trim(), subscription_status: 'trialing' }])
        .select('id')
        .single();

      if (businessError) throw businessError;

      const businessId = businessData.id;

      // Add user to business_members
      const { error: memberError } = await supabase
        .from('business_members')
        .insert([{
          business_id: businessId,
          profile_id: session?.user.id,
          role: 'owner'
        }]);

      if (memberError) throw memberError;

      // Set active business and redirect
      await switchBusiness(businessId);
      router.replace('/(tabs)/dashboard');
    } catch (err: any) {
      console.error(err);
      Alert.alert('Failed to create business', err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Welcome to BakiRx!</Text>
      <Text style={styles.subtitle}>You aren't associated with any business yet. Let's create one to get started.</Text>

      <View style={styles.form}>
        <Text style={styles.label}>Business Name</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. City Pharmacy"
          value={businessName}
          onChangeText={setBusinessName}
          editable={!loading}
        />
        
        {loading ? (
          <ActivityIndicator size="large" color="#43a047" />
        ) : (
          <Button title="Create Business" onPress={handleCreateBusiness} color="#43a047" />
        )}
      </View>
      
      {/* 
        In a real app, you might also have a "Join an existing business" flow here,
        typically involving entering an invite code or requesting access.
      */}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#fff',
    justifyContent: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 10,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 40,
  },
  form: {
    backgroundColor: '#f9f9f9',
    padding: 20,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  label: {
    fontSize: 16,
    marginBottom: 8,
    fontWeight: '600',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#fff',
    marginBottom: 20,
  },
});
