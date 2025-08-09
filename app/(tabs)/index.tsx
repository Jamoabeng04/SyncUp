

import React, { useState, useEffect } from 'react';
import { 
  StyleSheet, 
  View, 
  Text, 
  ScrollView, 
  TouchableOpacity, 
  FlatList,
  SafeAreaView,
  Image,
  Animated,
  Easing,
  RefreshControl,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons, Feather, Ionicons, FontAwesome } from '@expo/vector-icons';
import { useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useApi } from '@/hooks/useApi';
import { useAuth } from '@/contexts/AuthContext';
import {useCallback} from 'react';
import axios from 'axios';
import * as Notifications from 'expo-notifications';
import NotificationSetup from '@/components/NotificationSetup';


const router = useRouter()


type CalendarDate = {
  day: number;
  isCurrentMonth: boolean;
  isToday: boolean;
  dayOfWeek: number;
};

interface Task {
  id: string;
  title: string;
  status: 'pending' | 'in-progress' | 'Completed' | 'overdue' | 'missed';
  source: string;
  sourceName?: string;
  category: string;
  startTime: string;
  date:string;
  duration_minutes:number;
  time_remaining:number;
}

type Team = {
  id: string;
  name: string;
  members: number;
  activeProjects: number;
  color: string;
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

export default function HomeScreen() {
  const [currentTime, setCurrentTime] = useState<string>('');
  const [currentDate, setCurrentDate] = useState<string>('');
  const [greeting, setGreeting] = useState<string>('Good morning');
  const scaleValue = new Animated.Value(1);
  const { width } = useWindowDimensions();
  const { user } = useAuth();
  const { authFetch } = useApi();
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const [tasks, setTasks] = useState<Task[]>([]);
  const [communities, setCommunities] = useState<Community[]>([]);
  const [count, setCount] = useState<number>();
  const [missedTasks, setMissedTasks] = useState<Task[]>([]);
  const [upcomingTasks, setUpcomingTasks] = useState<Task[]>([]);
  const [currentTask, setCurrentTask] = useState<Task[]>([]);

  const [displayText, setDisplayText] = useState('');
  const [textStyle, setTextStyle] = useState(styles.timeText);

  // Dummy teams data
  const userTeams: Team[] = [
    { id: '1', name: 'Design Squad', members: 6, activeProjects: 3, color: '#6366f1' },
    { id: '2', name: 'Mobile Team', members: 8, activeProjects: 5, color: '#f59e0b' },
    { id: '3', name: 'Marketing', members: 4, activeProjects: 2, color: '#10b981' },
  ];



  const fetchHomeData = useCallback(async (isRefreshing = false) => {
    try {
      const token = await SecureStore.getItemAsync('authToken'); // Moved inside fetchTasks
      if (isRefreshing) setRefreshing(true);
      if (!token) {
          setError('Not authenticated');
          return;
      }
      const response = await axios.get<{count: number, results: Task[]}>('http://192.168.0.184:8000/taskApi/tasklist/', {
      headers: {
          'Authorization': `Token ${token}`,
      },}
      );
      
      setTasks(response.data.results  || []);
      setCount(response.data.count);
      
      // Filter missed tasks on frontend
      const missed = response.data.results.filter((task: Task) => task.status === 'missed').slice(0, 4);;
      setMissedTasks(missed);

      const upcomingTasks = response.data.results.filter((task: Task) => task.status === 'pending');
      setUpcomingTasks(upcomingTasks);

      const currentTask = response.data.results.filter((task: Task) => task.status === 'in-progress');
      setCurrentTask(currentTask);
      
    } catch (error) {
      console.error('Failed to fetch task:', error);
      setError('Failed to load hymns. Please try again.'); 
      setRefreshing(false); 
    }finally {
      if (isRefreshing) setRefreshing(false);
    }
  },[]);

  const fetchComs = useCallback(async (isRefreshing = false) => {
    try{
      const token = await SecureStore.getItemAsync('authToken'); 
      if (!token) {
        setError('Not authenticated');
        return;
      }
      const response = await axios.get<{count: number, results: Community[]}>('http://192.168.0.184:8000/ComApi/comlist/', {
        headers: {
            'Authorization': `Token ${token}`,
        },}
      );
      setCommunities(response.data.results || [])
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

    fetchHomeData();
    fetchComs();

    const subscription = Notifications.addNotificationResponseReceivedListener(response => {
      console.log('Notification opened app:', response);
      // Handle navigation based on notification
    });

    // Update time every second
    const timer = setInterval(() => {
      const now = new Date();
      setCurrentTime(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      setCurrentDate(now.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' }));
    }, 1000);
    
    const hour = new Date().getHours();
    if (hour < 12) setGreeting('Good morning');
    else if (hour < 18) setGreeting('Good afternoon');
    else setGreeting('Good evening');

    return () => {
      clearInterval(timer);
      subscription.remove();
    };

  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchComs()
    fetchHomeData(); // Will automatically set refreshing to false when done
    setRefreshing(false);
  };




  const renderTaskCard = ({ item }: { item: Task }) => (
    <View style={[styles.taskCard, { width: width * 0.7 }]}>
      <View style={styles.taskContent}>
        <Text style={styles.taskName}>{item.title}</Text>
        <Text style={styles.taskTime}>{item.duration_minutes}</Text>
        {item.duration_minutes >= 0 && (
          <Text style={styles.taskMinutes}>{item.duration_minutes} min away</Text>
        )}
      </View>
      <TouchableOpacity style={styles.editButton}>
        <Feather name="edit" size={18} color="#4a90e2" />
      </TouchableOpacity>
    </View>
  );

  const renderCurrentCard = ({ item }: { item: Task }) => (

    <View style={[styles.taskCard, styles.currentTaskCard,{ width: width * 0.7 }]}>
      <View style={styles.taskContent}>
        <Text style={[styles.taskName, styles.currentTaskName]}>{item.title}</Text>
        <Text style={[styles.taskTime, styles.currentTaskTime]}>{item.time_remaining} min remaining</Text>
        <View style={styles.currentTaskBadge}>
          <Text style={styles.currentTaskBadgeText}>Happening Now</Text>
        </View>
      </View>
      <TouchableOpacity style={styles.editButton}>
        <Feather name="edit" size={18} color="white" />
      </TouchableOpacity>
    </View>
  );

  const renderTeamCard = ({ item }: { item: Team }) => (
    <LinearGradient
      colors={[`${item.color}20`, `${item.color}10`]}
      style={[styles.teamCard, { borderLeftColor: item.color }]}
    >
      <View style={styles.teamHeader}>
        <View style={[styles.teamIcon, { backgroundColor: `${item.color}20` }]}>
          <Ionicons name="people" size={20} color={item.color} />
        </View>
        <Text style={styles.teamName}>{item.name}</Text>
      </View>
      <View style={styles.teamStats}>
        <View style={styles.statItem}>
          <Feather name="users" size={14} color="#64748b" />
          <Text style={styles.statText}>{item.members}</Text>
        </View>
        <View style={styles.statItem}>
          <Feather name="clipboard" size={14} color="#64748b" />
          <Text style={styles.statText}>{item.activeProjects}</Text>
        </View>
      </View>
    </LinearGradient>
  );

  const renderCommunityCard = ({ item }: { item: Community }) => (
    <View style={styles.communityCard}>
      <Image 
        source={{ uri: item.banner_image }} 
        style={styles.communityImage} 
      />
      <View style={styles.communityContent}>
        <Text style={styles.communityName}>{item.name}</Text>
        <View style={styles.communityMeta}>
          <Text style={styles.communityCategory}>{item.category}</Text>
          <View style={styles.memberCount}>
            <Feather name="users" size={12} color="#64748b" />
            <Text style={styles.memberText}>{item.member_count}</Text>
          </View>
        </View>
      </View>
      <View style={styles.communityBadge}>
        <FontAwesome name="group" size={14} color="white" />
      </View>
    </View>
  );


  const renderSectionHeader = (title: string, buttonText?: string, onPress?: () => void) => (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <TouchableOpacity  onPress={() => router.push("/(tabs)/tasks")}>
        <Text style={styles.seeAllText}>{buttonText || 'See All'}</Text>
      </TouchableOpacity>
    </View>
  );

  const handleProfilePress = () => {
    // Animation effect
    Animated.sequence([
      Animated.timing(scaleValue, {
        toValue: 0.95,
        duration: 100,
        easing: Easing.ease,
        useNativeDriver: true
      }),
      Animated.timing(scaleValue, {
        toValue: 1,
        duration: 200,
        easing: Easing.elastic(1),
        useNativeDriver: true
      })
    ]).start(() => {
      router.push("/profile/register");
    });
  };



  const [CurrentDate] = useState(new Date());
  const month = CurrentDate.toLocaleString('default', { month: 'short' });
  const year = CurrentDate.getFullYear();
  const today = CurrentDate.getDate();
  const currentDayOfWeek = CurrentDate.getDay();

  // Calculate the start date (today minus offset to center in 2-week view)
  const startDate = new Date(CurrentDate);
  startDate.setDate(today - currentDayOfWeek - 7);

  // Generate 14 days (2 weeks) properly aligned to weekdays
  const dates: CalendarDate[] = []; // Explicitly typed array
  for (let i = 0; i < 14; i++) {
    const date = new Date(startDate);
    date.setDate(startDate.getDate() + i);
    dates.push({
      day: date.getDate(),
      isCurrentMonth: date.getMonth() === CurrentDate.getMonth(),
      isToday: date.getDate() === today && date.getMonth() === CurrentDate.getMonth(),
      dayOfWeek: date.getDay()
    });
  }

  // Reorganize dates into proper weekday columns with explicit typing
  const weekdayColumns: CalendarDate[][] = [[], [], [], [], [], [], []];
  dates.forEach(date => {
    weekdayColumns[date.dayOfWeek].push(date);
  });




  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        colors={['#f5f9ff', '#e6f0ff']}
        style={styles.background}
      >
        {user && <NotificationSetup userId={user.id} />}

        <ScrollView contentContainerStyle={styles.scrollContainer} refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          // Android
          colors={['#3b82f6']}
          progressBackgroundColor="#ffffff"
          // iOS
          tintColor="#3b82f6"
        />
      } >

          {/* Section 1: Date/Time/Calendar */}
          <View style={[styles.sectionContainer, styles.timeSection]}>
            <LinearGradient colors={['rgba(30, 58, 138, 0.8)', 'rgba(30, 64, 175, 0.9)']} style={styles.timeContainer} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
              <View style={styles.timeRow}>
                <View style={styles.timeBlock}>
                  <Text style={styles.timeText}>{currentTime || '10:45 AM'}</Text>
                  <Text style={styles.dateText}>{currentDate || 'Monday, June 12'}</Text>
                </View>
                <View style={styles.calendarBlock}>
                  <View style={styles.calendarHeader}>
                    <Text style={styles.calendarMonth}>{month} {year}</Text>
                  </View>
                  <View style={styles.calendarDays}>
                    {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, i) => (
                      <Text key={i} style={styles.calendarDayHeader}>{day}</Text>
                    ))}
                  </View>
                  <View style={styles.calendarDates}>
                    {weekdayColumns.flatMap((weekdayDates, colIndex) => (
                      weekdayDates.map((date, rowIndex) => (
                        <View 
                          key={`${colIndex}-${rowIndex}`}
                          style={[
                            styles.calendarDate,
                            date.isToday && styles.currentDate,
                            { 
                              position: 'absolute',
                              left: colIndex * 20,
                              top: rowIndex * 24
                            }
                          ]}
                        >
                          <Text style={[
                            styles.calendarDateText,
                            !date.isCurrentMonth && { opacity: 0.3 },
                            date.isToday && styles.currentDateText
                          ]}>
                            {date.day}
                          </Text>
                        </View>
                      ))
                    ))}
                  </View>
                </View>
              </View>
            </LinearGradient>
          </View>

          {/* User Profile Section */}
          <View style={styles.profileSection}>
          <Animated.View style={{ transform: [{ scale: scaleValue }] }}>
            <TouchableOpacity 
              style={styles.profileImageContainer}
              onPress={handleProfilePress}
              activeOpacity={0.8}
            >
              <Image 
                source={{ uri: "https://randomuser.me/api/portraits/men/32.jpg" }} 
                style={styles.profileImage} 
              />
              <View style={styles.onlineIndicator} />
            </TouchableOpacity>
          </Animated.View>
          
          <View style={styles.profileInfo}>
            <Text style={styles.greetingText}>{greeting},</Text>
            <Text style={styles.userName}>{user?.username || 'Anonymous User' }</Text>
            <Text style={styles.userRole}>{user?.role || 'Press Profile Image to log in or sign up' }</Text>
            
            <View style={styles.userStats}>                                                         
              <View style={styles.statCard}>
                <Text style={styles.statNumber}>{count}</Text>
                <Text style={styles.statLabel}>Tasks</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statNumber}>300 🔥</Text>
                <Text style={styles.statLabel}>Day Streak</Text>
              </View>
            </View>
          </View>
        </View>

          

          {/* Section 2: Upcoming Tasks */}
          <View style={styles.sectionContainer}>
            {renderSectionHeader('Upcoming Tasks')}
            <FlatList
              data={upcomingTasks}
              renderItem={renderTaskCard}
              keyExtractor={(item) => item.id}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.tasksList}
              ListEmptyComponent={
                <View style={styles.emptyState}>
                  <Feather name="check-circle" size={48} color="#cbd5e1" />
                  <Text style={styles.emptyText}>No tasks found</Text>
                </View>
              }
            />
          </View>

          {/* Section 3: Current Task */}
          <View style={styles.sectionContainer}>
            {renderSectionHeader('Current Tasks')}
            <FlatList
              data={currentTask}
              renderItem={renderCurrentCard}
              keyExtractor={(item) => item.id}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.tasksList}
              ListEmptyComponent={
                <View style={styles.emptyState}>
                  <Feather name="check-circle" size={48} color="#cbd5e1" />
                  <Text style={styles.emptyText}>No tasks found</Text>
                </View>
              }
            />
          </View>

          {/* Section 4: Missed Tasks */}
          <View style={styles.sectionContainer}>
            {renderSectionHeader('Missed Tasks')}
            <View style={styles.missedTasksContainer}>
              {missedTasks.map(task => (
                <View key={task.id} style={styles.missedTask}>
                  <View style={styles.missedTaskContent}>
                    <Text style={styles.missedTaskName}>{task.title}</Text>
                    <Text style={styles.missedTaskTime}>{task.duration_minutes} • {Math.abs(task.duration_minutes)} min ago</Text>
                  </View>
                  <TouchableOpacity style={styles.missedTaskButton}>
                    <Text style={styles.missedTaskButtonText}>Reschedule</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          </View>

          {/* <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Your Teams</Text>
            <TouchableOpacity style={styles.seeAllButton}>
              <Text style={styles.seeAllText}>See All</Text>
              <Feather name="chevron-right" size={16} color="#4a90e2" />
            </TouchableOpacity>
          </View>
          
          <FlatList
            data={userTeams}
            renderItem={renderTeamCard}
            keyExtractor={(item) => item.id}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.teamList}
          />
        </View> */}

        {/* Communities Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Communities</Text>
            <TouchableOpacity style={styles.seeAllButton} onPress={() => router.push("/(tabs)/communities")}>
              <Text style={styles.seeAllText}>Explore</Text>
              <Feather name="chevron-right" size={16} color="#4a90e2" />
            </TouchableOpacity>
          </View>
          
          <FlatList
            data={communities}
            renderItem={renderCommunityCard}
            keyExtractor={(item) => item.id}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.communityList}
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <Feather name="check-circle" size={48} color="#cbd5e1" />
                <Text style={styles.emptyText}>No tasks found</Text>
              </View>
            }
          />
        </View>


        </ScrollView>

        {/* Floating Add Button */}
        <TouchableOpacity style={styles.addButton} onPress={() => router.push("/Tasks/addTask")}>
          <MaterialIcons name="add" size={28} color="white" />
        </TouchableOpacity>
      </LinearGradient>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    // backgroundColor: '#f8fafc',
    backgroundColor: '#1e40af',
    paddingTop:30,
  },
  background: {
    flex: 1,
  },
  scrollContainer: {
    paddingBottom: 50,
  },
  sectionContainer: {
    marginHorizontal: 16,
    marginBottom: 24,
  },
  timeSection: {
    marginTop: 16,
  },
  timeContainer: {
    borderRadius: 20,
    padding: 20,
    shadowColor: '#1e3a8a',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 8,
  },
  timeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  timeBlock: {
    flex: 1,
  },
  timeText: {
    fontSize: 42,
    fontWeight: '600',
    color: 'white',
    marginBottom: 4,
  },
  dateText: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: 8,
  },
  calendarBlock: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 12,
    padding: 12,
    width: 160,
    height: 110,
  },
  calendarHeader: {
    marginBottom: 8,
  },
  calendarMonth: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  calendarDays: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  calendarDayHeader: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 12,
    width: 16,
    textAlign: 'center',
  },
  calendarDates: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  calendarDate: {
    width: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 4,
  },
  calendarDateText: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 12,
  },
  currentDate: {
    backgroundColor: 'white',
    borderRadius: 8,
    width: 20,
    height: 20,
  },
  currentDateText: {
    color: '#1e40af',
    fontWeight: 'bold',
  },
  // sectionHeader: {
  //   flexDirection: 'row',
  //   justifyContent: 'space-between',
  //   alignItems: 'center',
  //   marginBottom: 16,
  // },
  // sectionTitle: {
  //   fontSize: 20,
  //   fontWeight: '600',
  //   color: '#1e3a8a',
  // },
  // seeAllText: {
  //   color: '#4a90e2',
  //   fontSize: 14,
  // },
  tasksList: {
    paddingRight: 16,
  },
  taskCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 16,
    marginRight: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  taskContent: {
    flex: 1,
  },
  taskName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e3a8a',
    marginBottom: 4,
  },
  taskTime: {
    fontSize: 14,
    color: '#64748b',
    marginBottom: 4,
  },
  taskMinutes: {
    fontSize: 13,
    color: '#4a90e2',
    fontWeight: '500',
  },
  editButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(74, 144, 226, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  currentTaskCard: {
    backgroundColor: '#1e40af',
    shadowColor: '#1e40af',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  currentTaskName: {
    color: 'white',
  },
  currentTaskTime: {
    color: 'rgba(255, 255, 255, 0.8)',
  },
  currentTaskBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    marginTop: 4,
  },
  currentTaskBadgeText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '500',
  },
  missedTasksContainer: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  missedTask: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  missedTaskContent: {
    flex: 1,
  },
  missedTaskName: {
    fontSize: 15,
    fontWeight: '500',
    color: '#1e293b',
    marginBottom: 2,
  },
  missedTaskTime: {
    fontSize: 13,
    color: '#94a3b8',
  },
  missedTaskButton: {
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  missedTaskButtonText: {
    color: '#4a90e2',
    fontSize: 13,
    fontWeight: '500',
  },
  addButton: {
    position: 'absolute',
    bottom: 50,
    right: 30,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#1e40af',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 8,
  },

  profileSection: {
    flexDirection: 'row',
    padding: 24,
    paddingBottom: 16,
  },
  profileImageContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 3,
    borderColor: '#ffffff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
  },
  profileImage: {
    width: '100%',
    height: '100%',
    borderRadius: 37,
  },
  onlineIndicator: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#10b981',
    borderWidth: 2,
    borderColor: '#ffffff',
  },
  profileInfo: {
    flex: 1,
    marginLeft: 20,
    justifyContent: 'center',
  },
  greetingText: {
    fontSize: 16,
    color: '#64748b',
    marginBottom: 2,
  },
  userName: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1e293b',
  },
  userRole: {
    fontSize: 14,
    color: '#64748b',
    marginBottom: 12,
  },
  userStats: {
    flexDirection: 'row',
    marginTop: 8,
  },
  statCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginRight: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  statNumber: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1e40af',
  },
  statLabel: {
    fontSize: 12,
    color: '#64748b',
  },
  section: {
    marginTop: 16,
    paddingHorizontal: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1e293b',
  },
  seeAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  seeAllText: {
    color: '#4a90e2',
    fontSize: 14,
    fontWeight: '600',
    marginRight: 4,
  },
  teamList: {
    paddingRight: 24,
  },
  teamCard: {
    width: 180,
    padding: 16,
    borderRadius: 16,
    marginRight: 12,
    borderLeftWidth: 4,
    backgroundColor: '#ffffff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  teamHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  teamIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  teamName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1e293b',
    flexShrink: 1,
  },
  teamStats: {
    flexDirection: 'row',
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 16,
  },
  statText: {
    fontSize: 13,
    color: '#64748b',
    marginLeft: 4,
  },
  communityList: {
    paddingRight: 24,
  },
  communityCard: {
    width: 220,
    borderRadius: 16,
    marginRight: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
  communityImage: {
    width: '100%',
    height: 100,
  },
  communityContent: {
    padding: 16,
    backgroundColor: '#ffffff',
  },
  communityName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 8,
  },
  communityMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  communityCategory: {
    fontSize: 13,
    color: '#ffffff',
    backgroundColor: '#4a90e2',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    overflow: 'hidden',
  },
  memberCount: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  memberText: {
    fontSize: 13,
    color: '#64748b',
    marginLeft: 4,
  },
  communityBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(30, 64, 175, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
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
});
