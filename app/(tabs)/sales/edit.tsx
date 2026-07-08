import { getCustomers } from "@/database/sqlite/repositories/customers";
import { deleteSale, getSale, updateSale } from "@/database/sqlite/repositories/sales";
import { useAuth } from "@/hooks/useAuth";
import { Customer } from "@/types";
import { router, useLocalSearchParams } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, Button, StyleSheet, Switch, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Dropdown } from 'react-native-element-dropdown';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function EditSaleScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const db = useSQLiteContext();
  const { businessId } = useAuth();

  const [loading, setLoading] = useState(true);
  const [customers, setCustomers] = useState<Customer[]>([]);

  const [isWalkIn, setIsWalkIn] = useState(false);
  const [customerId, setCustomerId] = useState<string>("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [dropdownSearch, setDropdownSearch] = useState("");
  const [syncStatus, setSyncStatus] = useState("created");

  useEffect(() => {
    if (!businessId) return;
    getCustomers(db, businessId).then(setCustomers).catch(console.error);
  }, [db, businessId]);

  useEffect(() => {
    if (!id || !businessId) return;
    getSale(db, id, businessId).then((sale) => {
      if (sale) {
        setAmount(sale.amount.toString());
        setDescription(sale.description || "");
        if (sale.customer_id) {
          setCustomerId(sale.customer_id);
          setIsWalkIn(false);
        } else {
          setIsWalkIn(true);
        }
        setSyncStatus(sale.sync_status || "created");
      } else {
        Alert.alert("Error", "Sale not found");
        router.back();
      }
      setLoading(false);
    }).catch((error) => {
      console.error(error);
      Alert.alert("Error", "Failed to load sale");
      setLoading(false);
    });
  }, [db, id, businessId]);

  const handleSave = async () => {
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      Alert.alert("Validation", "Please enter a valid amount.");
      return;
    }
    if (!isWalkIn && !customerId) {
      Alert.alert("Validation", "Please select a customer or switch to Walk-in.");
      return;
    }

    setSaving(true);
    try {
      await updateSale(db, id as string, {
        customer_id: isWalkIn ? null : customerId,
        amount: numAmount,
        description: description.trim() || null,
      });
      router.back();
    } catch (error) {
      console.error("Failed to update sale:", error);
      Alert.alert("Error", "Could not update sale.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    Alert.alert(
      "Delete Sale",
      "Are you sure you want to delete this debit entry?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            setSaving(true);
            try {
              await deleteSale(db, id as string);
              router.back();
            } catch (error) {
              console.error(error);
              Alert.alert("Error", "Failed to delete sale");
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
      <View style={styles.walkInRow}>
        <Text style={styles.label}>Walk-in Customer?</Text>
        <Switch value={isWalkIn} onValueChange={setIsWalkIn} disabled={syncStatus === 'synced'} />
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
              disable={syncStatus === 'synced'}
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

      <Text style={styles.label}>Amount (৳) *</Text>
      <TextInput
        style={[styles.input, syncStatus === 'synced' && styles.disabledInput]}
        value={amount}
        onChangeText={setAmount}
        placeholder="0.00"
        keyboardType="decimal-pad"
        editable={syncStatus !== 'synced'}
      />

      <Text style={styles.label}>Description</Text>
      <TextInput
        style={[styles.input, syncStatus === 'synced' && styles.disabledInput]}
        value={description}
        onChangeText={setDescription}
        placeholder="e.g. Paracetamol"
        editable={syncStatus !== 'synced'}
      />

      <View style={styles.actions}>
        <View style={{ flex: 1, marginRight: 10 }}>
          <Button title="Cancel" color="#888" onPress={() => router.back()} disabled={saving} />
        </View>
        <View style={{ flex: 1 }}>
          <Button 
            title={syncStatus === "synced" ? "Synced" : (saving ? "Saving..." : "Save Changes")} 
            onPress={handleSave} 
            disabled={saving || syncStatus === "synced"} 
          />
        </View>
      </View>

      <View style={styles.deleteAction}>
        <Button 
          title={syncStatus === "synced" ? "Cannot Delete Synced Sale" : "Delete Debit"} 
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
  deleteAction: {
    marginTop: 30,
  },
  disabledInput: {
    backgroundColor: '#f0f0f0',
    color: '#999',
  }
});
