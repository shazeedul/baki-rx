import { View, Text, Button } from "react-native";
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
