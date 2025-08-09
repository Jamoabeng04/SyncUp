import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import * as Device from 'expo-device';
import * as SecureStore from 'expo-secure-store';
import Constants from 'expo-constants';

// Configure notification handling
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
    sound: 'default', 
    priority: Notifications.AndroidNotificationPriority.MAX
  }),
});

export async function setupNotifications(userId: string) {
  // 1. Check if physical device
  if (!Device.isDevice) {
    console.warn('Notifications only work on physical devices');
    return;
  }

  // 2. Check current permission status
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  // 3. Request permission if not determined
  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync({
      ios: {
        allowAlert: true,
        allowBadge: true,
        allowSound: true,
        allowDisplayInCarPlay: true,
      },
    });
    finalStatus = status;
  }

  // 4. If permission granted, register device
  if (finalStatus === 'granted') {
    const token = (await Notifications.getExpoPushTokenAsync({
        projectId: Constants.expoConfig?.extra?.eas.projectId
      })).data;
    await registerDevice(token, userId);
    return true;
  }
  
  return false;
}

export async function configureAlarmNotifications() {
  // For Android - create a high priority channel
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('alarm', {
      name: 'Alarm notifications',
      importance: Notifications.AndroidImportance.MAX,
      sound: 'default', 
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#FF231F7C',
    });
  }

  // For iOS - request critical alerts permission
  if (Platform.OS === 'ios') {
    await Notifications.requestPermissionsAsync({
      ios: {
        allowAlert: true,
        allowBadge: true,
        allowSound: true,
        allowDisplayInCarPlay: true,
        allowCriticalAlerts: true, // This is key for alarm-like behavior
      },
    });
  }
}

// Call this when your app starts
configureAlarmNotifications();

async function registerDevice(token: string, userId: string) {
    try {
      const authToken = await SecureStore.getItemAsync('authToken');
      console.log('Sending registration with:', {
        user_id: userId,
        expo_push_token: token,
        device_type: Device.osName,
      });
      
      const response = await fetch('http://192.168.0.184:8000/taskApi/register_device/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Token ${authToken}`,
        },
        body: JSON.stringify({
          user_id: userId,
          expo_push_token: token,
          device_type: Device.osName,
          os_version: Device.osVersion ,
        }),
      });
  
      console.log('Response status:', response.status);
      console.log('Response text:', await response.text());
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
    } catch (error) {
      console.error('Device registration failed:', error);
    }
  }