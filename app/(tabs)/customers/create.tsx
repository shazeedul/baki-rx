import { createCustomer } from "@/database/sqlite/repositories/customers";
import { useAuth } from "@/hooks/useAuth";
import { router } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useState } from "react";
import { Alert, Button, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from 'react-native-safe-area-context';

export default function CreateCustomerScreen() {
  const db = useSQLiteContext();
  const { session, businessId } = useAuth();

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert("Validation", "Customer name is required.");
      return;
    }

    setSaving(true);
    try {
      await createCustomer(db, {
        business_id: businessId || "default_business_id", // Fallback if businessId is not ready yet
        name: name.trim(),
        phone: phone.trim() || null,
        address: address.trim() || null,
        created_by: session?.user?.id || "unknown",
      });
      router.back();
    } catch (error) {
      console.error("Failed to create customer:", error);
      Alert.alert("Error", "Could not save customer.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.label}>Name *</Text>
      <TextInput
        style={styles.input}
        value={name}
        onChangeText={setName}
        placeholder="Enter customer name"
      />

      <Text style={styles.label}>Phone</Text>
      <TextInput
        style={styles.input}
        value={phone}
        onChangeText={setPhone}
        placeholder="Enter phone number"
        keyboardType="phone-pad"
      />

      <Text style={styles.label}>Address</Text>
      <TextInput
        style={[styles.input, styles.textArea]}
        value={address}
        onChangeText={setAddress}
        placeholder="Enter address"
        multiline
        numberOfLines={3}
      />

      <View style={styles.actions}>
        <View style={{ flex: 1, marginRight: 10 }}>
          <Button title="Cancel" color="#888" onPress={() => router.back()} disabled={saving} />
        </View>
        <View style={{ flex: 1 }}>
          <Button title={saving ? "Saving..." : "Save"} onPress={handleSave} disabled={saving} />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#fff',
  },
  label: {
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 5,
    marginTop: 10,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    padding: 12,
    borderRadius: 5,
    fontSize: 16,
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  actions: {
    flexDirection: 'row',
    marginTop: 30,
  }
});
