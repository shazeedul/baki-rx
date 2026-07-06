import { useState, useCallback } from "react";
import { View, Text, Button, FlatList, StyleSheet, ActivityIndicator } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { getCollections } from "../../../database/sqlite/repositories/collections";
import { Collection } from "../../../types";

import { useAuth } from "../../../hooks/useAuth";

export default function CollectionsScreen() {
  const db = useSQLiteContext();
  const { businessId } = useAuth();
  const [collections, setCollections] = useState<Collection[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchCollections = useCallback(async () => {
    if (!businessId) return;
    setLoading(true);
    try {
      const data = await getCollections(db, businessId);
      setCollections(data);
    } catch (error) {
      console.error("Failed to load collections", error);
    } finally {
      setLoading(false);
    }
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      fetchCollections();
    }, [fetchCollections])
  );

  const renderItem = ({ item }: { item: Collection }) => (
    <View style={styles.card}>
      <View style={styles.cardLeft}>
        <Text style={styles.date}>{new Date(item.date).toLocaleDateString()}</Text>
        <Text style={styles.desc}>{item.payment_method || 'Payment'}</Text>
        {item.customer_id ? (
           <Text style={styles.customerId}>Customer ID: {item.customer_id}</Text>
        ) : (
           <Text style={styles.walkIn}>Walk-in Customer</Text>
        )}
      </View>
      <View style={styles.cardRight}>
        <Text style={styles.amount}>৳{item.amount.toFixed(2)}</Text>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Collections (Credits)</Text>
        <Button title="Add Payment" onPress={() => router.push('/(tabs)/collections/create')} />
      </View>
      
      {loading ? (
        <ActivityIndicator size="large" color="#0000ff" style={{ marginTop: 20 }} />
      ) : (
        <FlatList
          data={collections}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          ListEmptyComponent={<Text style={styles.empty}>No collections recorded yet.</Text>}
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
    color: '#43a047',
    marginTop: 4,
    fontWeight: 'bold',
  },
  cardRight: {
    alignItems: 'flex-end',
  },
  amount: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#43a047',
  },
  empty: {
    textAlign: 'center',
    marginTop: 40,
    fontSize: 16,
    color: '#888',
  }
});
