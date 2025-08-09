import React, { useEffect, } from 'react';
import { setupNotifications } from '../services/notificationService';
import * as SecureStore from 'expo-secure-store';
import {Alert} from 'react-native'

const NotificationSetup = ({ userId }: { userId: string }) => {
  useEffect(() => {
    const initNotifications = async () => {
      // Check if we've asked before
      const hasAsked = await SecureStore.getItemAsync('hasAskedForNotifications');
      
      if (!hasAsked)  {
        // Show explanation before requesting
        Alert.alert(
          'Enable Notifications',
          'Get reminders when your tasks are due. You can change this anytime in settings.',
          [
            {
              text: 'Not Now',
              onPress: () => SecureStore.setItemAsync('hasAskedForNotifications', 'true'),
              style: 'cancel',
            },
            {
              text: 'Enable', 
              onPress: async () => {
                try {
                  const success = await setupNotifications(userId);
                  if (success) {
                    await SecureStore.setItemAsync('hasAskedForNotifications', 'true');
                  } else {
                    Alert.alert("Permission Denied", "You can enable notifications later in settings");
                  }
                } catch (error) {
                  console.error("Notification setup failed:", error);
                  Alert.alert("Error", "Failed to enable notifications");
                }
              } 
            },
          ]
        );
      } else {
        // Silent check for existing users
        await setupNotifications(userId);
      }
    };

    initNotifications();
  }, [userId]);

  return null; // No UI needed
};

export default NotificationSetup;