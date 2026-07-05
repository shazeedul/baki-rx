import { View, Text, Button } from "react-native";
import { router } from "expo-router";

export default function SalesScreen() {
  return (
    <View style={{ flex: 1, padding: 20 }}>
      <Text>Sales Ledger</Text>
      <Button title="Add Sale (Debit)" onPress={() => router.push('/(tabs)/sales/create')} />
    </View>
  );
}
