import { createCollection } from "@/database/sqlite/repositories/collections";
import { getCustomers } from "@/database/sqlite/repositories/customers";
import { createSale } from "@/database/sqlite/repositories/sales";
import { useAuth } from "@/hooks/useAuth";
import { Customer } from "@/types";
import { router } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useEffect, useState } from "react";
import { Alert, Button, StyleSheet, Switch, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Dropdown } from 'react-native-element-dropdown';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function CreateSaleScreen() {
  const db = useSQLiteContext();
  const { businessId } = useAuth();

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [isWalkIn, setIsWalkIn] = useState(false);
  const [customerId, setCustomerId] = useState<string>("");
  const [amount, setAmount] = useState("");
  const [paidAmount, setPaidAmount] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [dropdownSearch, setDropdownSearch] = useState("");

  useEffect(() => {
    if (!businessId) return;
    getCustomers(db, businessId).then(setCustomers).catch(console.error);
  }, [db, businessId]);

  const handleSave = async () => {
    const numAmount = parseFloat(amount);
    const numPaid = parseFloat(paidAmount || "0");

    if (isNaN(numAmount) || numAmount <= 0) {
      Alert.alert("Validation", "Please enter a valid amount.");
      return;
    }
    if (isNaN(numPaid) || numPaid < 0) {
      Alert.alert("Validation", "Please enter a valid paid amount.");
      return;
    }
    if (!isWalkIn && !customerId) {
      Alert.alert("Validation", "Please select a customer or switch to Walk-in.");
      return;
    }

    setSaving(true);
    try {
      // 1. Create the Sale (Debit)
      await createSale(db, {
        business_id: businessId || "default_business_id",
        customer_id: isWalkIn ? null : customerId,
        amount: numAmount,
        description: description.trim() || null,
        sale_date: new Date().toISOString(),
      });

      // 2. Create the Collection (Credit) if they paid something
      if (numPaid > 0) {
        await createCollection(db, {
          business_id: businessId || "default_business_id",
          customer_id: isWalkIn ? null : customerId,
          amount: numPaid,
          payment_method: "Cash", // Default to Cash for quick entry
          collection_date: new Date().toISOString(),
        });
      }

      router.back();
    } catch (error) {
      console.error("Failed to record sale:", error);
      Alert.alert("Error", "Could not record sale.");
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

      <Text style={styles.label}>Total Bill Amount (৳) *</Text>
      <TextInput
        style={styles.input}
        value={amount}
        onChangeText={setAmount}
        placeholder="0.00"
        keyboardType="decimal-pad"
      />

      <Text style={styles.label}>Paid Amount (৳)</Text>
      <TextInput
        style={styles.input}
        value={paidAmount}
        onChangeText={setPaidAmount}
        placeholder="0.00"
        keyboardType="decimal-pad"
      />

      {parseFloat(amount || "0") > 0 && (
        <View style={styles.dueContainer}>
          <Text style={styles.dueLabel}>Due Amount:</Text>
          <Text style={[styles.dueValue, (parseFloat(amount || "0") - parseFloat(paidAmount || "0")) > 0 ? styles.duePositive : styles.dueZero]}>
            ৳ {(parseFloat(amount || "0") - parseFloat(paidAmount || "0")).toFixed(2)}
          </Text>
        </View>
      )}

      <Text style={styles.label}>Description</Text>
      <TextInput
        style={styles.input}
        value={description}
        onChangeText={setDescription}
        placeholder="e.g. Paracetamol"
      />

      <View style={styles.actions}>
        <View style={{ flex: 1, marginRight: 10 }}>
          <Button title="Cancel" color="#888" onPress={() => router.back()} disabled={saving} />
        </View>
        <View style={{ flex: 1 }}>
          <Button title={saving ? "Saving..." : "Save Debit"} onPress={handleSave} disabled={saving} />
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
  },
  dueContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#f1f8e9',
    padding: 15,
    borderRadius: 8,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#c5e1a5',
  },
  dueLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#33691e',
  },
  dueValue: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  duePositive: {
    color: '#d32f2f',
  },
  dueZero: {
    color: '#33691e',
  }
});
