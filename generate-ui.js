const fs = require('fs');
const path = require('path');

const files = {
  'app/_layout.tsx': `import { Stack } from "expo-router";

export default function RootLayout() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="(auth)" options={{ headerShown: false }} />
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
    </Stack>
  );
}
`,
  'app/index.tsx': `import { Redirect } from "expo-router";

export default function Index() {
  // TODO: Check auth state to determine redirect
  const isAuthenticated = false; // Mock for now
  
  if (isAuthenticated) {
    return <Redirect href="/(tabs)/dashboard" />;
  } else {
    return <Redirect href="/(auth)/login" />;
  }
}
`,
  'app/(auth)/login.tsx': `import { View, Text, Button } from "react-native";
import { router } from "expo-router";

export default function LoginScreen() {
  const handleLogin = () => {
    // Perform login
    router.replace("/(tabs)/dashboard");
  };

  return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
      <Text>Login to BakiRx</Text>
      <Button title="Login" onPress={handleLogin} />
    </View>
  );
}
`,
  'app/(tabs)/_layout.tsx': `import { Tabs } from "expo-router";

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
`,
  'app/(tabs)/dashboard/index.tsx': `import { View, Text } from "react-native";

export default function DashboardScreen() {
  return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
      <Text>Dashboard</Text>
      <Text>Today's totals, top outstanding balances, sync status.</Text>
    </View>
  );
}
`,
  'app/(tabs)/customers/_layout.tsx': `import { Stack } from 'expo-router';

export default function CustomersLayout() {
  return <Stack />;
}
`,
  'app/(tabs)/customers/index.tsx': `import { View, Text, Button } from "react-native";
import { router } from "expo-router";

export default function CustomersScreen() {
  return (
    <View style={{ flex: 1, padding: 20 }}>
      <Text>Customers List</Text>
      <Button title="Add Customer" onPress={() => router.push('/(tabs)/customers/create')} />
    </View>
  );
}
`,
  'app/(tabs)/customers/create.tsx': `import { View, Text } from "react-native";

export default function CreateCustomerScreen() {
  return (
    <View style={{ flex: 1, padding: 20 }}>
      <Text>Create Customer Form</Text>
    </View>
  );
}
`,
  'app/(tabs)/customers/edit.tsx': `import { View, Text } from "react-native";

export default function EditCustomerScreen() {
  return (
    <View style={{ flex: 1, padding: 20 }}>
      <Text>Edit Customer Form</Text>
    </View>
  );
}
`,
  'app/(tabs)/customers/details.tsx': `import { View, Text } from "react-native";

export default function CustomerDetailsScreen() {
  return (
    <View style={{ flex: 1, padding: 20 }}>
      <Text>Customer Details Ledger</Text>
    </View>
  );
}
`,
  'app/(tabs)/sales/_layout.tsx': `import { Stack } from 'expo-router';

export default function SalesLayout() {
  return <Stack />;
}
`,
  'app/(tabs)/sales/index.tsx': `import { View, Text, Button } from "react-native";
import { router } from "expo-router";

export default function SalesScreen() {
  return (
    <View style={{ flex: 1, padding: 20 }}>
      <Text>Sales Ledger</Text>
      <Button title="Add Sale (Debit)" onPress={() => router.push('/(tabs)/sales/create')} />
    </View>
  );
}
`,
  'app/(tabs)/sales/create.tsx': `import { View, Text } from "react-native";

export default function CreateSaleScreen() {
  return (
    <View style={{ flex: 1, padding: 20 }}>
      <Text>Create Sale Form</Text>
    </View>
  );
}
`,
  'app/(tabs)/sales/edit.tsx': `import { View, Text } from "react-native";

export default function EditSaleScreen() {
  return (
    <View style={{ flex: 1, padding: 20 }}>
      <Text>Edit Sale Form</Text>
    </View>
  );
}
`,
  'app/(tabs)/collections/_layout.tsx': `import { Stack } from 'expo-router';

export default function CollectionsLayout() {
  return <Stack />;
}
`,
  'app/(tabs)/collections/index.tsx': `import { View, Text, Button } from "react-native";
import { router } from "expo-router";

export default function CollectionsScreen() {
  return (
    <View style={{ flex: 1, padding: 20 }}>
      <Text>Collections Ledger</Text>
      <Button title="Add Payment (Credit)" onPress={() => router.push('/(tabs)/collections/create')} />
    </View>
  );
}
`,
  'app/(tabs)/collections/create.tsx': `import { View, Text } from "react-native";

export default function CreateCollectionScreen() {
  return (
    <View style={{ flex: 1, padding: 20 }}>
      <Text>Create Payment Form</Text>
    </View>
  );
}
`,
  'app/(tabs)/reports/index.tsx': `import { View, Text } from "react-native";

export default function ReportsScreen() {
  return (
    <View style={{ flex: 1, padding: 20 }}>
      <Text>Aggregate Reports</Text>
    </View>
  );
}
`,
  'app/(tabs)/sync/index.tsx': `import { View, Text, Button } from "react-native";

export default function SyncScreen() {
  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
      <Text>Sync Status</Text>
      <Button title="Trigger Manual Sync" onPress={() => console.log("Syncing...")} />
    </View>
  );
}
`
};

for (const [filePath, content] of Object.entries(files)) {
  const fullPath = path.join(__dirname, filePath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, content);
  console.log('Created:', filePath);
}
