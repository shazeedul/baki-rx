import { View, Text, Button } from "react-native";

export default function SyncScreen() {
  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
      <Text>Sync Status</Text>
      <Button title="Trigger Manual Sync" onPress={() => console.log("Syncing...")} />
    </View>
  );
}
