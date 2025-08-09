import { Stack } from 'expo-router';

export default function TasksLayout() {
  return (
    <Stack>
      <Stack.Screen 
        name="[id]" 
        options={{
          headerShown: false,
          headerLeft: () => null,  // Explicitly remove back button
          headerTitle: () => null, // Remove title completely
          headerTransparent: true, // Optional: makes header invisible
        }}
      />
      <Stack.Screen 
        name="category/[cat]" 
        options={{
          headerShown: false,
          headerLeft: () => null,  // Explicitly remove back button
          headerTitle: () => null, // Remove title completely
          headerTransparent: true, // Optional: makes header invisible
        }}
      />
      <Stack.Screen 
        name="addTask" 
        options={{ title: 'Add Task', headerShown: false }} 
      />
      <Stack.Screen 
        name="category/categoryList" 
        options={{ title: 'Categories', headerShown: false}} 
      />
    </Stack>
  );
}