import { Redirect } from "expo-router";

export default function Index() {
  // TODO: Check auth state to determine redirect
  const isAuthenticated = false; // Mock for now
  
  if (isAuthenticated) {
    return <Redirect href="/(tabs)/dashboard" />;
  } else {
    return <Redirect href="/(auth)/login" />;
  }
}
