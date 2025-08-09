import React,{useEffect, useState,useCallback} from 'react';
import { View, Text, Image, StyleSheet, ScrollView, TouchableOpacity, StatusBar,RefreshControl, } from 'react-native';
import { Ionicons, MaterialIcons, Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useApi } from '@/hooks/useApi';
import { useAuth } from '@/contexts/AuthContext';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as SecureStore from 'expo-secure-store';
import axios from 'axios';
import { router } from 'expo-router';


interface User  {
  id: string;
  first_name: string;
  last_name: string;
  username: string;
  email: string;
  phone_number: string;
  role: string;
  joined_at:string;
  last_login:string;
  stats:{
    total_tasks:string;
    completed_tasks:string;
    communities:string;
  }
};

const ProfileScreen = () => {
  const { user, logout } = useAuth();
  const [userdetails, setUser] = useState<User | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const fetchUser = async () => {
    try {
      const token = await SecureStore.getItemAsync('authToken'); 
      if (!token) {
          setError('Not authenticated');
          return;
      }
      // const response = await axios.get('http://10.0.2.2:8000/app/hymn_list');
      const response = await axios.get<User>(`http://192.168.0.184:8000/taskApi/userProfile/${user?.id}`, {
      headers: {
          'Authorization': `Token ${token}`,
      },}
      );

      setUser(response.data); 
      setError(null);
    } catch (error) {
    console.error('Failed to fetch User:', error);
    setError('Failed to fetch user. Please try again.');  
    setRefreshing(false); 
  }};

  useEffect(() => {
    fetchUser()
  },[user?.id])

  const onRefresh = () => {
    setRefreshing(true);
    fetchUser(); // Will automatically set refreshing to false when done
    setRefreshing(false);
  };

  const formatDate = (dateString?: string): string => {
    if (!dateString) return 'N/A';
    
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric'
    }).format(date);
  };


  if (!user) {
    return (
      <SafeAreaView style={styles.safeArea}>
      <View style={styles.authcontainer}>
        <View style={styles.content}>
          <Image
            // source={require('../../assets/images/auth-welcome.png') as ImageSourcePropType}
            style={styles.image}
            resizeMode="contain"
          />
          <Text style={styles.title}>Welcome!</Text>
          <Text style={styles.subtitle}>
            Join our community to access personalized features and content
          </Text>
          
          <View style={styles.buttonContainer}>
            <TouchableOpacity 
              style={[styles.button, styles.primaryButton]}
              onPress={() => router.push('/profile/login')}
            >
              <Text style={styles.buttonText}>Sign In</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[styles.button, styles.secondaryButton]}
              onPress={() => router.push('/profile/register')}
            >
              <Text style={[styles.buttonText, styles.secondaryButtonText]}>Create Account</Text>
            </TouchableOpacity>
          </View>
          
          <Text style={styles.footerText}>
            By continuing, you agree to our <Text style={styles.link}>Terms</Text> and <Text style={styles.link}>Privacy Policy</Text>
          </Text>
        </View>
      </View>
    </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      
      {/* Floating Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={router.back}>
          <Ionicons name="chevron-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>My Profile</Text>
        <TouchableOpacity style={styles.settingsButton}>
          <Ionicons name="settings-outline" size={22} color="#333" />
        </TouchableOpacity>
      </View>
  
      <ScrollView 
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#1e40af']}
            progressBackgroundColor="#fff"
          />
        }
      >
        {/* Profile Hero Section */}
        <View style={styles.heroContainer}>
          <View style={styles.avatarContainer}>
            <Image 
              source={{ uri: "https://randomuser.me/api/portraits/men/32.jpg" }} 
              style={styles.avatar}
            />
            <View style={styles.verifiedBadge}>
              <MaterialIcons name="verified" size={20} color="#1e40af" />
            </View>
          </View>
  
          <Text style={styles.userName}>{userdetails?.first_name} {userdetails?.last_name}</Text>
          <Text style={styles.userHandle}>@{userdetails?.username}</Text>
          
          <View style={styles.statsContainer}>
            <View style={styles.statPill}>
              <Ionicons name="stats-chart" size={16} color="#1e40af" />
              <Text style={styles.statText}>
                {userdetails?.stats.total_tasks} <Text style={styles.statLabel}>Tasks</Text>
              </Text>
            </View>
            
            <View style={styles.statPill}>
              <Ionicons name="checkmark-done" size={16} color="#1e40af" />
              <Text style={styles.statText}>
                {userdetails?.stats.completed_tasks} <Text style={styles.statLabel}>Completed</Text>
              </Text>
            </View>
            
            <View style={styles.statPill}>
              <Ionicons name="people" size={16} color="#1e40af" />
              <Text style={styles.statText}>
                {userdetails?.stats.communities} <Text style={styles.statLabel}>Communities</Text>
              </Text>
            </View>
          </View>
        </View>
  
        {/* Profile Card */}
        <View style={styles.profileCard}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>About</Text>
            <TouchableOpacity style={styles.editButton}>
              <Text style={styles.editButtonText}>Edit</Text>
            </TouchableOpacity>
          </View>
          
          <View style={styles.detailRow}>
            <Ionicons name="briefcase" size={18} color="#1e40af" style={styles.detailIcon} />
            <Text style={styles.detailText}>{userdetails?.role}</Text>
          </View>
          
          <View style={styles.detailRow}>
            <Ionicons name="mail" size={18} color="#1e40af" style={styles.detailIcon} />
            <Text style={styles.detailText}>{userdetails?.email}</Text>
          </View>
          
          <View style={styles.detailRow}>
            <Ionicons name="call" size={18} color="#1e40af" style={styles.detailIcon} />
            <Text style={styles.detailText}>{userdetails?.phone_number}</Text>
          </View>
          
          <View style={styles.detailRow}>
            <Ionicons name="calendar" size={18} color="#1e40af" style={styles.detailIcon} />
            <Text style={styles.detailText}>Joined {formatDate(userdetails?.joined_at)}</Text>
          </View>
          
          <View style={styles.detailRow}>
            <Ionicons name="time" size={18} color="#1e40af" style={styles.detailIcon} />
            <Text style={styles.detailText}>Last active {formatDate(userdetails?.last_login)}</Text>
          </View>
        </View>
  
        {/* Stats Card */}
        <View style={[styles.profileCard, {marginTop: 16}]}>
          <Text style={styles.cardTitle}>Activity</Text>
          
          <View style={styles.progressContainer}>
            <View style={styles.progressBar}>
              <View style={[styles.progressFill, {width: `${(Number(userdetails?.stats.completed_tasks)/Number(userdetails?.stats.total_tasks))*100}%`}]} />
            </View>
            <Text style={styles.progressText}>
              {((Number(userdetails?.stats.completed_tasks)/Number(userdetails?.stats.total_tasks))*100 || 0).toFixed(0)}% tasks completed
            </Text>
          </View>
          
          <View style={styles.activityGrid}>
            <View style={styles.activityItem}>
              <Text style={styles.activityNumber}>{userdetails?.stats.total_tasks}</Text>
              <Text style={styles.activityLabel}>Total Tasks</Text>
            </View>
            <View style={styles.activityItem}>
              <Text style={styles.activityNumber}>{userdetails?.stats.completed_tasks}</Text>
              <Text style={styles.activityLabel}>Completed</Text>
            </View>
            <View style={styles.activityItem}>
              <Text style={styles.activityNumber}>{userdetails?.stats.communities}</Text>
              <Text style={styles.activityLabel}>Communities</Text>
            </View>
          </View>
        </View>
  
        {/* Logout Button */}
        <TouchableOpacity 
          style={styles.logoutButton}
          onPress={logout}
        >
          <Ionicons name="log-out-outline" size={20} color="#ff4757" />
          <Text style={styles.logoutText}>Sign Out</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
};

const DetailItem = ({ icon, text }: any) => {
  const getIcon = () => {
    switch (icon) {
      case 'phone':
        return <Feather name="phone" size={20} color="#666" />;
      case 'email':
        return <MaterialCommunityIcons name="email-outline" size={20} color="#666" />;
      case 'account-group':
        return <MaterialCommunityIcons name="account-group" size={20} color="#666" />;
      case 'calendar':
        return <MaterialCommunityIcons name="calendar-month" size={20} color="#666" />;
      default:   
        return <Feather name="info" size={20} color="#666" />;
    }
  };

  return (
    <View style={styles.detailRow}>
      <View style={styles.detailIcon}>{getIcon()}</View>
      <Text style={styles.detailText}>{text}</Text>
      <MaterialIcons name="chevron-right" size={24} color="#999" />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
    paddingBottom:50
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#212529',
  },
  settingsButton: {
    padding: 8,
  },
  heroContainer: {
    alignItems: 'center',
    paddingVertical: 32,
    backgroundColor: '#fff',
    marginBottom: 16,
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: 16,
  },
  avatar: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 3,
    borderColor: '#e9ecef',
  },
  verifiedBadge: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 4,
  },
  userName: {
    fontSize: 24,
    fontWeight: '700',
    color: '#212529',
    marginBottom: 4,
  },
  userHandle: {
    fontSize: 16,
    color: '#6c757d',
    marginBottom: 16,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
  },
  statPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f1f3f5',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 6,
  },
  statText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#212529',
  },
  statLabel: {
    fontWeight: '400',
    color: '#6c757d',
  },
  profileCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    marginHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#212529',
  },
  editButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#f1f3f5',
    borderRadius: 6,
  },
  editButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1e40af',
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  detailIcon: {
    marginRight: 12,
    width: 24,
    textAlign: 'center',
  },
  detailText: {
    fontSize: 15,
    color: '#495057',
    flex: 1,
  },
  // detailItem: {
  //   flexDirection: 'row',
  //   alignItems: 'center',
  //   paddingVertical: 14,
  //   borderBottomWidth: 1,
  //   borderBottomColor: '#f0f0f0',
  // },
  // detailIcon: {
  //   width: 40,
  //   height: 40,
  //   borderRadius: 20,
  //   backgroundColor: '#f8f9fa',
  //   justifyContent: 'center',
  //   alignItems: 'center',
  //   marginRight: 16,
  // },
  // detailText: {
  //   flex: 1,
  //   fontSize: 16,
  //   color: '#333',
  //   fontWeight: '500',
  // },
  progressContainer: {
    marginTop: 8,
    marginBottom: 20,
  },
  progressBar: {
    height: 6,
    backgroundColor: '#e9ecef',
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#1e40af',
    borderRadius: 3,
  },
  progressText: {
    fontSize: 13,
    color: '#6c757d',
    textAlign: 'center',
  },
  activityGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  activityItem: {
    alignItems: 'center',
    flex: 1,
  },
  activityNumber: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1e40af',
    marginBottom: 4,
  },
  activityLabel: {
    fontSize: 13,
    color: '#6c757d',
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    margin: 16,
    marginTop: 24,
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#ff6b6b',
    gap: 8,
  },
  logoutText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ff6b6b',
  },



  safeArea: {
    flex: 1,
    backgroundColor: 'white',
  },
  authcontainer: {
    flex: 1,
    backgroundColor: 'white',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  content: {
    alignItems: 'center',
  },
  image: {
    width: 200,
    height: 200,
    marginBottom: 32,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 32,
    paddingHorizontal: 24,
    lineHeight: 24,
  },
  buttonContainer: {
    width: '100%',
    marginBottom: 24,
  },
  button: {
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  primaryButton: {
    backgroundColor: '#007AFF',
  },
  secondaryButton: {
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#007AFF',
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
  secondaryButtonText: {
    color: '#007AFF',
  },
  footerText: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
    marginTop: 24,
  },
  link: {
    color: '#007AFF',
    textDecorationLine: 'underline',
  },
});

export default ProfileScreen;