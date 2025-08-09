import React from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  Image,Alert,
} from 'react-native';
import { Feather, MaterialIcons, AntDesign, Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import AddReminderModal from '@/components/reminderModal'; 
import axios from 'axios';

interface Task {
    id: string;
    title: string;
    description: string;
    status: string;
    startTime: string;
    endTime: string;
    date: string;
    category: string;
    priority: string,
    reminders: [
      {
        id:string;
        time:string;
        notified:boolean;
      }
    ],
      notes: [
        { id: '1', title: 'Client requirements', content: 'Client asked for additional features in the proposal', date: '2023-06-14', color: '#E3F2FD' },
        { id: '2', title: 'Budget notes', content: 'Need to confirm with finance team about the budget limits', date: '2023-06-13', color: '#E8F5E9' },
      ],
}


const TaskDetailsScreen = () => {
    const { id } = useLocalSearchParams();
    const router = useRouter();
    const [isModalVisible, setIsModalVisible] = useState(false);
    const [notificationId, setnotificationId] = useState('');
    const [date, setDate] = useState(new Date());
    const [time, setTime] = useState(new Date());
  // Mock data
  const user = {
    name: "Alex Johnson",
    profileImage: "https://randomuser.me/api/portraits/men/32.jpg",
  };

  const [task, setTask] = useState<Task | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchTask = async () => {
    try {
      const response = await fetch(`http://192.168.0.184:8000/taskApi/taskDetails/${id}/`);
      const data = await response.json();
      setTask(data);
    } catch (error) {
      console.error("Failed to fetch task:", error);
    } finally {
      setLoading(false);
    }
  };
  
  useEffect(() => {
    fetchTask();
  }, [id]);
  
  if (!task) {
    return <Text>Task not found</Text>; // Handle null case
  }
  

  // Helper functions
  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };
  

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
  };

  const getStatusColor = () => {
    switch(task.status) {
      case 'completed': return '#10b981';
      case 'in-progress': return '#3b82f6';
      case 'overdue': return '#ef4444';
      default: return '#64748b';
    }
  };



  const handleSubmit = async() => {
    if (!date|| !time) {
      Alert.alert('Missing Information', 'Please fill in all required fields');
      return;
    }
    try{
      const token = await SecureStore.getItemAsync('authToken');
      if (!token) {
        throw new Error('Authentication token not found');
      }
      const response = await fetch(`http://192.168.0.184:8000/taskApi/createReminder/${id}/`, {
        method: 'POST',
        headers: {
          'Authorization': `Token ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          date: date.toISOString().split('T')[0],
          time: time.toTimeString().split(' ')[0],
          pk: id
        })
      });
      if(response.ok){
        Alert.alert('Success', `Reminder created`);
        fetchTask()
      }else{
          console.error('Failed to create reminder');
        }
      // router.back();
    }catch (error) {
      console.error('Error:', error);
      Alert.alert('Error', 'Failed to create reminder');
    }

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
        fetchTask(); // Assuming you have a function to fetch updated tasks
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
        fetchTask(); // Assuming you have a function to fetch updated tasks
      } else {
        console.error('Failed to start task');
      }
    }
    catch (error) {
      console.error('Error:', error);
      Alert.alert('Error', 'Failed to create task');
    }
  };
  const deleteTask = async (taskId: string) => {
    try {
      const token = await SecureStore.getItemAsync('authToken');
      await axios.delete(`http://192.168.0.184:8000/taskApi/deleteTask/${taskId}/`, {
        headers: {
          Authorization: `Token ${token}`,
        },
      });
      router.push('/(tabs)/tasks')
    } catch (error) {
      console.error('Delete failed:', error);
      throw error;
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        colors={['#f5f9ff', '#e6f0ff']}
        style={styles.background}
      >
        {/* Enhanced Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Feather name="arrow-left" size={28} color="#1e3a8a" />
          </TouchableOpacity>
          
          <View style={styles.headerRight}>
            <TouchableOpacity style={styles.editButton}>
              <Feather name="edit-3" size={24} color="#4a90e2" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.profileButton}>
              <Image source={{ uri: user.profileImage }} style={styles.profileImage} />
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContainer}>
          {/* Task Title with Enhanced Status */}
          <View style={styles.titleContainer}>
            <Text style={styles.taskTitle}>{task.title}</Text>
            <View style={[styles.statusContainer, { backgroundColor: `${getStatusColor()}20` }]}>
              <View style={[styles.statusDot, { backgroundColor: getStatusColor() }]} />
              <Text style={[styles.statusText, { color: getStatusColor() }]}>
                {task.status.replace('-', ' ')}
              </Text>
            </View>
          </View>

          {/* Date and Time Section */}
          <View style={styles.timeDateContainer}>
            <View style={styles.dateBox}>
              <Ionicons name="calendar" size={22} color="#4a90e2" />
              <Text style={styles.dateText}>{formatDate(task.date)}</Text>
            </View>
            
            <View style={styles.timeBox}>
              <MaterialIcons name="access-time" size={24} color="#4a90e2" />
              <Text style={styles.timeText}>
                {/* {formatTime(task.startTime)} - {formatTime(task.endTime)} */}
                {task.startTime} - {task.endTime}
              </Text>
            </View>
          </View>

          {/* Priority and Category */}
          <View style={styles.detailsRow}>
            <View style={styles.detailBox}>
              <Text style={styles.detailLabel}>Priority</Text>
              <View style={styles.priorityBadge}>
                <View style={[
                  styles.priorityDot, 
                  { 
                    backgroundColor: task.priority === 'high' ? '#ef4444' : 
                                    task.priority === 'medium' ? '#f59e0b' : '#10b981' 
                  }
                ]} />
                <Text style={styles.priorityText}>{task.priority}</Text>
              </View>
            </View>
            
            <View style={styles.detailBox}>
              <Text style={styles.detailLabel}>Category</Text>
              <View style={styles.categoryBadge}>
                <Text style={styles.categoryText}>{task.category}</Text>
              </View>
            </View>
          </View>

          {/* Enhanced Description Section */}
          <View style={styles.sectionContainer}>
            <View style={styles.sectionHeader}>
              <Feather name="align-left" size={22} color="#4a90e2" />
              <Text style={styles.sectionTitle}>Description</Text>
            </View>
            <Text style={styles.descriptionText}>{task.description}</Text>
          </View>

          {/* Enhanced Reminders Section */}
          <View style={styles.sectionContainer}>
            <View style={styles.sectionHeader}>
              <Ionicons name="notifications" size={22} color="#4a90e2" />
              <Text style={styles.sectionTitle}>Reminders</Text>
            </View>
            {task.reminders?.map(reminder => (
              <View key={reminder.id} style={styles.reminderItem}>
                <Ionicons 
                  name={reminder.notified ? "notifications" : "notifications-off"} 
                  size={20} 
                  color={reminder.notified ? "#4a90e2" : "#94a3b8"} 
                />
                <Text style={[
                  styles.reminderText,
                  !reminder.notified && styles.disabledReminder
                ]}>
                  {reminder.time}
                </Text>
                <TouchableOpacity style={styles.reminderToggle}>
                  <Feather 
                    name={reminder.notified ? "toggle-right" : "toggle-left"} 
                    size={28} 
                    color={reminder.notified ? "#4a90e2" : "#cbd5e1"} 
                  />
                </TouchableOpacity>
              </View>
            ))}
            <TouchableOpacity style={styles.addButton} onPress={() => setIsModalVisible(true)}>
              <Feather name="plus" size={18} color="#4a90e2" />
              <Text style={styles.addButtonText}>Add reminder</Text>
            </TouchableOpacity>
          </View>
          <AddReminderModal
            visible={isModalVisible}
            onClose={() => setIsModalVisible(false)}
            taskStartTime={task.startTime}
            onSubmit={handleSubmit}
          />

          {/* Enhanced Notes Section */}
          <View style={styles.sectionContainer}>
            <View style={styles.sectionHeader}>
              <Feather name="file-text" size={22} color="#4a90e2" />
              <Text style={styles.sectionTitle}>Notes </Text> {/*  ({task.notes.length}) */}
            </View>
            {task.notes?.map(note => (
              <View key={note.id} style={[styles.noteCard, { backgroundColor: note.color }]}>
                <Text style={styles.noteTitle}>{note.title}</Text>
                <Text style={styles.noteDate}>{formatDate(note.date)}</Text>
                <Text style={styles.noteContent} numberOfLines={2}>
                  {note.content}
                </Text>
              </View>
            ))}
            <TouchableOpacity style={styles.addButton}>
              <Feather name="plus" size={18} color="#4a90e2" />
              <Text style={styles.addButtonText}>Add note</Text>
            </TouchableOpacity>
          </View>

          {/* Enhanced Action Buttons - Icon Only */}
          <View style={styles.actionsContainer}>
            
            
          {task.status === 'in-progress' || task.status === 'overdue' ? (
              <TouchableOpacity 
                style={[styles.actionButton, styles.completeButton]}
                onPress={() => handleComplete(task.id)}
              >
                <AntDesign name="closecircle" size={28} color="#10b981" />
              </TouchableOpacity>
            ) : null}

            {task.status === 'pending' ? (
              <TouchableOpacity 
                style={[styles.actionButton, styles.completeButton]}
                onPress={() => handleStart(task.id)}
              >
                <AntDesign name="checkcircle" size={28} color="#ef4444" /> {/* Red X icon */}
              </TouchableOpacity>
            ) : null}
            
            <TouchableOpacity style={[styles.actionButton, styles.editButton]}>
              <Feather name="edit" size={28} color="#4a90e2" />
            </TouchableOpacity>
            
            <TouchableOpacity style={[styles.actionButton, styles.deleteButton]} onPress={() => deleteTask(task.id)}>
              <Feather name="trash-2" size={28} color="#ef4444" />
            </TouchableOpacity>
          </View>
        </ScrollView>
      </LinearGradient>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1e40af',
  },
  background: {
    flex: 1,
  },
  scrollContainer: {
    paddingBottom: 30,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    paddingBottom: 10,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    padding: 8,
  },
  editButton: {
    padding: 8,
    marginRight: 15,
    backgroundColor: 'rgba(74, 144, 226, 0.1)',
  },
  profileButton: {
    padding: 4,
  },
  profileImage: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 2,
    borderColor: 'white',
  },
  titleContainer: {
    paddingHorizontal: 24,
    marginBottom: 20,
    marginTop: 10,
  },
  taskTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#1e293b',
    marginBottom: 12,
  },
  statusContainer: {
    flexDirection: 'row',
    alignSelf: 'flex-start',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    alignItems: 'center',
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 8,
  },
  statusText: {
    fontSize: 16,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  timeDateContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    marginBottom: 20,
  },
  dateBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 14,
    flex: 1,
    marginRight: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  timeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 14,
    flex: 1,
    marginLeft: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  dateText: {
    fontSize: 17,
    fontWeight: '600',
    color: '#1e293b',
    marginLeft: 12,
  },
  timeText: {
    fontSize: 17,
    fontWeight: '600',
    color: '#1e293b',
    marginLeft: 12,
  },
  detailsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    marginBottom: 24,
  },
  detailBox: {
    width: '48%',
  },
  detailLabel: {
    fontSize: 15,
    color: '#64748b',
    marginBottom: 10,
  },
  priorityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    backgroundColor: 'white',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  priorityDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 10,
  },
  priorityText: {
    fontSize: 16,
    fontWeight: '600',
    textTransform: 'capitalize',
    color: '#1e293b',
  },
  categoryBadge: {
    backgroundColor: 'rgba(30, 64, 175, 0.1)',
    padding: 12,
    borderRadius: 12,
  },
  categoryText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e40af',
  },
  sectionContainer: {
    paddingHorizontal: 24,
    marginBottom: 28,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 18,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1e3a8a',
    marginLeft: 12,
  },
  descriptionText: {
    fontSize: 16,
    lineHeight: 24,
    color: '#334155',
    paddingHorizontal: 8,
  },
  reminderItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  reminderText: {
    flex: 1,
    fontSize: 16,
    color: '#334155',
    marginLeft: 14,
  },
  disabledReminder: {
    color: '#94a3b8',
  },
  reminderToggle: {
    marginLeft: 10,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginTop: 8,
    backgroundColor: 'white',
  },
  addButtonText: {
    fontSize: 16,
    color: '#4a90e2',
    fontWeight: '500',
    marginLeft: 12,
  },
  noteCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  noteTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 6,
  },
  noteDate: {
    fontSize: 13,
    color: '#64748b',
    marginBottom: 10,
  },
  noteContent: {
    fontSize: 15,
    color: '#334155',
    lineHeight: 22,
  },
  actionsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 24,
    marginTop: 20,
    marginBottom: 10,
  },
  actionButton: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  completeButton: {
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
  },
  deleteButton: {
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
  },
  shareButton: {
    backgroundColor: 'rgba(139, 92, 246, 0.1)',
  },
});

export default TaskDetailsScreen;