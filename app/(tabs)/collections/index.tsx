import { getCollections } from "@/database/sqlite/repositories/collections";
import { getCustomers } from "@/database/sqlite/repositories/customers";
import { useAuth } from "@/hooks/useAuth";
import { Collection } from "@/types";
import { router, Stack, useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import { ActivityIndicator, Button, FlatList, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from 'react-native-safe-area-context';

export default function CollectionsScreen() {
  const db = useSQLiteContext();
  const { businessId } = useAuth();
  const [collections, setCollections] = useState<Collection[]>([]);
  const [customers, setCustomers] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  const fetchCollections = useCallback(async () => {
    if (!businessId) return;
    setLoading(true);
    try {
      const data = await getCollections(db, businessId);
      const custData = await getCustomers(db, businessId);

      const custMap: Record<string, string> = {};
      custData.forEach(c => custMap[c.id] = c.name);

      setCustomers(custMap);
      setCollections(data);
    } catch (error) {
      console.error("Failed to load collections", error);
    } finally {
      setLoading(false);
    }
  }, [db, businessId]);

  useFocusEffect(
    useCallback(() => {
      fetchCollections();
    }, [fetchCollections])
  );

  const renderItem = ({ item }: { item: Collection }) => (
    <View style={styles.card}>
      <View style={styles.cardLeft}>
        <Text style={styles.date}>{new Date(item.collection_date).toLocaleDateString()}</Text>
        <Text style={styles.customerName}>
          {item.customer_id ? (customers[item.customer_id] || 'Unknown Customer') : 'Walk-in Customer'}
        </Text>
      </View>
      <View style={styles.cardRight}>
        <Text style={styles.amount}>৳{item.amount.toFixed(2)}</Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen options={{
        title: 'Collection list',
        headerRight: () => (
          <View style={{ paddingRight: 15 }}>
            <Button title="Add Collection" onPress={() => router.push('/(tabs)/collections/create')} />
          </View>
        ),
      }} />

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
    </SafeAreaView>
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
    fontSize: 14,
    color: '#555',
    marginTop: 4,
  },
  customerName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1976d2',
    marginTop: 4,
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
