import { createCollection } from "@/database/sqlite/repositories/collections";
import { getCustomers } from "@/database/sqlite/repositories/customers";
import { useAuth } from "@/hooks/useAuth";
import { Customer } from "@/types";
import { router } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useEffect, useState } from "react";
import { Alert, Button, StyleSheet, Switch, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Dropdown } from 'react-native-element-dropdown';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function CreateCollectionScreen() {
  const db = useSQLiteContext();
  const { businessId } = useAuth();

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [isWalkIn, setIsWalkIn] = useState(false);
  const [customerId, setCustomerId] = useState<string>("");
  const [amount, setAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("Cash");
  const [saving, setSaving] = useState(false);
  const [dropdownSearch, setDropdownSearch] = useState("");

  useEffect(() => {
    if (!businessId) return;
    getCustomers(db, businessId).then(setCustomers).catch(console.error);
  }, [db, businessId]);

  const handleSave = async () => {
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      Alert.alert("Validation", "Please enter a valid amount.");
      return;
    }
    if (!isWalkIn && !customerId) {
      Alert.alert("Validation", "Please enter a customer ID or switch to Walk-in.");
      return;
    }

    setSaving(true);
    try {
      await createCollection(db, {
        business_id: businessId || "default_business_id",
        customer_id: isWalkIn ? null : customerId,
        amount: numAmount,
        payment_method: paymentMethod.trim() || null,
        collection_date: new Date().toISOString(),
      });
      router.back();
    } catch (error) {
      console.error("Failed to record collection:", error);
      Alert.alert("Error", "Could not record payment.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.walkInRow}>
        <Text style={styles.label}>Walk-in Customer?</Text>
        <Switch value={isWalkIn} onValueChange={setIsWalkIn} />
      </View>

      {!isWalkIn && (
        <View style={{ marginBottom: 15 }}>
          <Text style={styles.label}>Select Customer</Text>
          <View style={styles.dropdownContainer}>
            <Dropdown
              style={styles.dropdown}
              data={customers.map(c => ({ label: `${c.name} ${c.phone ? `(${c.phone})` : ''}`, value: c.id }))}
              search
              searchPlaceholder="Search customer..."
              labelField="label"
              valueField="value"
              placeholder="Select Customer"
              value={customerId}
              onChange={item => setCustomerId(item.value)}
              renderInputSearch={(onSearch) => (
                <View style={styles.dropdownSearchWrapper}>
                  <TextInput
                    style={styles.dropdownSearchInput}
                    placeholder="Search customer..."
                    value={dropdownSearch}
                    onChangeText={(text) => {
                      setDropdownSearch(text);
                      onSearch(text);
                    }}
                  />
                  {dropdownSearch.length > 0 && (
                    <TouchableOpacity onPress={() => { setDropdownSearch(''); onSearch(''); }} style={styles.clearButton}>
                      <Text style={styles.clearButtonText}>✕</Text>
                    </TouchableOpacity>
                  )}
                </View>
              )}
            />
          </View>
        </View>
      )}

      <Text style={styles.label}>Amount Paid (৳) *</Text>
      <TextInput
        style={styles.input}
        value={amount}
        onChangeText={setAmount}
        placeholder="0.00"
        keyboardType="decimal-pad"
      />

      <Text style={styles.label}>Payment Method</Text>
      <TextInput
        style={styles.input}
        value={paymentMethod}
        onChangeText={setPaymentMethod}
        placeholder="e.g. Cash, bKash"
      />

      <View style={styles.actions}>
        <View style={{ flex: 1, marginRight: 10 }}>
          <Button title="Cancel" color="#888" onPress={() => router.back()} disabled={saving} />
        </View>
        <View style={{ flex: 1 }}>
          <Button title={saving ? "Saving..." : "Save Payment"} onPress={handleSave} disabled={saving} />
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
  walkInRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    marginTop: 10,
  },
  label: {
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 5,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    padding: 12,
    borderRadius: 5,
    fontSize: 16,
    marginBottom: 15,
  },
  dropdownContainer: {
    marginBottom: 15,
  },
  dropdown: {
    height: 50,
    borderColor: '#ccc',
    borderWidth: 1,
    borderRadius: 5,
    paddingHorizontal: 12,
  },
  dropdownSearchWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#ccc',
    paddingHorizontal: 10,
    margin: 10,
    borderRadius: 5,
    backgroundColor: '#f9f9f9',
  },
  dropdownSearchInput: {
    flex: 1,
    height: 40,
    fontSize: 16,
  },
  clearButton: {
    padding: 10,
  },
  clearButtonText: {
    color: '#888',
    fontSize: 16,
    fontWeight: 'bold',
  },
  actions: {
    flexDirection: 'row',
    marginTop: 20,
  }
});
