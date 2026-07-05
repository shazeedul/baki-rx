import { View, Text, Button } from "react-native";
import { router } from "expo-router";

export default function CollectionsScreen() {
  return (
    <View style={{ flex: 1, padding: 20 }}>
      <Text>Collections Ledger</Text>
      <Button title="Add Payment (Credit)" onPress={() => router.push('/(tabs)/collections/create')} />
    </View>
  );
}
