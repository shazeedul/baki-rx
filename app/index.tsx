import { useAuth } from "@/hooks/useAuth";
import { Redirect } from "expo-router";
import { Text, View } from "react-native";

export default function Index() {
  const { session, businessId, isLoading } = useAuth();

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <Text>Loading...</Text>
      </View>
    );
  }

  if (!session) {
    return <Redirect href="/(auth)/login" />;
  }

  if (!businessId) {
    return <Redirect href="/(auth)/switcher" />;
  }

  return <Redirect href="/(tabs)/dashboard" />;
}
