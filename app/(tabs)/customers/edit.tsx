import { SafeAreaView } from 'react-native-safe-area-context';
import { useState, useEffect } from "react";
import { View, Text, TextInput, Button, StyleSheet, Alert, ActivityIndicator } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { getCustomer, updateCustomer, deleteCustomer } from "@/database/sqlite/repositories/customers";
import { useAuth } from "@/hooks/useAuth";

export default function EditCustomerScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const db = useSQLiteContext();
  const { businessId } = useAuth();
  
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [saving, setSaving] = useState(false);
  const [syncStatus, setSyncStatus] = useState("created");

  useEffect(() => {
    if (!id || !businessId) return;
    getCustomer(db, id, businessId).then((customer) => {
      if (customer) {
        setName(customer.name);
        setPhone(customer.phone || "");
        setAddress(customer.address || "");
        setSyncStatus(customer.sync_status || "created");
      } else {
        Alert.alert("Error", "Customer not found");
        router.back();
      }
      setLoading(false);
    }).catch((error) => {
      console.error(error);
      Alert.alert("Error", "Failed to load customer");
      setLoading(false);
    });
  }, [db, id, businessId]);

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert("Validation", "Customer name is required.");
      return;
    }

    setSaving(true);
    try {
      await updateCustomer(db, id as string, {
        name: name.trim(),
        phone: phone.trim() || null,
        address: address.trim() || null,
      });
      router.back();
    } catch (error) {
      console.error("Failed to update customer:", error);
      Alert.alert("Error", "Could not update customer.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    Alert.alert(
      "Delete Customer",
      "Are you sure you want to delete this customer? This action cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Delete", 
          style: "destructive",
          onPress: async () => {
            setSaving(true);
            try {
              await deleteCustomer(db, id as string);
              // Pop back to the customer list, avoiding the details screen since it's deleted
              router.dismissAll();
              router.replace("/(tabs)/customers");
            } catch (error) {
              console.error(error);
              Alert.alert("Error", "Failed to delete customer");
              setSaving(false);
            }
          }
        }
      ]
    );
  };

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#0000ff" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.label}>Name *</Text>
      <TextInput
        style={[styles.input, syncStatus === 'synced' && styles.disabledInput]}
        value={name}
        onChangeText={setName}
        placeholder="Enter customer name"
        editable={syncStatus !== 'synced'}
      />

      <Text style={styles.label}>Phone</Text>
      <TextInput
        style={[styles.input, syncStatus === 'synced' && styles.disabledInput]}
        value={phone}
        onChangeText={setPhone}
        placeholder="Enter phone number"
        keyboardType="phone-pad"
        editable={syncStatus !== 'synced'}
      />

      <Text style={styles.label}>Address</Text>
      <TextInput
        style={[styles.input, styles.textArea, syncStatus === 'synced' && styles.disabledInput]}
        value={address}
        onChangeText={setAddress}
        placeholder="Enter address"
        multiline
        numberOfLines={3}
        editable={syncStatus !== 'synced'}
      />

      <View style={styles.actions}>
        <View style={{ flex: 1, marginRight: 10 }}>
          <Button title="Cancel" color="#888" onPress={() => router.back()} disabled={saving} />
        </View>
        <View style={{ flex: 1 }}>
          <Button 
            title={syncStatus === "synced" ? "Synced" : (saving ? "Saving..." : "Save")} 
            onPress={handleSave} 
            disabled={saving || syncStatus === "synced"} 
          />
        </View>
      </View>

      <View style={styles.deleteAction}>
        <Button 
          title={syncStatus === "synced" ? "Cannot Delete Synced Customer" : "Delete Customer"} 
          color="#d32f2f" 
          onPress={handleDelete} 
          disabled={saving || syncStatus === "synced"} 
        />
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
  },
  deleteAction: {
    marginTop: 30,
  },
  disabledInput: {
    backgroundColor: '#f0f0f0',
    color: '#999',
  }
});
