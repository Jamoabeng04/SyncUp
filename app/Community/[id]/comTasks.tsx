import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  FlatList,
  TextInput,
  Image,
  RefreshControl,
  Alert,
} from 'react-native';
import { Feather, MaterialIcons, Ionicons, AntDesign } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Link, useRouter,useLocalSearchParams } from 'expo-router';
import { useEffect , useCallback} from 'react';
import axios from 'axios';
import { useApi } from '@/hooks/useApi';
import { useAuth } from '@/contexts/AuthContext';
import * as SecureStore from 'expo-secure-store';


type TaskStatus = 'pending' | 'in-progress' | 'completed' | 'overdue' | 'missed';
type TaskSource = 'user' | 'team' | 'community';

interface Task {
  id: string;
  title: string;
  status: TaskStatus;
  source: TaskSource;
  sourceName?: string;
  priority: string,
  category: string | null;
  startTime: string;
  endTime: string;
  date:string;
  duration_minutes:number;
  time_remaining:number;
}



// Define the props type for your component


export default function ComTasksScreen() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'all' | 'completed' | 'pending' | 'overdue' | 'in-progress' | 'missed'>('all');
  const [tasks, setTasks] = useState<Task[]>([]);
  const [error, setError] = useState<string | null>(null);
  const { user } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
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



  const fetchTasks = useCallback(async (isRefreshing = false) => {
    try {
        const token = await SecureStore.getItemAsync('authToken'); // Moved inside fetchTasks
        if (isRefreshing) setRefreshing(true);
        if (!token) {
            setError('Not authenticated');
            return;
        }
        // const response = await axios.get('http://10.0.2.2:8000/app/hymn_list');
        const response = await axios.get<{count: number, results: Task[]}>(`http://192.168.0.184:8000/ComApi/comTasks/${id}/`, {
        headers: {
            'Authorization': `Token ${token}`,
        },}
        );

        setTasks(response.data.results  || []);
        setError(null);
    } catch (error) {
    console.error('Failed to fetch task:', error);
    setError('Failed to fetch task. Please try again.'); 
    setRefreshing(false); 
    }finally {
        if (isRefreshing) setRefreshing(false);
      }
    }, [activeTab]);

  useEffect(() => {
    if (user) fetchTasks(); // Only fetch if user is logged in

    const updateTaskTimers = () => {
      const now = new Date();
      
      setTasks(prevTasks => prevTasks.map(task => {
        const startTime = new Date(task.startTime);
        const endTime = new Date(task.endTime);
        const timeRemaining = Math.floor((endTime.getTime() - now.getTime()) / (1000 * 60));
        
        // Calculate status based on current time (matches your Django logic)
        let status = task.status;
        if (status !== 'completed') {
          if (endTime < now) {
            status = status === 'pending' ? 'missed' : 'overdue';
          } else if (startTime <= now && now <= endTime) {
            status = 'in-progress';
          } else if (now < startTime && status !== 'in-progress' && status !== 'overdue' && status !== 'missed') {
            status = 'pending';
          }
        }

        return {
          ...task,
          time_remaining: timeRemaining,
          status: status
        };
      }));
    };

    updateTaskTimers(); // Run immediately
    
    // Set up interval for updates (every minute)
    const interval = setInterval(updateTaskTimers, 60000);
    
    // Cleanup function
    return () => {
      clearInterval(interval);
    };


  }, [user]); // Re-run when user changes

  const onRefresh = () => {
    setRefreshing(true);
    fetchTasks(); // Will automatically set refreshing to false when done
    setRefreshing(false);
  };

  const handleStart = async(pk: number | string) => {
    try{
      const token = await SecureStore.getItemAsync('authToken');
      const response = await fetch(`http://192.168.0.184:8000/taskApi/startTask/${pk}/`, {
          method: 'POST',
          headers: {
              'Authorization': `Token ${token}`,
              'Content-Type': 'application/json'
          },
      });
      if (response.ok) {
        // Update your local state or refresh tasks
        console.log('Task started successfully');
        // You might want to refresh your tasks list here
        fetchTasks(); // Assuming you have a function to fetch updated tasks
      } else {
        console.error('Failed to start task');
      }
    }
    catch (error) {
      console.error('Error:', error);
      Alert.alert('Error', 'Failed to create task');
    }
  };
  const handleComplete = async(pk: number | string) => {
    try{
      const token = await SecureStore.getItemAsync('authToken');
      const response = await fetch(`http://192.168.0.184:8000/taskApi/completeTask/${pk}/`, {
          method: 'POST',
          headers: {
              'Authorization': `Token ${token}`,
              'Content-Type': 'application/json'
          },
      });
      if (response.ok) {
        // Update your local state or refresh tasks
        console.log('Task started successfully');
        // You might want to refresh your tasks list here
        fetchTasks(); // Assuming you have a function to fetch updated tasks
      } else {
        console.error('Failed to start task');
      }
    }
    catch (error) {
      console.error('Error:', error);
      Alert.alert('Error', 'Failed to create task');
    }
  };

  const getTimeText = (task: Task) => {
    const now = new Date();
    const startTime = new Date(`${task.date}T${task.startTime}:00`);
    const endTime = new Date(`${task.date}T${task.endTime}:00`);
    
    switch(task.status) {
        case 'completed':
            return { text: 'Completed', style: styles.completedText };
            
        case 'missed':
            return { text: 'Missed', style: styles.missedText };
            
        case 'overdue':
            const overdueMins = Math.floor((now.getTime() - endTime.getTime()) / (1000 * 60));
            return {
                text: `Overdue by ${Math.floor(overdueMins/60)}h ${overdueMins%60}m`,
                style: styles.overdueText
            };
            
        case 'in-progress':
            const remainingMins = Math.floor((endTime.getTime() - now.getTime()) / (1000 * 60));
            if (remainingMins > 0) {
                return {
                    text: `Due in ${Math.floor(remainingMins/60)}h ${remainingMins%60}m`,
                    style: styles.inProgressText
                };
            }
            return { text: 'Finishing now', style: styles.inProgressText };
            
        case 'pending':
            if (now > endTime) {
                return { text: 'Missed', style: styles.missedText };
            }
            if (now >= startTime) {
                return { text: 'Should start now', style: styles.pendingText };
            }
            const startsInMins = Math.floor((startTime.getTime() - now.getTime()) / (1000 * 60));
            return {
                text: `Starts in ${Math.floor(startsInMins/60)}h ${startsInMins%60}m`,
                style: styles.pendingText
            };
            
        default:
            return { text: '', style: styles.timeText };
    }
  };

  const filteredTasks = tasks.filter(task => {
    // Filter by search query
    const matchesSearch = task?.title?.toLowerCase().includes(searchQuery.toLowerCase()) || 
                         (task?.sourceName && task?.sourceName.toLowerCase().includes(searchQuery.toLowerCase()));
    
    // Filter by active tab
    const matchesTab = activeTab === 'all' || 
                      (activeTab === 'completed' && task.status === 'completed') ||
                      (activeTab === 'pending' && task.status === 'pending') ||
                      (activeTab === 'overdue' && task.status === 'overdue') ||
                      (activeTab === 'in-progress' && task.status === 'in-progress') ||
                      (activeTab === 'missed' && task.status === 'missed');
    
    return matchesSearch && matchesTab;
  });

  const getStatusColor = (status: TaskStatus) => {
    switch(status) {
      case 'completed': return '#10b981';
      case 'in-progress': return '#3b82f6';
      case 'overdue': return '#ef4444';
      case 'missed': return '#991b1b'; 
      default: return '#64748b';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch(priority) {
      case 'high': return '#ef4444'; // Red
      case 'medium': return '#f59e0b'; // Amber
      case 'low': return '#10b981'; // Green
      default: return '#94a3b8'; // Gray
    }
  };

  const getSourceIcon = (source: TaskSource) => {
    switch(source) {
      case 'team': return <Ionicons name="people" size={16} color="#4a90e2" />;
      case 'community': return <MaterialIcons name="groups" size={16} color="#8b5cf6" />;
      default: return <Feather name="user" size={16} color="#64748b" />;
    }
  };

  const renderTaskItem = ({ item }: { item: Task }) => {
    const { text, style } = getTimeText(item);
    const priorityColor = getPriorityColor(item.priority);
    
    return (
      <View style={[styles.taskCardContainer, { borderLeftColor: priorityColor }]}>
        <TouchableOpacity 
          style={styles.taskCard}
          onPress={() => router.push({
            pathname: "/Tasks/[id]",
            params: { id: item.id }
          })}
        >
          {/* Priority indicator line at top */}
          <View style={[styles.priorityIndicator, { backgroundColor: priorityColor }]} />
          
          <View style={styles.taskHeader}>
            <View style={[styles.statusIndicator, { backgroundColor: `${getStatusColor(item.status)}20` }]}>
              <View style={[styles.statusDot, { backgroundColor: getStatusColor(item.status) }]} />
              <Text style={[styles.statusText, { color: getStatusColor(item.status) }]}>
                {item.status.replace('-', ' ')}
              </Text>
            </View>
            
            <TouchableOpacity 
              style={styles.editButton}
              onPress={() => router.push("/Community/[id]/home" )}
            >
              <Feather name="edit-2" size={18} color="#64748b" />
            </TouchableOpacity>
          </View>
          
          <Text style={styles.taskTitle}>{item.title}</Text>
          
          <View style={styles.taskMeta}>
            <View style={styles.sourceContainer}>
              {getSourceIcon(item.source)}
              <Text style={styles.sourceText}>
                {item.source === 'user' ? 'Personal' : item.sourceName}
              </Text>
            </View>
            
            <View style={styles.categoryBadge}>
              <Text style={styles.categoryText}>
              {item.category ? item.category : 'Uncategorized'}
              </Text>
          </View>
          </View>
          
          <View style={styles.taskMeta2}>
            <View style={styles.timeContainer}>
              <MaterialIcons name="access-time" size={16} color="#64748b" />
              <Text style={[styles.timeText, style]}>
                {text}
              </Text>
            </View>
            
            {(item.status === 'pending' || item.status === 'in-progress') && (
              <TouchableOpacity 
                style={[
                  styles.statusButton,
                  item.status === 'pending' && styles.pendingButton,
                  item.status === 'in-progress' && styles.inProgressButton
                ]}
                onPress={() => item.status === 'pending' ? handleStart(item.id) : handleComplete(item.id)}
              >
                <Text style={styles.buttonText}>
                  {item.status === 'pending' ? 'Start' : 'Complete'}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </TouchableOpacity>
      </View>
    );
  };
  

  return (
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
                style={styles.navButton}
                // onPress={() => router.push(`/Community/${id}/home`)}
            >
                <MaterialIcons name="description" size={20} color="#1e40af" />
                <Text style={styles.navButtonText}>Info</Text>
            </TouchableOpacity>

            <TouchableOpacity 
                style={styles.navButton && styles.navButtonActive }
                onPress={() => router.push(`/Community/${id}/comTasks`)}
            >
                <MaterialIcons name="assignment" size={20} color="#f3f4f6" />
                <Text style={styles.navButtonText && styles.navButtonTextActive}>Tasks</Text>
            </TouchableOpacity>

            <TouchableOpacity 
                style={styles.navButton}
                onPress={() => router.push(`/Community/${id}/comChats`)}
            >
                <MaterialIcons name="chat" size={20} color="#1e40af" />
                <Text style={styles.navButtonText}>Chat</Text>
            </TouchableOpacity>

            <TouchableOpacity 
                style={styles.navButton}
                onPress={() => router.push(`/Community/${id}/comTasks`)}
            >
                <MaterialIcons name="info" size={20} color="#1e40af" />
                <Text style={styles.navButtonText}>About</Text>
            </TouchableOpacity>

            </ScrollView>
        </View>


        
      <LinearGradient
        colors={['#f5f9ff', '#e6f0ff']}
        style={styles.background}
      >
        {/* Enhanced Search Bar */}
        {/* <View style={styles.searchContainer}>
        <View style={styles.searchInputContainer}>
            <Feather name="search" size={20} color="#64748b" style={styles.searchIcon} />
            <TextInput
            style={styles.searchInput}
            placeholder="Search tasks..."
            placeholderTextColor="#94a3b8"
            value={searchQuery}
            onChangeText={setSearchQuery}
            onSubmitEditing={() => console.log('Search:', searchQuery)} // Trigger search on enter
            />
        </View>
        <TouchableOpacity 
            style={styles.searchButton}
            onPress={() => console.log('Search:', searchQuery)}
        >
            <Text style={styles.searchButtonText}>Search</Text>
        </TouchableOpacity>
        </View> */}

        {/* Enhanced Filter Tabs */}
        {/* <View style={styles.tabsOuterContainer}>
            <ScrollView 
                horizontal 
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.tabsContainer}
            >
                {['all','in-progress', 'pending', 'completed', 'overdue', 'missed'].map((tab) => (
                <TouchableOpacity
                    key={tab}
                    style={[
                    styles.tabButton,
                    activeTab === tab && styles.activeTab
                    ]}
                    onPress={() => setActiveTab(tab as any)}
                >
                    <Text style={[
                    styles.tabText,
                    activeTab === tab && styles.activeTabText
                    ]}>
                    {tab.charAt(0).toUpperCase() + tab.slice(1)}
                    </Text>
                </TouchableOpacity>
                ))}
            </ScrollView>
        </View> */}

        {/* Task List */}
        <FlatList
          data={filteredTasks}
          renderItem={renderTaskItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContainer}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Feather name="check-circle" size={48} color="#cbd5e1" />
              <Text style={styles.emptyText}>No tasks found</Text>
            </View>
          }
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              // Android
              colors={['#3b82f6']}
              progressBackgroundColor="#ffffff"
              // iOS
              tintColor="#3b82f6"
            />
          }
        />
      </LinearGradient>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: '#fff',
      paddingTop:30,
    },
    background: {
      flex: 1,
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
    // Enhanced Search Styles
    searchContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      marginHorizontal: 16,
      marginTop: 16,
      marginBottom: 12,
    },
    searchInputContainer: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: 'white',
      borderRadius: 10,
      paddingHorizontal: 16,
      paddingVertical: 12,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.05,
      shadowRadius: 8,
      elevation: 3,
    },
    searchIcon: {
      marginRight: 10,
    },
    searchInput: {
      flex: 1,
      fontSize: 16,
      color: '#334155',
      paddingVertical: 0, // Fix for Android
    },
    searchButton: {
      marginLeft: 10,
      backgroundColor: '#1e40af',
      paddingHorizontal: 16,
      paddingVertical: 12,
      borderRadius: 10,
      justifyContent: 'center',
      alignItems: 'center',
    },
    searchButtonText: {
      color: 'white',
      fontWeight: '600',
      fontSize: 16,
    },
  
    // Enhanced Tab Styles
    tabsOuterContainer: {
      height: 50, // Fixed height container
      marginBottom: 12,
    },
    tabsContainer: {
      paddingHorizontal: 16,
      alignItems: 'center', // Vertically center tabs
      height: 50, // Fixed height
    },
    tabButton: {
      paddingHorizontal: 20,
      height: 38, // Fixed height
      borderRadius: 20,
      marginRight: 10,
      backgroundColor: '#e2e8f0',
      justifyContent: 'center',
      alignItems: 'center',
    },
    activeTab: {
      backgroundColor: '#1e40af',
    },
    tabText: {
      fontSize: 14,
      fontWeight: '600',
      color: '#64748b',
    },
    activeTabText: {
      color: 'white',
    },
    listContainer: {
      paddingHorizontal: 16,
      paddingBottom: 100,
    },
    taskCardContainer: {
      borderRadius: 16,
      marginBottom: 16,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.05,
      shadowRadius: 8,
      elevation: 3,
      borderLeftWidth: 4, // Priority indicator
    },
    taskCard: {
      backgroundColor: 'white',
      borderRadius: 16,
      padding: 20,
      overflow: 'hidden',
    },
    priorityIndicator: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      height: 3,
      borderTopLeftRadius: 16,
      borderTopRightRadius: 16,
    },
    taskHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: 12,
    },
    statusIndicator: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 20,
    },
    statusDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      marginRight: 6,
    },
    statusText: {
      fontSize: 14,
      fontWeight: '600',
      textTransform: 'capitalize',
    },
    editButton: {
      padding: 4,
    },
    taskTitle: {
      fontSize: 18,
      fontWeight: '600',
      color: '#1e293b',
      marginBottom: 12,
      lineHeight: 24,
    },
    taskMeta: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: 12,
    },
    sourceContainer: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    sourceText: {
      fontSize: 14,
      color: '#64748b',
      marginLeft: 6,
    },
    categoryBadge: {
      backgroundColor: '#f1f5f9', // Single subtle gray background
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 10,
    },
    categoryText: {
      fontSize: 14,
      fontWeight: '500',
      color: '#334155', // Consistent dark gray text
    },
    timeContainer: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    timeText: {
      fontSize: 14,
      color: '#64748b',
      marginLeft: 6,
    },
    taskMeta2: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginTop: 8,
    },
    statusButton: {
      paddingHorizontal: 16,
      paddingVertical: 10,
      borderRadius: 20,
    },
    pendingButton: {
      backgroundColor: '#EFF6FF', // Light blue background
    },
    inProgressButton: {
      backgroundColor: '#ECFDF5', // Light green background
    },
    completedText: {
      color: '#10b981',
    },
    missedText: {
      color: '#9ca3af',
      textDecorationLine: 'line-through',
    },
    overdueText: {
      color: '#ef4444',
      fontWeight: 'bold',
    },
    inProgressText: {
      color: '#f59e0b',
    },
    pendingText: {
      color: '#3b82f6',
    },
    buttonText: {
      fontSize: 14,
      fontWeight: '600',
      color: '#1E40AF', // Dark blue text
    },
    emptyState: {
      alignItems: 'center',
      justifyContent: 'center',
      padding: 40,
    },
    emptyText: {
      fontSize: 16,
      color: '#94a3b8',
      marginTop: 16,
    },
    addButton: {
      position: 'absolute',
      bottom: 60,
      right: 10,
      width: 60,
      height: 60,
      borderRadius: 30,
      backgroundColor: '#1e40af',
      alignItems: 'center',
      justifyContent: 'center',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.3,
      shadowRadius: 8,
      elevation: 8,
    },
    addButton2: {
      position: 'absolute',
      bottom: 130,
      right: 10,
      width: 60,
      height: 60,
      borderRadius: 30,
      backgroundColor: '#1e40af',
      alignItems: 'center',
      justifyContent: 'center',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.3,
      shadowRadius: 8,
      elevation: 8,
    },
  });
  