import { Tabs } from "expo-router";

export default function TabsLayout() {
  return (
    <Tabs>
      <Tabs.Screen name="dashboard/index" options={{ title: 'Dashboard' }} />
      <Tabs.Screen name="customers" options={{ title: 'Customers', headerShown: false }} />
      <Tabs.Screen name="sales" options={{ title: 'Sales', headerShown: false }} />
      <Tabs.Screen name="collections" options={{ title: 'Collections', headerShown: false }} />
      <Tabs.Screen name="reports/index" options={{ title: 'Reports' }} />
      <Tabs.Screen name="sync/index" options={{ title: 'Sync' }} />
    </Tabs>
  );
}
