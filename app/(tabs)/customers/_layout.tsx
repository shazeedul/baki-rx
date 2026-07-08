import { Stack, router } from 'expo-router';
import { Button, View } from 'react-native';

export default function CustomersLayout() {
  return (
    <Stack>
      <Stack.Screen
        name="index"
        options={{
          title: 'Customer List',
          headerRight: () => (
            <View style={{ paddingRight: 15 }}>
              <Button title="Add New" onPress={() => router.push('/(tabs)/customers/create')} />
            </View>
          )
        }}
      />
    </Stack>
  );
}
