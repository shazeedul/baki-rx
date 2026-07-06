import { Redirect } from "expo-router";
import { useAuth } from "../hooks/useAuth";
import { View, Text } from "react-native";

export default function Index() {
  const { session, businessId, availableBusinesses, isLoading } = useAuth();
  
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

  if (availableBusinesses.length === 0) {
    return <Redirect href="/(auth)/onboarding" />;
  }

  if (!businessId) {
    return <Redirect href="/(auth)/switcher" />;
  }

  return <Redirect href="/(tabs)/dashboard" />;
}
