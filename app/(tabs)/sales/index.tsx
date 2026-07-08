import { router, useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import { ActivityIndicator, Button, FlatList, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { getSales } from "../../../database/sqlite/repositories/sales";
import { Sale } from "../../../types";

import { useAuth } from "../../../hooks/useAuth";

export default function SalesScreen() {
  const db = useSQLiteContext();
  const { businessId } = useAuth();
  const [sales, setSales] = useState<Sale[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchSales = useCallback(async () => {
    if (!businessId) return;
    setLoading(true);
    try {
      const data = await getSales(db, businessId);
      setSales(data);
    } catch (error) {
      console.error("Failed to load sales", error);
    } finally {
      setLoading(false);
    }
  }, [db, businessId]);

  useFocusEffect(
    useCallback(() => {
      fetchSales();
    }, [fetchSales])
  );

  const renderItem = ({ item }: { item: Sale }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => router.push(`/(tabs)/sales/edit?id=${item.id}`)}
    >
      <View style={styles.cardLeft}>
        <Text style={styles.date}>{new Date(item.date).toLocaleDateString()}</Text>
        <Text style={styles.desc}>{item.description || 'Sale'}</Text>
        {item.customer_id ? (
          <Text style={styles.customerId}>Customer ID: {item.customer_id}</Text>
        ) : (
          <Text style={styles.walkIn}>Walk-in Customer</Text>
        )}
      </View>
      <View style={styles.cardRight}>
        <Text style={styles.amount}>৳{item.amount.toFixed(2)}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Sales (Debits)</Text>
        <Button title="Add Sale" onPress={() => router.push('/(tabs)/sales/create')} />
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#0000ff" style={{ marginTop: 20 }} />
      ) : (
        <FlatList
          data={sales}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          ListEmptyComponent={<Text style={styles.empty}>No sales recorded yet.</Text>}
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
    fontSize: 20,
    fontWeight: 'bold',
  },
  list: {
    padding: 15,
  },
  card: {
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
  cardLeft: {
    flex: 1,
  },
  date: {
    fontSize: 12,
    color: '#888',
  },
  desc: {
    fontSize: 16,
    fontWeight: '600',
    marginTop: 4,
  },
  customerId: {
    fontSize: 12,
    color: '#555',
    marginTop: 4,
  },
  walkIn: {
    fontSize: 12,
    color: '#e53935',
    marginTop: 4,
    fontWeight: 'bold',
  },
  cardRight: {
    alignItems: 'flex-end',
  },
  amount: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#e53935',
  },
  empty: {
    textAlign: 'center',
    marginTop: 40,
    fontSize: 16,
    color: '#888',
  }
});
