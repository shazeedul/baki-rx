import { useState } from "react";
import { View, Text, TextInput, Button, StyleSheet, Alert, Switch } from "react-native";
import { router } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { createCollection } from "../../../database/sqlite/repositories/collections";
import { useAuth } from "../../../hooks/useAuth";

export default function CreateCollectionScreen() {
  const db = useSQLiteContext();
  const { businessId } = useAuth();
  
  const [isWalkIn, setIsWalkIn] = useState(false);
  const [customerId, setCustomerId] = useState<string>("");
  const [amount, setAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("Cash");
  const [saving, setSaving] = useState(false);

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
        date: new Date().toISOString(),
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
    <View style={styles.container}>
      <View style={styles.walkInRow}>
        <Text style={styles.label}>Walk-in Customer?</Text>
        <Switch value={isWalkIn} onValueChange={setIsWalkIn} />
      </View>

      {!isWalkIn && (
        <View style={{ marginBottom: 15 }}>
          <Text style={styles.label}>Customer ID</Text>
          <TextInput 
             style={styles.input}
             value={customerId}
             onChangeText={setCustomerId}
             placeholder="Enter Customer ID"
          />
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
    </View>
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
  actions: {
    flexDirection: 'row',
    marginTop: 20,
  }
});
