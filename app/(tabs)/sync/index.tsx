import { useState, useCallback } from "react";
import { View, Text, Button, StyleSheet, ActivityIndicator, Alert, ScrollView } from "react-native";
import { useSQLiteContext } from "expo-sqlite";
import { useFocusEffect } from "expo-router";
import { triggerSync, triggerPull } from "../../../sync/sync-manager";
import { getPendingWrites } from "../../../sync/queue";

export default function SyncScreen() {
  const db = useSQLiteContext();
  const [syncing, setSyncing] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);

  const fetchPending = useCallback(async () => {
    const pending = await getPendingWrites(db);
    setPendingCount(pending.customers.length + pending.sales.length + pending.collections.length);
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      fetchPending();
    }, [fetchPending])
  );

  const handleSync = async () => {
    setSyncing(true);
    const { success, error } = await triggerSync(db);
    setSyncing(false);
    
    if (success) {
      Alert.alert("Sync Complete", "Successfully synchronized with cloud.");
      fetchPending(); // Refresh queue count (should be 0)
    } else {
      Alert.alert("Sync Failed", error || "An unknown error occurred.");
    }
  };

  const handleSpecificPull = async (table: string, title: string) => {
    setSyncing(true);
    const { success, error } = await triggerPull(db, [table]);
    setSyncing(false);

    if (success) {
      Alert.alert("Pull Complete", `Successfully pulled latest ${title} from cloud.`);
      fetchPending(); // Refresh state if any
    } else {
      Alert.alert("Pull Failed", error || `Could not pull ${title}.`);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Data Synchronization</Text>
      
      <View style={styles.card}>
        <Text style={styles.label}>Pending Changes to Upload:</Text>
        <Text style={styles.count}>{pendingCount}</Text>
      </View>

      <View style={styles.actionContainer}>
        {syncing ? (
          <ActivityIndicator size="large" color="#43a047" />
        ) : (
          <View style={{ width: '100%' }}>
            <View style={{ marginBottom: 15 }}>
              <Button title="Full Sync (Push & Pull)" onPress={handleSync} color="#1976d2" />
            </View>
            <Text style={styles.sectionTitle}>Specific Cloud Pulls</Text>
            <View style={styles.specificActions}>
              <View style={styles.specificBtn}><Button title="Pull Customers" onPress={() => handleSpecificPull('customers', 'Customers')} color="#555" /></View>
              <View style={styles.specificBtn}><Button title="Pull Sales" onPress={() => handleSpecificPull('sales', 'Sales')} color="#555" /></View>
              <View style={styles.specificBtn}><Button title="Pull Collections" onPress={() => handleSpecificPull('collections', 'Collections')} color="#555" /></View>
            </View>
          </View>
        )}
      </View>
      
      <Text style={styles.info}>
        Full Sync will pull latest data from the cloud and upload your offline changes.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#f5f5f5',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 40,
  },
  card: {
    backgroundColor: '#fff',
    padding: 30,
    borderRadius: 10,
    alignItems: 'center',
    width: '100%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
    marginBottom: 30,
  },
  label: {
    fontSize: 18,
    color: '#666',
  },
  count: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#e53935',
    marginTop: 10,
  },
  actionContainer: {
    width: '100%',
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginTop: 20,
    marginBottom: 10,
    textAlign: 'center',
    color: '#333'
  },
  specificActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
  },
  specificBtn: {
    width: '31%',
    marginBottom: 10,
  },
  info: {
    textAlign: 'center',
    color: '#888',
    paddingHorizontal: 20,
    marginTop: 20,
  }
});
