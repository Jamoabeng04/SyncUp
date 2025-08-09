import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Image,
  SafeAreaView,
  ActivityIndicator,
  ScrollView,Alert
} from 'react-native';
import { MaterialIcons, Ionicons, Feather, FontAwesome, MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '@/contexts/AuthContext';
import axios from 'axios';
import { useRouter,useLocalSearchParams } from 'expo-router';
import * as SecureStore from 'expo-secure-store';

// Primary color from your previous designs
const PRIMARY_COLOR = '#6C63FF';
const LIGHT_PRIMARY = '#E6E4FF';

interface User {
    id: string;
    username: string;
    avatar?: string;
  }
  
  interface Message {
    id: string;
    user: {
      id: string | number;  // Can be string or number
      username: string;
      avatar?: string | null;
    };
    message: string;
    sent_at: string;
  }

const CommunityChatScreen = () => {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const flatListRef = useRef<FlatList>(null);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const [showMenu, setShowMenu] = useState(false);

  const {
    id,
    name = 'Community',
    member_count = '0',
    des = '',
    banner_image = ''
  } = useLocalSearchParams<{
    id: string;
    name?: string;
    member_count?: string;
    des?: string;
    banner_image?:string;
  }>();
  
  // Now create your community object with proper typing
  const community: {
    id: string;
    name: string;
    member_count: string;
    des: string;
    banner_image?:string;
  } = {
    id,
    name,
    member_count,
    des,
    banner_image
  };


  // Fetch messages
  const fetchMessages = async () => {
    try {
      const token = await SecureStore.getItemAsync('authToken');
      if (!token) {
        setError('Not authenticated');
        return;
      }
      
      const response = await axios.get(`http://192.168.0.184:8000/ComApi/communitychats/${id}/`, {
        headers: { 'Authorization': `Token ${token}` },
      });
  
      // Transform API data to match our frontend structure
      const formattedMessages = response.data.map((msg: any) => ({
        id: String(msg.id),
        user: {
          id: msg.user,  // The API returns user as ID (number)
          username: msg.user_username,
          avatar: msg.user_avatar || undefined
        },
        message: msg.message,
        sent_at: msg.sent_at
      })).reverse();
  
      setMessages(formattedMessages);
    } catch (error) {
      console.error('Error fetching messages:', error);
    } finally {
      setLoading(false);
    }
  };

  // Send message
  const sendMessage = async () => {
    if (!newMessage.trim() || !user) return;
    
    const tempId = Date.now().toString();
    try {
      // Create temporary message that matches both API and frontend structures
      const tempMessage: Message = {
        id: tempId,
        user: { 
          id: user.id, 
          username: user.username,
        //   avatar: user?.avatar || undefined
        },
        message: newMessage,
        sent_at: new Date().toISOString()
      };
      
      // Optimistic update
      setMessages(prev => [...prev, tempMessage]);
      setNewMessage('');
      
      // Scroll to bottom
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
  
      // Send to server
      const token = await SecureStore.getItemAsync('authToken');
      await axios.post(
        `http://192.168.0.184:8000/ComApi/sendcommunitychat/${id}/`, 
        { message: newMessage },
        { headers: { 'Authorization': `Token ${token}` } }
      );
  
      // Refresh messages
      fetchMessages();
    } catch (error) {
      console.error('Error sending message:', error);
      // Revert optimistic update
      setMessages(prev => prev.filter(msg => msg.id !== tempId));
      Alert.alert('Error', 'Failed to send message');
    }
  };

  useEffect(() => {
    fetchMessages();
    // Set up polling (replace with WebSockets later)
    const interval = setInterval(fetchMessages, 5000);
    return () => clearInterval(interval);
  }, []);

  const renderMessage = ({ item }: { item: Message }) => {
    // Convert both IDs to string for reliable comparison
    const isCurrentUser = String(item.user.id) === String(user?.id);
    const messageTime = new Date(item.sent_at).toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  
    // Safe defaults
    const username = item.user?.username || 'Unknown';
    const avatar = item.user?.avatar;
    const initial = username.charAt(0).toUpperCase();
  
    return (
      <View style={[
        styles.messageContainer,
        isCurrentUser ? styles.currentUserMessage : styles.otherUserMessage
      ]}>
        {!isCurrentUser && (
          <View style={styles.userInfo}>
            {avatar ? (
              <Image 
                source={{ uri: avatar }} 
                style={styles.avatar}
                onError={() => console.log('Avatar load failed')}
              />
            ) : (
              <View style={[styles.avatar, styles.avatarPlaceholder]}>
                <Text style={styles.avatarText}>{initial}</Text>
              </View>
            )}
            <Text style={styles.username}>{username}</Text>
          </View>
        )}
        <Text style={isCurrentUser ? styles.myMessageText : styles.otherMessageText}>
          {item.message}
        </Text>
        <Text style={styles.messageTime}>{messageTime}</Text>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Your existing header component goes here */}
        <View style={styles.header}>
            <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color="#1e40af" />
            </TouchableOpacity>
            
            <View style={styles.headerContent}>
            <Image source={{ uri: community?.banner_image }} style={styles.communityImage} />
            <View>
                <Text style={styles.communityName} numberOfLines={1}>{community?.name}</Text>
                <Text style={styles.communityStatus}>Online</Text>
            </View>
            </View>
            
            <View style={styles.headerActions}>
            <TouchableOpacity onPress={() => setShowMenu(!showMenu)}>
                <MaterialIcons name="more-vert" size={24} color="#1e40af" />
            </TouchableOpacity>
            
            {showMenu && (
                <View style={styles.dropdownMenu}>
                <TouchableOpacity style={styles.menuItem}>
                    <Text style={styles.menuText}>Community settings</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.menuItem}>
                    <Text style={styles.menuText}>Mute notifications</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.menuItem}>
                    <Text style={styles.menuText}>Leave community</Text>
                </TouchableOpacity>
                </View>
            )}
            </View>
        </View>
        <View style={styles.navContainer}>
            <ScrollView 
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.navButtonContainer}
            >
            
            <TouchableOpacity 
                style={styles.navButton && styles.navButtonActive }
                // onPress={() => router.push(`/Community/${id}/home`)}
            >
                <MaterialIcons name="description" size={20} color="#f3f4f6" />
                <Text style={styles.navButtonText && styles.navButtonTextActive}>Info</Text>
            </TouchableOpacity>

            <TouchableOpacity 
                style={styles.navButton}
                onPress={() => router.push({
                pathname: "/Community/[id]/comTasks",
                params: { 
                    id: community?.id.toString(),
                    name: community?.name,
                    member_count: community?.member_count.toString(),
                    banner_image: community?.banner_image || '',
                    des: community?.des || '',
                }
                })}
            >
                <MaterialIcons name="assignment" size={20} color="#1e40af" />
                <Text style={styles.navButtonText}>Tasks</Text>
            </TouchableOpacity>

            <TouchableOpacity 
                style={styles.navButton}
                onPress={() => router.push(`/Community/${id}/chat`)}
            >
                <MaterialIcons name="chat" size={20} color="#1e40af" />
                <Text style={styles.navButtonText}>Chat</Text>
            </TouchableOpacity>

            <TouchableOpacity 
                style={styles.navButton}
                onPress={() => router.push(`/Community/${id}/about`)}
            >
                <MaterialIcons name="info" size={20} color="#1e40af" />
                <Text style={styles.navButtonText}>About</Text>
            </TouchableOpacity>

            </ScrollView>
        </View>
      {/* Chat messages area */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={PRIMARY_COLOR} />
        </View>
      ) : (
        <FlatList
          ref={flatListRef}
          data={messages}
          renderItem={renderMessage}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.messagesContainer}
          inverted={false}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Input area */}
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 80 : 0}
      >
        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            value={newMessage}
            onChangeText={setNewMessage}
            placeholder="Type a message..."
            placeholderTextColor="#999"
            multiline
            onSubmitEditing={sendMessage}
          />
          <TouchableOpacity 
            style={styles.sendButton} 
            onPress={sendMessage}
            disabled={!newMessage.trim()}
          >
            <Ionicons 
              name="send" 
              size={24} 
              color={newMessage.trim() ? PRIMARY_COLOR : '#ccc'} 
            />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  headerContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 12,
  },
  communityImage: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 12,
  },
  communityName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  communityStatus: {
    fontSize: 12,
    color: '#6b7280',
  },
  headerActions: {
    position: 'relative',
  },
  dropdownMenu: {
    position: 'absolute',
    right: 0,
    top: 30,
    backgroundColor: 'white',
    borderRadius: 8,
    paddingVertical: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
    zIndex: 10,
    minWidth: 180,
  },
  menuItem: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  menuText: {
    fontSize: 14,
    color: '#111827',
  },
  navContainer: {
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
    backgroundColor: 'white',
  },
  navButtonContainer: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  navButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginRight: 12,
    borderRadius: 20,
    backgroundColor: '#f3f4f6',
  },
  navButtonActive: { 
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginRight: 12,
    borderRadius: 20,
    backgroundColor: '#1e40af',
    borderWidth: 1,
    borderColor: '#f3f4f6', // Blue border
  },
  navButtonText: {
    marginLeft: 8,
    fontSize: 14,
    fontWeight: '500',
    color: '#1e40af',
  },
  navButtonTextActive: { 
    marginLeft: 8,
    fontSize: 14,
    color: '#f3f4f6', 
    fontWeight: '700', 
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  messagesContainer: {
    padding: 16,
    paddingBottom: 80,
  },
  messageContainer: {
    maxWidth: '80%',
    padding: 12,
    borderRadius: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  currentUserMessage: {
    alignSelf: 'flex-end',
    backgroundColor: PRIMARY_COLOR,
    borderBottomRightRadius: 4,
  },
  otherUserMessage: {
    alignSelf: 'flex-start',
    backgroundColor: LIGHT_PRIMARY,
    borderBottomLeftRadius: 4,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  myMessageText: {
    color: 'white',
  },
  otherMessageText: {
    color: 'black',
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginRight: 8,
  },
  avatarPlaceholder: {
    backgroundColor: '#ddd',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontWeight: 'bold',
    color: '#555',
  },
  username: {
    fontWeight: '600',
    color: '#333',
    fontSize: 14,
  },
  messageText: {
    fontSize: 16,
    color: '#333',
    lineHeight: 22,
  },
  currentUserMessageText: {
    color: 'white',
  },
  messageTime: {
    fontSize: 12,
    color: '#666',
    alignSelf: 'flex-end',
    marginTop: 4,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    paddingBottom: Platform.OS === 'ios' ? 24 : 12,
    backgroundColor: 'white',
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  input: {
    flex: 1,
    minHeight: 48,
    maxHeight: 120,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#f0f0f0',
    borderRadius: 24,
    fontSize: 16,
    color: '#333',
  },
  sendButton: {
    marginLeft: 12,
    padding: 8,
  },
});

export default CommunityChatScreen;