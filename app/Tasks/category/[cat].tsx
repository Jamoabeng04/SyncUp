import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator,RefreshControl,SafeAreaView } from 'react-native';
import { Feather, MaterialIcons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback} from 'react';
import axios from 'axios';
import { useApi } from '@/hooks/useApi';
import { useAuth } from '@/contexts/AuthContext';
import * as SecureStore from 'expo-secure-store';


type TaskStatus = 'pending' | 'in-progress' | 'completed' | 'overdue' | 'missed';
type TaskSource = 'self' | 'team' | 'community';
type Task = {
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
  };

  type unCatTask = {
    id: string;
    title: string;
    category: string | null;
  };

const CategoryTasksPage = () => {
    const router = useRouter();
    const { cat } = useLocalSearchParams();
    const [tasks, setTasks] = useState<Task[]>([]);
    const [uncattasks, setUncatTasks] = useState<unCatTask[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [category, setcategory] = useState<string | null>(null);
    const fetchTasks = useCallback(async (isRefreshing = false) => {
      try {
        const token = await SecureStore.getItemAsync('authToken');
        if (isRefreshing) setRefreshing(true);
        else setLoading(true);
        
        if (!token) {
          setError('Not authenticated');
          return;
        }
  
        // Make sure cat is defined
        if (!cat) {
          setError('Category not specified');
          return;
        }
  
        const response = await axios.get<{category: string, results: Task[]}>(
          `http://192.168.0.184:8000/taskApi/categoryDetails/${cat}/`, 
          {
            headers: {
              'Authorization': `Token ${token}`,
            },
          }
        );
  
        setTasks(response.data.results || []);
        setcategory(response.data.category)
        setError(null);
      } catch (error) {
        console.error('Failed to fetch tasks:', error);
        setError('Failed to fetch tasks. Please try again.'); 
      } finally {
        if (isRefreshing) setRefreshing(false);
        else setLoading(false);
      }
    }, [cat]); // cat is now properly included in dependencies
  
    useEffect(() => {
      fetchTasks();
    }, [fetchTasks]); // Use fetchTasks as dependency
  
    const onRefresh = useCallback(() => {
      fetchTasks(true);
    }, [fetchTasks]);

    const getPriorityColor = (priority: string) => {
        switch(priority) {
          case 'high': return '#ef4444'; // Red
          case 'medium': return '#f59e0b'; // Amber
          case 'low': return '#10b981'; // Green
          default: return '#94a3b8'; // Gray
        }
      };

      const getStatusColor = (status: TaskStatus) => {
        switch(status) {
          case 'completed': return '#10b981';
          case 'in-progress': return '#3b82f6';
          case 'overdue': return '#ef4444';
          case 'missed': return '#991b1b'; 
          default: return '#64748b';
        }
      };

  const getTimeText = (task: Task) => {
    const now = new Date();
    const dueDate = new Date(task.duration_minutes);
    const diff = dueDate.getTime() - now.getTime();
    const diffHours = Math.floor(diff / (1000 * 60 * 60));
    const diffDays = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (diff < 0) {
      return { text: 'Overdue', style: styles.overdueText };
    } else if (diffHours < 24) {
      return { text: `Due in ${diffHours} hours`, style: styles.pendingText };
    } else if (diffDays < 7) {
      return { text: `Due in ${diffDays} days`, style: styles.pendingText };
    } else {
      return { text: `Due ${dueDate.toLocaleDateString()}`, style: styles.pendingText };
    }
  };

  const getSourceIcon = (source: Task['source']) => {
    switch (source) {
      case 'team': return <MaterialIcons name="groups" size={16} color="#64748b" />;
      case 'community': return <MaterialIcons name="public" size={16} color="#64748b" />;
      default: return <MaterialIcons name="person-outline" size={16} color="#64748b" />;
    }
  };

  const [showTaskSelector, setShowTaskSelector] = useState(false);
  const [uncategorizedTasks, setUncategorizedTasks] = useState<unCatTask[]>([]);
  const [selectedTasks, setSelectedTasks] = useState<string[]>([]);
  const fetchUncategorizedTasks = async () => {
    try {
      const token = await SecureStore.getItemAsync('authToken');
      const response = await axios.get<{count: number, results: unCatTask[]}>('http://192.168.0.184:8000/taskApi/tasklist/', {
      headers: {
          'Authorization': `Token ${token}`,
      },}
      );

      setUncatTasks(response.data.results  || []);

      const uncategorized = response.data.results.filter((task: unCatTask) =>  task.category === null || task.category === undefined || task.category === '');
      setUncategorizedTasks(uncategorized);

    } catch (error) {
      console.error('Error fetching uncategorized tasks:', error);
    }
  };

  const handleAddToCategory = async () => {
    try {
      const token = await SecureStore.getItemAsync('authToken');
      await axios.post(
        `http://192.168.0.184:8000/taskApi/catTask/${cat}/`,
        { task_ids: selectedTasks },
        { headers: { 'Authorization': `Token ${token}` } }
      );
      setShowTaskSelector(false);
      fetchTasks(); // Refresh the category tasks
      setSelectedTasks([]);
    } catch (error) {
      console.error('Error adding tasks to category:', error);
    }
  };

  const toggleTaskSelection = (taskId: string) => {
    setSelectedTasks(prev => 
      prev.includes(taskId) 
        ? prev.filter(id => id !== taskId) 
        : [...prev, taskId]
    );
  };



  const renderTaskItem = (task: Task) => {
    const { text, style } = getTimeText(task);
    const priorityColor = getPriorityColor(task.priority);
    
    return (
      <View key={task.id} style={[styles.taskCardContainer, { borderLeftColor: priorityColor }]}>
        <TouchableOpacity 
          style={styles.taskCard}
          onPress={() => router.push({
            pathname: "/Tasks/[id]",
            params: { id: task.id }
          })}
        >
          <View style={[styles.priorityIndicator, { backgroundColor: priorityColor }]} />
          
          <View style={styles.taskHeader}>
            <View style={[styles.statusIndicator, { backgroundColor: `${getStatusColor(task.status)}20` }]}>
              <View style={[styles.statusDot, { backgroundColor: getStatusColor(task.status) }]} />
              <Text style={[styles.statusText, { color: getStatusColor(task.status) }]}>
                {task.status.replace('-', ' ')}
              </Text>
            </View>
            
            <TouchableOpacity 
              style={styles.editButton}
              onPress={() => router.push("/(tabs)/tasks")}
            >
              <Feather name="edit-2" size={18} color="#64748b" />
            </TouchableOpacity>
          </View>
          
          <Text style={styles.taskTitle}>{task.title}</Text>
          
          <View style={styles.taskMeta}>
            <View style={styles.sourceContainer}>
              {getSourceIcon(task.source)}
              <Text style={styles.sourceText}>
                {task.source === 'self' ? 'Personal' : task.sourceName}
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
            
            {(task.status === 'pending' || task.status === 'in-progress') && (
              <TouchableOpacity 
                style={[
                  styles.statusButton,
                  task.status === 'pending' && styles.pendingButton,
                  task.status === 'in-progress' && styles.inProgressButton
                ]}
              >
                <Text style={styles.buttonText}>
                  {task.status === 'pending' ? 'Start' : 'Complete'}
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
    <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
            <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Feather name="chevron-left" size={24} color="#1e40af" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>{category} Tasks</Text>
            <View style={styles.headerRight} />
        </View>

        {/* Content */}
        {loading ? (
            <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#1e40af" />
            </View>
        ) : (
            <ScrollView style={styles.tasksContainer} refreshControl={
                <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                colors={['#1e40af']} // Use your primary color
                progressBackgroundColor="#ffffff"
                tintColor="#1e40af"
                />
            }>
            {tasks.length > 0 ? (
                tasks.map(renderTaskItem)
            ) : (
                <View style={styles.emptyState}>
                <Feather name="check-circle" size={48} color="#e2e8f0" />
                <Text style={styles.emptyText}>No tasks in this category</Text>
                <TouchableOpacity 
                    style={styles.addButton}
                    onPress={() => router.push("/Tasks/addTask")}
                >
                    <Feather name="plus" size={20} color="white" />
                    <Text style={styles.addButtonText}>Add Task</Text>
                </TouchableOpacity>
                </View>
            )}
            </ScrollView>
        )}

            <View style={styles.addTaskContainer}>
                <TouchableOpacity 
                style={styles.addTaskButton}
                onPress={() => {
                    fetchUncategorizedTasks();
                    setShowTaskSelector(true);
                }}
                >
                <Feather name="plus" size={20} color="white" />
                <Text style={styles.addTaskText}>Add Task to {category}</Text>
                </TouchableOpacity>
            </View>


            {showTaskSelector && (
            <View style={styles.modalOverlay}>
            <View style={styles.taskSelector}>
            <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Select Tasks to Add</Text>
                <TouchableOpacity 
                style={styles.closeButton}
                onPress={() => {
                    setShowTaskSelector(false);
                    setSelectedTasks([]);
                }}
                >
                <Feather name="x" size={24} color="#64748b" />
                </TouchableOpacity>
            </View>
                <ScrollView style={styles.taskList}>
                {uncategorizedTasks.length > 0 ? (
                    uncategorizedTasks.map(task => (
                    <TouchableOpacity
                        key={task.id}
                        style={[
                        styles.taskItem,
                        selectedTasks.includes(task.id) && styles.selectedTaskItem
                        ]}
                        onPress={() => toggleTaskSelection(task.id)}
                    >
                        <Text style={styles.taskTitle}>{task.title}</Text>
                        {selectedTasks.includes(task.id) && (
                        <Feather name="check" size={20} color="#1e40af" />
                        )}
                    </TouchableOpacity>
                    ))
                ) : (
                    <Text style={styles.emptyText}>No uncategorized tasks found</Text>
                )}
                </ScrollView>

                <View style={styles.modalButtons}>
                    <TouchableOpacity 
                    style={styles.cancelButton}
                    onPress={() => {
                        setShowTaskSelector(false);
                        setSelectedTasks([]);
                    }}
                    >
                    <Text style={styles.cancelButtonText}>Cancel</Text>
                    </TouchableOpacity>
                    
                    <TouchableOpacity 
                    style={styles.secondaryButton}
                    onPress={() => router.push("/Tasks/addTask")}
                    >
                    <Text style={styles.secondaryButtonText}>Create New</Text>
                    </TouchableOpacity>
                    
                    <TouchableOpacity 
                    style={[
                        styles.primaryButton,
                        selectedTasks.length === 0 && styles.disabledButton
                    ]}
                    onPress={handleAddToCategory}
                    disabled={selectedTasks.length === 0}
                    >
                    <Text style={styles.primaryButtonText}>
                        Add ({selectedTasks.length})
                    </Text>
                    </TouchableOpacity>
                </View>
            </View>
            </View>
            )}
    </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1e40af',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1e293b',
  },
  headerRight: {
    width: 40,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tasksContainer: {
    backgroundColor: '#f8fafc',
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
    marginTop: 40,
  },
  emptyText: {
    fontSize: 16,
    color: '#94a3b8',
    marginTop: 16,
  },
  taskCardContainer: {
    borderRadius: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
    borderLeftWidth: 4,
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
  taskMeta2: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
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
  statusButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
  },
  pendingButton: {
    backgroundColor: '#EFF6FF',
  },
  inProgressButton: {
    backgroundColor: '#ECFDF5',
  },
  overdueText: {
    color: '#ef4444',
    fontWeight: 'bold',
  },
  pendingText: {
    color: '#3b82f6',
  },
  buttonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1E40AF',
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#1e40af',
  },
  addButtonText: {
    color: 'white',
    fontWeight: '600',
    marginLeft: 8,
  },
  addTaskContainer: {
    paddingHorizontal: 20,
    marginBottom: 5,
  },
  addTaskButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1e40af',
    paddingVertical: 14,
    borderRadius: 8,
    gap: 8,
  },
  addTaskText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 16,
  },








  modalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  taskSelector: {
    width: '100%',
    maxHeight: '80%',
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
    color: '#1e293b',
  },
  taskList: {
    maxHeight: '70%',
    marginBottom: 16,
  },
  taskItem: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  selectedTaskItem: {
    backgroundColor: '#f0f4f8',
  },
//   taskTitle: {
//     fontSize: 16,
//     color: '#1e293b',
//   },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  primaryButton: {
    flex: 1,
    backgroundColor: '#1e40af',
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: 'white',
    fontWeight: '600',
  },
  secondaryButton: {
    flex: 1,
    backgroundColor: '#f1f5f9',
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: '#1e40af',
    fontWeight: '600',
  },
//   emptyText: {
//     textAlign: 'center',
//     color: '#64748b',
//     padding: 20,
//   },

modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  closeButton: {
    padding: 4,
  },
//   modalButtons: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     gap: 8,
//   },
  cancelButton: {
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    flex: 1,
  },
  cancelButtonText: {
    color: '#64748b',
    fontWeight: '600',
  },
  disabledButton: {
    opacity: 0.6,
  },
});

export default CategoryTasksPage;


























