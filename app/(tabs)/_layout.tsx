import { Tabs, router } from "expo-router";
import { Home, Users, ShoppingCart, Banknote, BarChart, RefreshCw, User } from 'lucide-react-native';
import { TouchableOpacity } from 'react-native';

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ tabBarActiveTintColor: '#1976d2' }}>
      <Tabs.Screen 
        name="dashboard/index" 
        options={{ 
          title: 'Dashboard',
          tabBarIcon: ({ color, size }) => <Home color={color} size={size} />,
          headerRight: () => (
            <TouchableOpacity 
              onPress={() => router.push('/profile')} 
              style={{ marginRight: 15 }}
            >
              <User color="#1976d2" size={24} />
            </TouchableOpacity>
          )
        }} 
      />
      <Tabs.Screen 
        name="customers" 
        options={{ 
          title: 'Customers', 
          headerShown: false,
          tabBarIcon: ({ color, size }) => <Users color={color} size={size} />
        }} 
      />
      <Tabs.Screen 
        name="sales" 
        options={{ 
          title: 'Sales', 
          headerShown: false,
          tabBarIcon: ({ color, size }) => <ShoppingCart color={color} size={size} />
        }} 
      />
      <Tabs.Screen 
        name="collections" 
        options={{ 
          title: 'Collections', 
          headerShown: false,
          tabBarIcon: ({ color, size }) => <Banknote color={color} size={size} />
        }} 
      />
      <Tabs.Screen 
        name="reports/index" 
        options={{ 
          title: 'Reports',
          tabBarIcon: ({ color, size }) => <BarChart color={color} size={size} />
        }} 
      />
      <Tabs.Screen 
        name="sync/index" 
        options={{ 
          title: 'Sync',
          tabBarIcon: ({ color, size }) => <RefreshCw color={color} size={size} />
        }} 
      />
    </Tabs>
  );
}
