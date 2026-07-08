import { SafeAreaView } from 'react-native-safe-area-context';
import { useState, useCallback } from "react";
import { View, Text, StyleSheet, Alert, TouchableOpacity, ActivityIndicator } from "react-native";
import { Image } from "expo-image";
import { router, useFocusEffect } from "expo-router";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/database/supabase/client";

export default function ProfileScreen() {
  const { session, businessId, signOut } = useAuth();
  const [loading, setLoading] = useState(true);
  const [fullName, setFullName] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);

  const fetchProfile = useCallback(async () => {
    if (!session?.user?.id) return;
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("full_name, avatar_url")
        .eq("id", session.user.id)
        .single();
        
      if (error) {
        // Fallback to auth metadata if profile doesn't exist
        if (session.user.user_metadata) {
          setFullName(session.user.user_metadata.full_name || "");
          setAvatarUrl(session.user.user_metadata.avatar_url || null);
        }
      } else if (data) {
        setFullName(data.full_name || "");
        setAvatarUrl(data.avatar_url || null);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [session]);

  useFocusEffect(
    useCallback(() => {
      fetchProfile();
    }, [fetchProfile])
  );

  const handleLogout = () => {
    Alert.alert(
      "Log Out",
      "Are you sure you want to log out?",
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Log Out", 
          style: "destructive", 
          onPress: async () => {
            await signOut();
            router.replace("/");
          } 
        }
      ]
    );
  };

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: "center", alignItems: "center" }]}>
        <ActivityIndicator size="large" color="#1976d2" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>Profile Settings</Text>

      <View style={styles.avatarSection}>
        <Image
          source={avatarUrl || "https://cdn.pixabay.com/photo/2015/10/05/22/37/blank-profile-picture-973460_1280.png"}
          style={styles.avatar}
        />
        <Text style={styles.nameText}>{fullName || "Set your Name"}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>Email Address</Text>
        <Text style={styles.value}>{session?.user?.email || "Not signed in"}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>Business ID</Text>
        <Text style={styles.value}>{businessId || "No business assigned"}</Text>
      </View>

      <View style={styles.actionsContainer}>
        <TouchableOpacity style={styles.editButton} onPress={() => router.push("/profile-edit")}>
          <Text style={styles.editText}>Edit Profile & Password</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.switchButton} onPress={() => router.push("/(auth)/switcher")}>
          <Text style={styles.switchText}>Switch Business</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Text style={styles.logoutText}>Log Out</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.backButton} onPress={() => router.navigate('/(tabs)/dashboard')}>
        <Text style={styles.backText}>← Back to Dashboard</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: "#f5f5f5",
    justifyContent: "center",
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    marginBottom: 20,
    textAlign: "center",
  },
  avatarSection: {
    alignItems: "center",
    marginBottom: 20,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    marginBottom: 10,
    backgroundColor: "#ddd",
  },
  nameText: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#333",
  },
  card: {
    backgroundColor: "#fff",
    padding: 15,
    borderRadius: 8,
    marginBottom: 15,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  label: {
    fontSize: 13,
    color: "#666",
    marginBottom: 3,
  },
  value: {
    fontSize: 15,
    fontWeight: "bold",
    color: "#333",
  },
  actionsContainer: {
    marginTop: 10,
    marginBottom: 15,
  },
  editButton: {
    backgroundColor: "#1976d2",
    padding: 14,
    borderRadius: 8,
    alignItems: "center",
    marginBottom: 12,
  },
  editText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "bold",
  },
  switchButton: {
    backgroundColor: "#f57c00",
    padding: 14,
    borderRadius: 8,
    alignItems: "center",
    marginBottom: 12,
  },
  switchText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "bold",
  },
  logoutButton: {
    backgroundColor: "#d32f2f",
    padding: 14,
    borderRadius: 8,
    alignItems: "center",
  },
  logoutText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "bold",
  },
  backButton: {
    alignItems: "center",
    marginTop: 10,
  },
  backText: {
    color: "#888",
    fontSize: 15,
    fontWeight: "600",
  },
});
