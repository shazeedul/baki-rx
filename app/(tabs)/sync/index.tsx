import { useState, useCallback } from "react";
import { View, Text, Button, StyleSheet, ActivityIndicator, Alert } from "react-native";
import { useSQLiteContext } from "expo-sqlite";
import { useFocusEffect } from "expo-router";
import { triggerSync } from "../../../sync/sync-manager";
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

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Data Synchronization</Text>
      
      <View style={styles.card}>
        <Text style={styles.label}>Pending Changes to Upload:</Text>
        <Text style={styles.count}>{pendingCount}</Text>
      </View>

      <View style={styles.actionContainer}>
        {syncing ? (
          <ActivityIndicator size="large" color="#43a047" />
        ) : (
          <Button title="Sync Now" onPress={handleSync} disabled={pendingCount === 0} />
        )}
      </View>
      
      <Text style={styles.info}>
        Syncing will pull the latest data from the cloud and upload your offline changes.
      </Text>
    </View>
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
    height: 50,
    width: '100%',
    marginBottom: 20,
  },
  info: {
    textAlign: 'center',
    color: '#888',
    paddingHorizontal: 20,
  }
});
