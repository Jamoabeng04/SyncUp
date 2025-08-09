import React, { useState ,useContext,createContext} from 'react';
import { 
  View, 
  Text, 
  Image, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity, 
  TextInput,
  SafeAreaView, Dimensions,Alert,
  RefreshControl,
  FlatList
} from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialIcons, Ionicons, Feather, FontAwesome, MaterialCommunityIcons } from '@expo/vector-icons';
import { TabView, SceneMap, TabBar } from 'react-native-tab-view';
import { useEffect , useCallback} from 'react';
import { useLocalSearchParams } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import axios from 'axios';
import { useAuth } from '@/contexts/AuthContext';


type Post = {
  id: string;
  topic: string;
  author:string;
  content: string;
  is_pinned: boolean;
  is_announcement: boolean;
  created_at: string;
  updated_at?: string;
  like_count?: number;
  comment_count?: number;
};

type Community = {
  id: string;  // Changed from string to number
  creator: string;
  name: string;
  description: string;
  banner_image: string;  // Changed from bannerImage
  profile_image: string;
  created_at: string;
  updated_at: string;
  is_verified: boolean;  // Changed from verified
  category: string;
  website: string;
  rules: string;
  member_count:number;
  is_member?: boolean;
};

export default function  CommunityIndexScreen() {
    const { id } = useLocalSearchParams<{ id: string}>();
    const [posts, setPost] = useState<Post[]>([]);
    const [community, setCommunity] = useState<Community | null>(null);
    const [error, setError] = useState<string | null>(null);
    const { user } = useAuth();
    const [refreshing, setRefreshing] = useState(false);
    const [showMenu, setShowMenu] = useState(false);
    const router = useRouter();

    const fetchPost = useCallback(async (isRefreshing = false) => {
      // console.log(id)
        try {
            const token = await SecureStore.getItemAsync('authToken'); // Moved inside fetchTasks
            if (isRefreshing) setRefreshing(true);
            if (!token) {
                setError('Not authenticated');
                return;
            }
            const response = await axios.get<{com: Community, posts: Post[],is_member: boolean}>(`http://192.168.0.184:8000/ComApi/comPosts/${id}/`, {
            headers: {
                'Authorization': `Token ${token}`,
            },}
            );
    
            setPost(response.data.posts  || []);
            setCommunity(response.data.com)
            setError(null);
        } catch (error) {
        console.error('Failed to fetch posts:', error);
        setError('Failed to fetch Posts. Please try again.'); 
        setRefreshing(false); 
        }finally {
            if (isRefreshing) setRefreshing(false);
          }
    }, [id]);

    useEffect(() => {
        if (user) fetchPost();
    },[user]);

    const onRefresh = () => {
        setRefreshing(true);
        fetchPost(); // Will automatically set refreshing to false when done
        setRefreshing(false);
    };

    const renderPostItem = ({item}:{item:Post}) => {
        return (
            <View style={[styles.postCard, item.is_pinned && styles.pinnedPost]}>
              {item.is_pinned && (
                <View style={styles.pinnedBadge}>
                  <MaterialIcons name="push-pin" size={16} color="#1e40af" />
                  <Text style={styles.pinnedText}>Pinned</Text>
                </View>
              )}
              
              <View style={styles.postHeader}>
                <Image source={{ uri: item.author}} style={styles.postAvatar} />
                <View style={styles.postAuthorInfo}>
                  <Text style={styles.postAuthorName}>{item.author}</Text>
                  <Text style={styles.postTime}>{item.created_at}</Text>
                </View>
              </View>
              
              <Text style={styles.postTopic}>{item.topic}</Text>
              <Text style={styles.postContent}>{item.content}</Text>
              
              <View style={styles.postActions}>
                <TouchableOpacity style={styles.actionButton}>
                  <MaterialCommunityIcons name="heart-outline" size={20} color="#6b7280" />
                  <Text style={styles.actionText}>Like</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.actionButton}>
                  <MaterialCommunityIcons name="comment-outline" size={20} color="#6b7280" />
                  <Text style={styles.actionText}>Comment</Text>
                </TouchableOpacity>
              </View>
            </View>
          );
    };

    return(
        <SafeAreaView style={styles.container}>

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

                {community?.is_member ? (
                  <TouchableOpacity 
                    style={styles.navButton}
                    onPress={() => router.push({
                      pathname: "/Community/[id]/comTasks",
                      params: { 
                        id: community?.id.toString()|| id,
                        name: community?.name,
                        member_count: community?.member_count.toString(),
                        banner_image: community?.banner_image || '',
                        des: community?.description || '',
                      }
                    })}
                  >
                    <MaterialIcons name="assignment" size={20} color="#1e40af" />
                    <Text style={styles.navButtonText}>Tasks</Text>
                  </TouchableOpacity>
                ):(null)}

                <TouchableOpacity 
                  style={styles.navButton}
                  onPress={() => router.push(`/Community/${id}/comChats`)}
                >
                  <MaterialIcons name="chat" size={20} color="#1e40af" />
                  <Text style={styles.navButtonText}>Chat</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  style={styles.navButton}
                  onPress={() => router.push(`/Community/${id}/comChats`)}
                >
                  <MaterialIcons name="info" size={20} color="#1e40af" />
                  <Text style={styles.navButtonText}>About</Text>
                </TouchableOpacity>

              </ScrollView>
            </View>


            <View style={{ flex: 1 }}>
                <ScrollView style={styles.tabContent}>
                  {/* Welcome Header */}
                  <View style={styles.welcomeHeader}>
                    <Image 
                        source={{ uri: community?.banner_image }} 
                        style={styles.communityHeaderImage}
                    />
                    <Text style={styles.welcomeTitle}>Welcome to {community?.name}</Text>
                    <Text style={styles.welcomeSubtitle}>{community?.description}</Text>
                  </View>
                  {posts.some(post => post.is_pinned) && (
                    <View style={styles.section}>
                      <Text style={styles.sectionTitle}>Pinned Posts</Text>
                      <ScrollView 
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.pinnedPostsContainer}
                      >
                        {posts
                          .filter(post => post.is_pinned)
                          .map(post => (
                            <View key={post.id} style={styles.pinnedPostWrapper}>
                              {renderPostItem({item: post})}
                            </View>
                          ))
                        }
                      </ScrollView>
                    </View>
                  )}
                  <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Community Posts</Text>
                    <FlatList
                      data={posts.filter(post => !post.is_pinned)}
                      renderItem={renderPostItem}
                      keyExtractor={item => item.id.toString()}
                      scrollEnabled={false} 
                      ItemSeparatorComponent={() => <View style={{ height: 16 }} />}
                    />
                  </View>
                </ScrollView>
                <TouchableOpacity 
                  style={styles.addTaskButton} 
                  onPress={() => router.push({
                    pathname: "/Community/[id]/addComTask",
                    params: { 
                      id: community?.id.toString() || id,
                      name: community?.name,
                      member_count: community?.member_count.toString(),
                      banner_image: community?.banner_image || '',
                      des: community?.description || '',
                    }
                  })}
                >
                  <Feather name="plus" size={50} color="white" />
                </TouchableOpacity>
            </View> 
        </SafeAreaView>
    );
};
const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: '#fff',
      paddingTop:30,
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
    tabView: {
      flex: 1,
    },
    
    tabContent: {
      flex: 1,
      padding: 16,
    },
    pinnedPostsContainer: {
      paddingHorizontal: 16,
      paddingBottom: 8,
    },
    pinnedPostWrapper: {
      width: 300, // Fixed width for each pinned post card
      marginRight: 16,
    },
    sectionTitle: {
      fontSize: 16,
      fontWeight: '700',
      color: '#111827',
      marginHorizontal: 16,
      marginBottom: 12,
    },
    section: {
      marginBottom: 24,
    },
    addTaskButton: {
        position: 'absolute',
        right: 24,
        bottom: 24,
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: '#1e40af',
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 4,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
    },
  //   sectionTitle: {
  //     fontSize: 16,
  //     fontWeight: '600',
  //     color: '#111827',
  //     marginBottom: 12,
  //   },
    sectionText: {
      fontSize: 14,
      color: '#4b5563',
      lineHeight: 22,
    },
  
  
  
    welcomeHeader: {
      alignItems: 'center',
      padding: 20,
      paddingBottom: 10,
      borderBottomWidth: 1,
      borderBottomColor: '#f3f4f6',
    },
    communityHeaderImage: {
      width: 80,
      height: 80,
      borderRadius: 40,
      marginBottom: 16,
    },
    welcomeTitle: {
      fontSize: 22,
      fontWeight: '800',
      color: '#111827',
      marginBottom: 8,
      textAlign: 'center',
    },
    welcomeSubtitle: {
      fontSize: 15,
      color: '#6b7280',
      textAlign: 'center',
      lineHeight: 22,
    },
    postCard: {
      backgroundColor: 'white',
      borderRadius: 12,
      padding: 16,
      marginHorizontal: 16,
      marginBottom: 16,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.05,
      shadowRadius: 4,
      elevation: 2,
    },
    pinnedPost: {
      borderLeftWidth: 4,
      borderLeftColor: '#1e40af',
      marginTop: 8,
    },
    pinnedBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 8,
    },
    pinnedText: {
      color: '#1e40af',
      fontSize: 12,
      fontWeight: '600',
      marginLeft: 4,
    },
    postHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 12,
    },
    postAvatar: {
      width: 40,
      height: 40,
      borderRadius: 20,
      marginRight: 12,
    },
    postAuthorInfo: {
      flex: 1,
    },
    postAuthorName: {
      fontSize: 15,
      fontWeight: '600',
      color: '#111827',
    },
    postTime: {
      fontSize: 12,
      color: '#9ca3af',
      marginTop: 2,
    },
    postTopic: {
      fontSize: 18,
      fontWeight: '700',
      color: '#111827',
      marginBottom: 8,
    },
    postContent: {
      fontSize: 15,
      color: '#4b5563',
      lineHeight: 22,
      marginBottom: 12,
    },
    postActions: {
      flexDirection: 'row',
      borderTopWidth: 1,
      borderTopColor: '#f3f4f6',
      paddingTop: 12,
      marginTop: 8,
    },
    actionButton: {
      flexDirection: 'row',
      alignItems: 'center',
      marginRight: 24,
    },
    actionText: {
      fontSize: 14,
      color: '#6b7280',
      marginLeft: 6,
    },
});