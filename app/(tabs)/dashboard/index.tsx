import { View, Text } from "react-native";

export default function DashboardScreen() {
  return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
      <Text>Dashboard</Text>
      <Text>Today's totals, top outstanding balances, sync status.</Text>
    </View>
  );
}
