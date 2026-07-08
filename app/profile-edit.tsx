import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { supabase } from "@/database/supabase/client";
import { useAuth } from "@/hooks/useAuth";

import { SafeAreaView } from 'react-native-safe-area-context';

export default function ProfileEditScreen() {
  const { session } = useAuth();

  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  // Profile Info
  const [fullName, setFullName] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);

  // Password Info
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  useEffect(() => {
    if (!session?.user?.id) return;

    // Fetch profile
    const fetchProfile = async () => {
      try {
        const { data, error } = await supabase
          .from("profiles")
          .select("full_name, avatar_url")
          .eq("id", session.user.id)
          .single();

        if (error) {
          // If profiles table fails or doesn't have the row yet, fall back to user metadata
          if (session.user.user_metadata) {
            setFullName(session.user.user_metadata.full_name || "");
            setAvatarUrl(session.user.user_metadata.avatar_url || null);
          }
        } else if (data) {
          setFullName(data.full_name || "");
          setAvatarUrl(data.avatar_url || null);
        }
      } catch (err) {
        console.error("Error loading profile", err);
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [session]);

  const pickImage = async () => {
    // Request permission
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission Denied", "We need camera roll permissions to upload an avatar.");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
    });

    if (!result.canceled && result.assets[0]?.uri) {
      uploadAvatar(result.assets[0].uri);
    }
  };

  const uploadAvatar = async (uri: string) => {
    if (!session?.user?.id) return;

    setUpdating(true);
    try {
      // Fetch the file and get the blob
      const response = await fetch(uri);
      const blob = await response.blob();

      // Convert blob to ArrayBuffer
      const fileReader = new FileReader();
      const arrayBufferPromise = new Promise<ArrayBuffer>((resolve, reject) => {
        fileReader.onload = () => {
          resolve(fileReader.result as ArrayBuffer);
        };
        fileReader.onerror = reject;
      });
      fileReader.readAsArrayBuffer(blob);
      const arrayBuffer = await arrayBufferPromise;

      const fileExt = blob.type ? blob.type.split("/").pop() : uri.split(".").pop();
      const fileName = `${session.user.id}/avatar/${Date.now()}.${fileExt}`;

      const bucketName = process.env.EXPO_PUBLIC_SUPABASE_BUCKET || "BakiRx";

      // Upload to Supabase Storage
      const { error: uploadError } = await supabase.storage
        .from(bucketName)
        .upload(fileName, arrayBuffer, {
          contentType: blob.type,
          upsert: true,
        });

      if (uploadError) throw uploadError;

      // Get public URL
      const { data } = supabase.storage.from(bucketName).getPublicUrl(fileName);
      if (!data?.publicUrl) throw new Error("Could not retrieve public URL.");

      setAvatarUrl(data.publicUrl);
      Alert.alert("Success", "Avatar uploaded successfully.");
    } catch (err: any) {
      console.error(err);
      Alert.alert("Upload Failed", err.message || "Failed to upload avatar.");
    } finally {
      setUpdating(false);
    }
  };

  const handleSaveProfile = async () => {
    if (!session?.user?.id) return;
    if (!fullName.trim()) {
      Alert.alert("Validation", "Full name is required.");
      return;
    }

    setUpdating(true);
    try {
      // 1. Update profiles table
      const { error: dbError } = await supabase
        .from("profiles")
        .upsert({
          id: session.user.id,
          full_name: fullName.trim(),
          avatar_url: avatarUrl,
          updated_at: new Date().toISOString(),
        });

      if (dbError) throw dbError;

      // 2. Update Auth metadata
      const { error: authError } = await supabase.auth.updateUser({
        data: { full_name: fullName.trim(), avatar_url: avatarUrl },
      });

      if (authError) throw authError;

      Alert.alert("Success", "Profile updated successfully.");
      router.back();
    } catch (err: any) {
      console.error(err);
      Alert.alert("Error", err.message || "Failed to update profile.");
    } finally {
      setUpdating(false);
    }
  };

  const handleChangePassword = async () => {
    if (!newPassword) {
      Alert.alert("Validation", "Password cannot be empty.");
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert("Validation", "Passwords do not match.");
      return;
    }
    if (newPassword.length < 6) {
      Alert.alert("Validation", "Password must be at least 6 characters.");
      return;
    }

    setUpdating(true);
    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) throw error;

      Alert.alert("Success", "Password updated successfully.");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: any) {
      console.error(err);
      Alert.alert("Error", err.message || "Failed to change password.");
    } finally {
      setUpdating(false);
    }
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
    <ScrollView style={{flex: 1}} contentContainerStyle={styles.contentContainer}>
      <Text style={styles.title}>Edit Profile</Text>

      {/* Avatar Section */}
      <View style={styles.avatarSection}>
        <Image
          source={avatarUrl || "https://cdn.pixabay.com/photo/2015/10/05/22/37/blank-profile-picture-973460_1280.png"}
          style={styles.avatar}
        />
        <TouchableOpacity style={styles.avatarButton} onPress={pickImage} disabled={updating}>
          <Text style={styles.avatarButtonText}>{updating ? "Uploading..." : "Change Avatar"}</Text>
        </TouchableOpacity>
      </View>

      {/* Profile Details */}
      <View style={styles.card}>
        <Text style={styles.sectionHeader}>Personal Info</Text>

        <Text style={styles.label}>Full Name</Text>
        <TextInput
          style={styles.input}
          value={fullName}
          onChangeText={setFullName}
          placeholder="Enter full name"
        />

        <TouchableOpacity
          style={[styles.saveButton, updating && styles.disabledButton]}
          onPress={handleSaveProfile}
          disabled={updating}
        >
          <Text style={styles.saveButtonText}>{updating ? "Saving..." : "Save Profile Details"}</Text>
        </TouchableOpacity>
      </View>

      {/* Password Change */}
      <View style={styles.card}>
        <Text style={styles.sectionHeader}>Change Password</Text>

        <Text style={styles.label}>New Password</Text>
        <TextInput
          style={styles.input}
          value={newPassword}
          onChangeText={setNewPassword}
          placeholder="Min 6 characters"
          secureTextEntry
        />

        <Text style={styles.label}>Confirm Password</Text>
        <TextInput
          style={styles.input}
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          placeholder="Confirm new password"
          secureTextEntry
        />

        <TouchableOpacity
          style={[styles.passwordButton, updating && styles.disabledButton]}
          onPress={handleChangePassword}
          disabled={updating}
        >
          <Text style={styles.passwordButtonText}>{updating ? "Updating..." : "Update Password"}</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
        <Text style={styles.backText}>Cancel</Text>
      </TouchableOpacity>
    </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  contentContainer: {
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 20,
    textAlign: "center",
  },
  avatarSection: {
    alignItems: "center",
    marginBottom: 25,
  },
  avatar: {
    width: 120,
    height: 120,
    borderRadius: 60,
    marginBottom: 10,
    backgroundColor: "#ddd",
  },
  avatarButton: {
    backgroundColor: "#e0e0e0",
    paddingVertical: 8,
    paddingHorizontal: 15,
    borderRadius: 20,
  },
  avatarButtonText: {
    fontSize: 14,
    color: "#333",
    fontWeight: "600",
  },
  card: {
    backgroundColor: "#fff",
    padding: 20,
    borderRadius: 8,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  sectionHeader: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 15,
    color: "#1976d2",
  },
  label: {
    fontSize: 14,
    color: "#666",
    marginBottom: 5,
  },
  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    padding: 12,
    borderRadius: 5,
    fontSize: 16,
    marginBottom: 15,
  },
  saveButton: {
    backgroundColor: "#1976d2",
    padding: 15,
    borderRadius: 5,
    alignItems: "center",
    marginTop: 5,
  },
  saveButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
  passwordButton: {
    backgroundColor: "#43a047",
    padding: 15,
    borderRadius: 5,
    alignItems: "center",
    marginTop: 5,
  },
  passwordButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
  disabledButton: {
    opacity: 0.6,
  },
  backButton: {
    alignItems: "center",
    marginTop: 10,
    marginBottom: 30,
  },
  backText: {
    color: "#888",
    fontSize: 16,
    fontWeight: "600",
  },
});
