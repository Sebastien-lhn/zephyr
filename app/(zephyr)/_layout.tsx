import { Stack } from "expo-router";

export default function ZephyrLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="photo" options={{ presentation: "modal" }} />
    </Stack>
  );
}
