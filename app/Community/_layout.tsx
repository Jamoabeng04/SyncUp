import { Stack } from 'expo-router';

export default function CommunityLayout() {
  return (
    <Stack>
      <Stack.Screen 
        name="[id]/home" 
        options={{  headerShown: false }} 
      />
      <Stack.Screen 
        name="[id]/addComTask" 
        options={{  headerShown: false }} 
      />
      <Stack.Screen 
        name="[id]/comTasks" 
        options={{  headerShown: false }} 
      />
      <Stack.Screen 
        name="[id]/comChats" 
        options={{  headerShown: false }} 
      />
      <Stack.Screen 
        name="allComs" 
        options={{  headerShown: false }} 
      />
      <Stack.Screen 
        name="addCom" 
        options={{  headerShown: false }} 
      />
    </Stack>
  );
}