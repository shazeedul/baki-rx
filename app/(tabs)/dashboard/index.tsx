import { useAuth } from "@/hooks/useAuth";
import { router, useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";

import { SafeAreaView } from 'react-native-safe-area-context';

export default function DashboardScreen() {
  const db = useSQLiteContext();
  const { businessId } = useAuth();
  const [todaySales, setTodaySales] = useState(0);
  const [todayCollections, setTodayCollections] = useState(0);
  const [topCustomers, setTopCustomers] = useState<{ id: string, name: string, balance: number }[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const fetchDashboardData = useCallback(async () => {
    if (!businessId) return;
    try {
      const today = new Date().toISOString().split('T')[0];

      const salesRes = await db.getFirstAsync<{ total: number }>(
        `SELECT SUM(amount) as total FROM sales WHERE sale_date >= ? AND business_id = ? AND deleted_at IS NULL`,
        [today, businessId]
      );
      setTodaySales(salesRes?.total || 0);

      const collRes = await db.getFirstAsync<{ total: number }>(
        `SELECT SUM(amount) as total FROM collections WHERE collection_date >= ? AND business_id = ? AND deleted_at IS NULL`,
        [today, businessId]
      );
      setTodayCollections(collRes?.total || 0);

      const top = await db.getAllAsync<{ id: string, name: string, balance: number }>(`
        SELECT 
          c.id, c.name,
          COALESCE((SELECT SUM(amount) FROM sales s WHERE s.customer_id = c.id AND s.business_id = c.business_id AND s.deleted_at IS NULL), 0) -
          COALESCE((SELECT SUM(amount) FROM collections col WHERE col.customer_id = c.id AND col.business_id = c.business_id AND col.deleted_at IS NULL), 0) as balance
        FROM customers c
        WHERE c.business_id = ? AND c.deleted_at IS NULL
        ORDER BY balance DESC
        LIMIT 5
      `, [businessId]);
      setTopCustomers(top.filter(c => c.balance > 0));
    } catch (error) {
      console.error(error);
    }
  }, [db, businessId]);

  useFocusEffect(
    useCallback(() => {
      fetchDashboardData();
    }, [fetchDashboardData])
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchDashboardData();
    setRefreshing(false);
  }, [fetchDashboardData]);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={{ flex: 1 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Today&apos;s Totals</Text>
          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>Sales</Text>
              <Text style={[styles.statValue, { color: '#e53935' }]}>৳{todaySales.toFixed(2)}</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>Collections</Text>
              <Text style={[styles.statValue, { color: '#43a047' }]}>৳{todayCollections.toFixed(2)}</Text>
            </View>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Top Outstanding Baki</Text>
          {topCustomers.length === 0 ? (
            <Text style={styles.empty}>No outstanding balances.</Text>
          ) : (
            topCustomers.map(c => (
              <TouchableOpacity
                key={c.id}
                style={styles.customerRow}
                onPress={() => router.push({ pathname: "/(tabs)/customers/details", params: { id: c.id } })}
              >
                <Text style={styles.customerName}>{c.name}</Text>
                <Text style={styles.customerBalance}>৳{c.balance.toFixed(2)}</Text>
              </TouchableOpacity>
            ))
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Sync Status</Text>
          <Text style={{ marginTop: 10 }}>Last synced: Pending (Not synced yet)</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    padding: 10,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statBox: {
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 14,
    color: '#666',
  },
  statValue: {
    fontSize: 22,
    fontWeight: 'bold',
    marginTop: 5,
  },
  customerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  customerName: {
    fontSize: 16,
  },
  customerBalance: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#e53935',
  },
  empty: {
    color: '#888',
    fontStyle: 'italic',
  }
});
