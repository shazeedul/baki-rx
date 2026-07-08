import { BusinessMembership, useAuth } from '@/hooks/useAuth';
import { router } from 'expo-router';
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function BusinessSwitcherScreen() {
  const { availableBusinesses, switchBusiness, businessId, signOut } = useAuth();

  const handleSelect = async (id: string) => {
    await switchBusiness(id);
    router.replace('/(tabs)/dashboard');
  };

  const renderItem = ({ item }: { item: BusinessMembership }) => {
    const isActive = item.business_id === businessId;
    return (
      <TouchableOpacity
        style={[styles.card, isActive && styles.activeCard]}
        onPress={() => handleSelect(item.business_id)}
      >
        <View>
          <Text style={styles.businessName}>{item.businesses?.name || 'Unnamed Business'}</Text>
          <Text style={styles.roleText}>Role: {item.role}</Text>
        </View>
        {isActive && <Text style={styles.activeBadge}>Active</Text>}
      </TouchableOpacity>
    );
  };

  if (availableBusinesses.length === 0) {
    return (
      <SafeAreaView style={styles.container}>
        <Text style={styles.title}>Access Denied</Text>
        <Text style={styles.subtitle}>You don&apos;t have access to any business. Please contact the administrator.</Text>
        <TouchableOpacity
          style={styles.logoutButton}
          onPress={async () => {
            await signOut();
            router.replace('/');
          }}
        >
          <Text style={styles.logoutText}>Log Out</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>Select a Business</Text>
      <Text style={styles.subtitle}>You are a member of multiple businesses. Choose one to continue.</Text>

      <FlatList
        data={availableBusinesses}
        keyExtractor={item => item.business_id}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    padding: 20,
    paddingTop: 60,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    marginBottom: 20,
  },
  list: {
    paddingBottom: 20,
  },
  card: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 8,
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  activeCard: {
    borderColor: '#43a047',
    backgroundColor: '#e8f5e9',
  },
  businessName: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  roleText: {
    fontSize: 14,
    color: '#555',
  },
  activeBadge: {
    color: '#43a047',
    fontWeight: 'bold',
    fontSize: 14,
  },
  logoutButton: {
    backgroundColor: '#d32f2f',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 20,
  },
  logoutText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  }
});
