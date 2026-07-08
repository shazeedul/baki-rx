import { getCustomer } from "@/database/sqlite/repositories/customers";
import { useAuth } from "@/hooks/useAuth";
import { calculateCustomerBalance, getCustomerLedger, LedgerEntry } from "@/services/baki";
import { Customer } from "@/types";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import { ActivityIndicator, FlatList, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from 'react-native-safe-area-context';

export default function CustomerDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const db = useSQLiteContext();
  const { businessId } = useAuth();

  const [customer, setCustomer] = useState<Customer | null>(null);
  const [ledger, setLedger] = useState<LedgerEntry[]>([]);
  const [balance, setBalance] = useState<number>(0);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    if (!id || !businessId) return;
    setLoading(true);
    try {
      const c = await getCustomer(db, id, businessId);
      setCustomer(c);

      const b = await calculateCustomerBalance(db, id, businessId);
      setBalance(b);

      const l = await getCustomerLedger(db, id, businessId);
      setLedger(l);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [db, id, businessId]);

  // Reload data when screen is focused
  useFocusEffect(
    useCallback(() => {
      fetchData();
    }, [fetchData])
  );

  const renderItem = ({ item }: { item: LedgerEntry }) => {
    const isDebit = item.type === 'sale';
    return (
      <View style={styles.ledgerRow}>
        <View style={styles.ledgerLeft}>
          <Text style={styles.ledgerDate}>{new Date(item.date).toLocaleDateString()}</Text>
          <Text style={styles.ledgerDesc}>{isDebit ? item.description || 'Sale' : item.payment_method || 'Payment'}</Text>
        </View>
        <View style={styles.ledgerRight}>
          <Text style={[styles.ledgerAmount, { color: isDebit ? '#e53935' : '#43a047' }]}>
            {isDebit ? '-' : '+'} ৳{item.amount.toFixed(2)}
          </Text>
        </View>
      </View>
    );
  };

  if (loading) {
    return <ActivityIndicator size="large" style={{ marginTop: 50 }} />;
  }

  if (!customer) {
    return <Text style={styles.errorText}>Customer not found</Text>;
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.name}>{customer.name}</Text>
        <Text style={styles.phone}>{customer.phone || 'No phone'}</Text>
        <Text style={[styles.balance, { color: balance > 0 ? '#e53935' : '#43a047' }]}>
          {balance > 0 ? `Current Baki: ৳${balance.toFixed(2)}` : `Advance: ৳${Math.abs(balance).toFixed(2)}`}
        </Text>
        <TouchableOpacity
          style={styles.editButton}
          onPress={() => router.push(`/(tabs)/customers/edit?id=${customer.id}`)}
        >
          <Text style={styles.editButtonText}>Edit Customer</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.sectionTitle}>Ledger</Text>
      <FlatList
        data={ledger}
        keyExtractor={item => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<Text style={styles.empty}>No transactions yet.</Text>}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    padding: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    alignItems: 'center',
  },
  name: {
    fontSize: 22,
    fontWeight: 'bold',
  },
  phone: {
    fontSize: 16,
    color: '#666',
    marginTop: 5,
  },
  balance: {
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 10,
  },
  editButton: {
    marginTop: 15,
    paddingVertical: 8,
    paddingHorizontal: 20,
    backgroundColor: '#1976d2',
    borderRadius: 5,
  },
  editButtonText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    padding: 15,
  },
  list: {
    paddingHorizontal: 15,
    paddingBottom: 20,
  },
  ledgerRow: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  ledgerLeft: {
    flex: 1,
  },
  ledgerDate: {
    fontSize: 12,
    color: '#888',
  },
  ledgerDesc: {
    fontSize: 16,
    marginTop: 4,
  },
  ledgerRight: {
    alignItems: 'flex-end',
  },
  ledgerAmount: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  errorText: {
    textAlign: 'center',
    marginTop: 50,
    fontSize: 18,
    color: 'red',
  },
  empty: {
    textAlign: 'center',
    color: '#888',
    marginTop: 20,
  }
});
