import { supabase } from "@/database/supabase/client";
import { router } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useState } from "react";
import { Alert, Button, StyleSheet, Text, TextInput } from "react-native";
import { SafeAreaView } from 'react-native-safe-area-context';

export default function LoginScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const db = useSQLiteContext();

  const handleLogin = async () => {
    setLoading(true);
    const { data: authData, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setLoading(false);
      Alert.alert("Error", error.message);
      return;
    }

    try {
      // Post-login business fetch and upsert
      const { data: memberships, error: memberError } = await supabase
        .from('business_members')
        .select('business_id, businesses(name, subscription_status)')
        .eq('user_id', authData.user.id);

      if (!memberError && memberships && memberships.length > 0) {
        for (const m of memberships as any[]) {
          await db.runAsync(
            'INSERT OR REPLACE INTO businesses (id, name, subscription_status) VALUES (?, ?, ?)',
            [
              m.business_id,
              m.businesses?.name || 'Unnamed Business',
              m.businesses?.subscription_status || 'trialing'
            ]
          );
        }
      }
    } catch (err) {
      console.error("Failed to upsert businesses on login:", err);
    }

    setLoading(false);
    // Route to index to let the global router figure out dashboard vs onboarding vs switcher
    router.replace("/");
  };

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>Login to BakiRx</Text>

      <TextInput
        style={styles.input}
        placeholder="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
      />

      <TextInput
        style={styles.input}
        placeholder="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
      />

      <Button title={loading ? "Loading..." : "Login"} onPress={handleLogin} disabled={loading} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    justifyContent: "center",
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 20,
    textAlign: "center",
  },
  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    padding: 10,
    marginBottom: 15,
    borderRadius: 5,
  },
});
