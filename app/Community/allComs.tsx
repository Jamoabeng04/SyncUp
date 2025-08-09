import React, { useState } from 'react';
import { SafeAreaView, Alert,ScrollView, View, Text, TextInput, TouchableOpacity, Image, StyleSheet, Dimensions ,RefreshControl,} from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialIcons, FontAwesome, Ionicons, AntDesign,MaterialCommunityIcons } from '@expo/vector-icons';
import { useEffect , useCallback} from 'react';
import * as SecureStore from 'expo-secure-store';
import { useAuth } from '@/contexts/AuthContext';
import axios from 'axios';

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
  location: string;
  members: {
    user: string;
    community: string;
    joined_at: string;
    role: string;
  }[];
  member_count: number;
  // These don't exist in API response - remove or make optional?
  joined: boolean;
  rating?: number;
  taskCount?: number;
};
const router = useRouter();
const CommunityHomeScreen = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [communities, setCommunities] = useState<Community[]>([]);

  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const { user } = useAuth();

  const fetchComs = useCallback(async (isRefreshing = false) => {
    try{
      const token = await SecureStore.getItemAsync('authToken'); 
      if (!token) {
        setError('Not authenticated');
        return;
      }
      const response = await axios.get<{count: number, results: Community[]}>('http://192.168.0.184:8000/ComApi/allcom/', {
        headers: {
            'Authorization': `Token ${token}`,
        },}
      );
      setCommunities(response.data.results || [])
      setError(null);
    }
    catch (error) {
      console.error('Failed to fetch task:', error);
      setError('Failed to fetch task. Please try again.'); 
      setRefreshing(false); 
      }finally {
          if (isRefreshing) setRefreshing(false);
        }
  },[]);

  useEffect(() => {
    if (user) fetchComs();

  },[user]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchComs(); 
    setRefreshing(false);
  };

 

  // Filter communities based on search query
  const filteredCommunities = communities.filter(community =>
    community.name.toLowerCase().includes(searchQuery.toLowerCase())
  );
  const navigateToDiscover = () => {
    router.push("/Tasks/communities");
  };


  const renderStars = (rating: number) => {
    const stars = [];
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 >= 0.5;
    
    for (let i = 1; i <= 5; i++) {
      if (i <= fullStars) {
        stars.push(
          <MaterialCommunityIcons 
            key={i} 
            name="star" 
            size={16} 
            color="#f59e0b" 
          />
        );
      } else if (i === fullStars + 1 && hasHalfStar) {
        stars.push(
          <MaterialCommunityIcons 
            key={i} 
            name="star-half" 
            size={16} 
            color="#f59e0b" 
          />
        );
      } else {
        stars.push(
          <MaterialCommunityIcons 
            key={i} 
            name="star-outline" 
            size={16} 
            color="#d1d5db" 
          />
        );
      }
    }
    
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        {stars}
        <Text style={{ marginLeft: 4, color: '#6b7280', fontSize: 12 }}>
          {rating.toFixed(1)}
        </Text>
      </View>
    );
  };
  
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerTopRow}>
          <Text style={styles.title}>Communities</Text>
          <TouchableOpacity 
            style={styles.addButton}
            onPress={()=>router.push('/Community/addCom')}
          >
            <Ionicons name="add" size={24} color="white" />
          </TouchableOpacity>
        </View>
        <View style={styles.searchContainer}>
          <MaterialIcons name="search" size={24} color="#6b7280" />
          <TextInput
            style={styles.searchInput}
            placeholder="find communities..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholderTextColor="#9ca3af"
          />
        </View>
      </View>

      {filteredCommunities.length > 0 ? (
        <ScrollView contentContainerStyle={styles.communitiesContainer}refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#3b82f6']}
            progressBackgroundColor="#ffffff"
            tintColor="#3b82f6"
          />
        }>
          {filteredCommunities.map((community) => (
            <CommunityCard 
              key={community.id} 
              community={community} 
              onPress={() => router.push({
                pathname: "/Community/[id]/home",
                params: { id: community.id.toString()  }
              })}
              renderStars={renderStars}
            />
          ))}
        </ScrollView>
      ) : (
        <View style={styles.emptyState}>
          <Image
            source={{ uri: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71' }}
            style={styles.emptyImage}
          />
          <Text style={styles.emptyTitle}>No Communities Yet</Text>
          <Text style={styles.emptyText}>
            There are no communities yet. Please try again later!
          </Text>
          <TouchableOpacity 
            style={styles.discoverButton}
            onPress={navigateToDiscover}
          >
            <Text style={styles.discoverButtonText}>Go Back</Text>
            <FontAwesome name="arrow-right" size={16} color="white" />
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
};

const handleJoin = async (communityId: string) => {
  try {
    const token = await SecureStore.getItemAsync('authToken');
    if (!token) {
      throw new Error('Authentication token not found');
    }

    const response = await fetch('http://192.168.0.184:8000/ComApi/joinCom/', {
      method: 'POST',
      headers: {
        'Authorization': `Token ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ 
        community_id: communityId 
      })
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Join failed');
    }

    const data = await response.json();
    if (data) {
      console.log('Joined successfully');
      Alert.alert('Success', 'Joined community successfully');
      router.back();
    }
  } catch (error) {
    console.error('Error:', error);
    Alert.alert('Error',  'Failed to join community');
  }
};


const CommunityCard = ({ 
  community, 
  onPress,
  renderStars 
}: { 
  community: Community, 
  onPress: () => void,
  renderStars: (rating: number) => React.ReactNode
}) => {
  return (
    <TouchableOpacity style={styles.card} onPress={onPress}>
      <View style={styles.cardBannerContainer}>
        <Image 
          source={{ uri: community.banner_image }} 
          style={styles.cardBanner}
        />
        {community.is_verified && (
          <View style={styles.verifiedBadge}>
            <MaterialIcons name="verified" size={16} color="white" />
            <Text style={styles.verifiedText}>Verified</Text>
          </View>
        )}
        <View style={styles.memberCount}>
          <Ionicons name="people" size={16} color="white" />
          <Text style={styles.memberCountText}>{community.member_count}</Text>
        </View>
      </View>
      <View style={styles.cardContent}>
        <View>
          <Text style={styles.cardTitle}>{community.name}</Text>
          <Text style={styles.cardDescription} numberOfLines={1}>
            {community.description}
          </Text>
          <Text style={styles.cardTitle}>{community.taskCount} Tasks</Text>
          {renderStars(community.rating?community.rating:0)}
        </View>
        <TouchableOpacity style={styles.viewButton} onPress={() => handleJoin(community.id)}>
          <Text style={styles.viewButtonText}>Join Community</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  header: {
    padding: 16,
    paddingBottom: 8,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 16,
  },
  headerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  addButton: {
    width: 35,
    height: 35,
    borderRadius: 20,
    backgroundColor: '#1e40af',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 16,
    color: '#111827',
  },
  communitiesContainer: {
    padding: 16,
    paddingBottom: 80,
  },
  card: {
    backgroundColor: 'white',
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
  cardBannerContainer: {
    height: 120,
    position: 'relative',
  },
  cardBanner: {
    width: '100%',
    height: '100%',
    position: 'absolute',
  },
  verifiedBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: 'rgba(0,0,0,0.6)',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  verifiedText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 4,
  },
  memberCount: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  memberCountText: {
    fontSize: 12,
    color: 'white',
    marginLeft: 4,
    fontWeight: '600',
  },
  cardContent: {
    padding: 16,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  cardDescription: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 8,
  },
  viewButton: {
    backgroundColor: '#1e40af',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    marginTop: 12,
    alignSelf: 'flex-start',
  },
  viewButtonText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 14,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyImage: {
    width: 200,
    height: 200,
    borderRadius: 100,
    marginBottom: 24,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 24,
  },
  discoverButton: {
    backgroundColor: '#1e40af',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  discoverButtonText: {
    color: 'white',
    fontWeight: '600',
    marginRight: 8,
  },
  floatingButton: {
    position: 'absolute',
    bottom: 100,
    right: 20,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#1e40af',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 5,
  },
});

export default CommunityHomeScreen;