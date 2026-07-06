import { Stack, router } from 'expo-router';
import { Button } from 'react-native';

export default function CustomersLayout() {
  return (
    <Stack>
      <Stack.Screen 
        name="index" 
        options={{ 
          title: 'Customer List',
          headerRight: () => (
            <Button title="Add New" onPress={() => router.push('/(tabs)/customers/create')} />
          )
        }} 
      />
    </Stack>
  );
}
