import { SafeAreaView } from 'react-native-safe-area-context';
import { useState, useCallback } from "react";
import { View, Text, StyleSheet, ActivityIndicator, ScrollView } from "react-native";
import { useSQLiteContext } from "expo-sqlite";
import { useFocusEffect } from "expo-router";
import { useAuth } from "@/hooks/useAuth";

export default function ReportsScreen() {
  const db = useSQLiteContext();
  const { businessId } = useAuth();
  const [loading, setLoading] = useState(true);
  const [totalBaki, setTotalBaki] = useState(0);
  const [allTimeSales, setAllTimeSales] = useState(0);
  const [allTimeCollections, setAllTimeCollections] = useState(0);

  const fetchReports = useCallback(async () => {
    if (!businessId) return;
    setLoading(true);
    try {
      const salesRes = await db.getFirstAsync<{ total: number }>(`SELECT SUM(amount) as total FROM sales WHERE business_id = ? AND deleted_at IS NULL`, [businessId]);
      const collRes = await db.getFirstAsync<{ total: number }>(`SELECT SUM(amount) as total FROM collections WHERE business_id = ? AND deleted_at IS NULL`, [businessId]);
      
      const salesTotal = salesRes?.total || 0;
      const collTotal = collRes?.total || 0;
      
      setAllTimeSales(salesTotal);
      setAllTimeCollections(collTotal);
      setTotalBaki(salesTotal - collTotal);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  }, [db, businessId]);

  useFocusEffect(
    useCallback(() => {
      fetchReports();
    }, [fetchReports])
  );

  return (
    <SafeAreaView style={styles.container}>
    <ScrollView style={{flex: 1}}>
      <View style={styles.header}>
        <Text style={styles.title}>Aggregate Reports</Text>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#43a047" style={{ marginTop: 50 }} />
      ) : (
        <View style={styles.content}>
          <View style={[styles.card, { backgroundColor: totalBaki > 0 ? '#ffebee' : '#e8f5e9' }]}>
            <Text style={styles.cardTitle}>Total Outstanding Baki (Market Due)</Text>
            <Text style={[styles.cardValue, { color: totalBaki > 0 ? '#c62828' : '#2e7d32' }]}>
              ৳{totalBaki.toFixed(2)}
            </Text>
            <Text style={styles.cardSub}>
              {totalBaki > 0 ? 'Total amount customers owe you' : 'Total net advance'}
            </Text>
          </View>

          <View style={styles.row}>
            <View style={[styles.halfCard, { marginRight: 10 }]}>
              <Text style={styles.halfCardTitle}>All-Time Sales</Text>
              <Text style={[styles.halfCardValue, { color: '#c62828' }]}>৳{allTimeSales.toFixed(2)}</Text>
            </View>
            <View style={styles.halfCard}>
              <Text style={styles.halfCardTitle}>All-Time Collections</Text>
              <Text style={[styles.halfCardValue, { color: '#2e7d32' }]}>৳{allTimeCollections.toFixed(2)}</Text>
            </View>
          </View>
        </View>
      )}
    </ScrollView>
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
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  content: {
    padding: 15,
  },
  card: {
    padding: 25,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardTitle: {
    fontSize: 16,
    color: '#555',
    marginBottom: 10,
    fontWeight: '600',
  },
  cardValue: {
    fontSize: 36,
    fontWeight: 'bold',
  },
  cardSub: {
    fontSize: 12,
    color: '#666',
    marginTop: 5,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  halfCard: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  halfCardTitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
    textAlign: 'center',
  },
  halfCardValue: {
    fontSize: 20,
    fontWeight: 'bold',
  }
});
