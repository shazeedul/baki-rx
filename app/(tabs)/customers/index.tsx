import { View, Text, Button } from "react-native";
import { router } from "expo-router";

export default function CustomersScreen() {
  return (
    <View style={{ flex: 1, padding: 20 }}>
      <Text>Customers List</Text>
      <Button title="Add Customer" onPress={() => router.push('/(tabs)/customers/create')} />
    </View>
  );
}
