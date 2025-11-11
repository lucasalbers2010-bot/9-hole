import { Stack } from 'expo-router';

export default function DebugLayout() {
  return (
    <Stack>
      <Stack.Screen name="TestBoard" options={{ headerShown: false }} />
    </Stack>
  );
}
