import { useState, useCallback } from "react";
import { View, Text, Button, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { getCustomersWithBalances } from "../../../services/baki";

type CustomerWithBalance = {
  id: string;
  name: string;
  phone: string | null;
  balance: number;
};

export default function CustomersScreen() {
  const db = useSQLiteContext();
  const [customers, setCustomers] = useState<CustomerWithBalance[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchCustomers = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getCustomersWithBalances(db);
      setCustomers(data as CustomerWithBalance[]);
    } catch (error) {
      console.error("Failed to load customers", error);
    } finally {
      setLoading(false);
    }
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      fetchCustomers();
    }, [fetchCustomers])
  );

  const renderItem = ({ item }: { item: CustomerWithBalance }) => (
    <TouchableOpacity 
      style={styles.customerCard}
      onPress={() => router.push({ pathname: "/(tabs)/customers/details", params: { id: item.id } })}
    >
      <View>
        <Text style={styles.name}>{item.name}</Text>
        {item.phone && <Text style={styles.phone}>{item.phone}</Text>}
      </View>
      <View>
        <Text style={[styles.balance, { color: item.balance > 0 ? '#e53935' : '#43a047' }]}>
          {item.balance > 0 ? \`Due: ৳\${item.balance.toFixed(2)}\` : \`Adv: ৳\${Math.abs(item.balance).toFixed(2)}\`}
        </Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Customers</Text>
        <Button title="Add New" onPress={() => router.push('/(tabs)/customers/create')} />
      </View>
      
      {loading ? (
        <ActivityIndicator size="large" color="#0000ff" style={{ marginTop: 20 }} />
      ) : (
        <FlatList
          data={customers}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          ListEmptyComponent={<Text style={styles.empty}>No customers found.</Text>}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  list: {
    padding: 15,
  },
  customerCard: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  name: {
    fontSize: 18,
    fontWeight: '600',
  },
  phone: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  balance: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  empty: {
    textAlign: 'center',
    marginTop: 40,
    fontSize: 16,
    color: '#888',
  }
});
