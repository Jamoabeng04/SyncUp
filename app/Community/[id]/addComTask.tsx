import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, Modal, StatusBar, Alert, Platform, Image } from 'react-native';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialIcons, Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { useAuth } from '@/contexts/AuthContext';

type TaskStatus = 'pending' | 'in-progress' | 'completed' | 'overdue';
type TaskPriority = 'low' | 'medium' | 'high';

// interface Community {
//     id: string;
//     name: string;
//     description: string;
//     member_count: number;
//     profile_image?: string;
//     banner_image?: string;
//     primary_color?: string;
//     secondary_color?: string;
// }
  
interface PickerItem<T extends string> {
    label: string;
    value: T;
    icon: keyof typeof MaterialCommunityIcons.glyphMap;
    color: string;
}

const CommunityTaskCreationScreen = () => {
  const router = useRouter();
  const { user } = useAuth();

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
  
  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(new Date());
  const [startTime, setStartTime] = useState(new Date());
  const [endTime, setEndTime] = useState(new Date(new Date().setHours(new Date().getHours() + 1)));
  const [status, setStatus] = useState<TaskStatus>('pending');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  // const [community, setCommunity] = useState<Community | null>(null);
  
  // UI states
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [currentPickerMode, setCurrentPickerMode] = useState<'date' | 'time'>('date');
  const [currentTimeField, setCurrentTimeField] = useState<'start' | 'end'>('start');
  const [showStatusPicker, setShowStatusPicker] = useState(false);
  const [showPriorityPicker, setShowPriorityPicker] = useState(false);

  // Color scheme based on community or default
  const colors = {
    primary:  '#4361ee',
    secondary:  '#3f37c9',
    accent: '#f72585',
    success: '#4cc9f0',
    warning: '#f8961e',
    danger: '#f94144',
    background: '#f8f9fa',
    card: '#ffffff',
    text: '#212529',
    muted: '#6c757d'
  };

  // Fetch community details
  // useEffect(() => {
  //   const fetchCommunity = async () => {
  //     try {
  //       const token = await SecureStore.getItemAsync('authToken');
  //       const response = await fetch(`http://192.168.0.184:8000/ComApi/comDetails/${communityId}/`, {
  //         headers: {
  //           'Authorization': `Token ${token}`
  //         }
  //       });
  //       const data = await response.json();
  //       setCommunity(data);
  //     } catch (error) {
  //       console.error('Failed to fetch community:', error);
  //     }
  //   };
    
  //   if (communityId) {
  //       fetchCommunity();
  //   }
  // }, [communityId]);

  // Status and priority configurations
  
  
  const statusItems: PickerItem<TaskStatus>[] = [
    { label: "Pending", value: "pending", icon: "clock", color: colors.muted },
    { label: "In Progress", value: "in-progress", icon: "run-fast", color: colors.primary },
    { label: "Completed", value: "completed", icon: "check-circle", color: colors.success },
    { label: "Overdue", value: "overdue", icon: "alert-circle", color: colors.danger }
  ];

  const priorityItems: PickerItem<TaskPriority>[] = [
    { label: "Low Priority", value: "low", icon: "chevron-down", color: colors.success },
    { label: "Medium Priority", value: "medium", icon: "minus", color: colors.warning },
    { label: "High Priority", value: "high", icon: "chevron-up", color: colors.danger }
  ];

  const currentStatus = statusItems.find(item => item.value === status);
  const currentPriority = priorityItems.find(item => item.value === priority);

  // Handle form submission
  const handleSubmit = async () => {
    if (!title || !description) {
      Alert.alert('Missing Information', 'Please fill in all required fields');
      return;
    }

    try {
      const token = await SecureStore.getItemAsync('authToken');
      const response = await fetch('http://192.168.0.184:8000/ComApi/addComTask/', {
        method: 'POST',
        headers: {
          'Authorization': `Token ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          title,
          description,
          date: date.toISOString().split('T')[0],
          startTime: startTime.toTimeString().split(' ')[0],
          endTime: endTime.toTimeString().split(' ')[0],
          task_status: status,
          priority,
          community_id: id
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create task');
      }

      Alert.alert('Success', `Task created for ${community?.name || 'the community'}`);
      router.back();
    } catch (error) {
      console.error('Error:', error);
      Alert.alert('Error', 'Failed to create task');
    }
  };

  // Date/Time picker handlers
  const handleDateChange = (_event: DateTimePickerEvent, selectedDate?: Date) => {
    setShowDatePicker(Platform.OS === 'ios');
    if (selectedDate) {
      setDate(selectedDate);
      // Adjust end time if it becomes earlier than start time
      if (selectedDate.toDateString() === endTime.toDateString() && startTime > endTime) {
        setEndTime(new Date(selectedDate.setHours(startTime.getHours() + 1)));
      }
    }
  };

  const handleTimeChange = (_event: DateTimePickerEvent, selectedTime?: Date) => {
    setShowTimePicker(Platform.OS === 'ios');
    if (selectedTime) {
      if (currentTimeField === 'start') {
        setStartTime(selectedTime);
        // Auto-adjust end time if earlier than start
        if (selectedTime > endTime) {
          setEndTime(new Date(selectedTime.getTime() + 3600000)); // +1 hour
        }
      } else {
        setEndTime(selectedTime);
      }
    }
  };

  // Formatting functions
  const formatDate = (date: Date) => {
    return date.toLocaleDateString([], { 
      weekday: 'short', 
      month: 'short', 
      day: 'numeric',
      year: 'numeric'
    });
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString([], { 
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  };

  // Picker modal component
  const PickerModal = <T extends string>({
    visible,
    title,
    items,
    selectedValue,
    onSelect,
    onClose,
  }: {
    visible: boolean;
    title: string;
    items: Array<PickerItem<T>>;
    selectedValue: T;
    onSelect: (value: T) => void;
    onClose: () => void;
  }) => {
    return (
      <Modal visible={visible} transparent={true} animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{title}</Text>
              <TouchableOpacity onPress={onClose}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            
            <ScrollView>
              {items.map((item) => (
                <TouchableOpacity
                  key={String(item.value)}
                  style={[
                    styles.modalItem,
                    selectedValue === item.value && { 
                      backgroundColor: '#f0f7ff',
                      borderLeftWidth: 4,
                      borderLeftColor: item.color
                    }
                  ]}
                  onPress={() => {
                    onSelect(item.value);
                    onClose();
                  }}
                >
                  <MaterialCommunityIcons 
                    name={item.icon} 
                    size={20} 
                    color={selectedValue === item.value ? item.color : colors.muted} 
                  />
                  <Text style={[
                    styles.modalItemText,
                    selectedValue === item.value && { color: colors.text, fontWeight: '600' }
                  ]}>
                    {item.label}
                  </Text>
                  {selectedValue === item.value && (
                    <Ionicons name="checkmark" size={20} color={item.color} />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
      
      {/* Custom Header with Community Image */}
      <View style={styles.headerContainer}>
        {community?.banner_image ? (
          <Image 
            source={{ uri: community.banner_image }} 
            style={styles.headerBackgroundImage}
            resizeMode="cover"
          />
        ) : (
          <LinearGradient
            colors={[colors.primary, colors.secondary]}
            style={styles.headerBackground}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          />
        )}
        
        <View style={styles.headerContent}>
          <TouchableOpacity 
            onPress={() => router.back()} 
            style={[styles.backButton, { backgroundColor: 'rgba(255,255,255,0.2)' }]}
          >
            <Ionicons name="chevron-back" size={28} color="white" />
          </TouchableOpacity>
          
          <View style={styles.headerTextContainer}>
            <Text style={styles.headerTitle}>Create Task</Text>
            {community && (
              <Text style={styles.communityName}>{community.name}</Text>
            )}
          </View>
        </View>
      </View>

      <ScrollView 
        contentContainerStyle={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
      >
        {/* Community Info Card */}
        {community && (
          <View style={[styles.communityCard, { backgroundColor: colors.card }]}>
            <View style={styles.communityInfo}>
              {community.banner_image? (
                <Image 
                  source={{ uri: community.banner_image }} 
                  style={styles.communityAvatar}
                />
              ) : (
                <View style={[styles.communityAvatar, { backgroundColor: colors.primary }]}>
                  <Text style={styles.communityInitial}>
                    {community.name.charAt(0).toUpperCase()}
                  </Text>
                </View>
              )}
              
              <View style={styles.communityText}>
                <Text style={[styles.communityTitle, { color: colors.text }]}>
                  {community.name}
                </Text>
                <Text style={[styles.communityMembers, { color: colors.muted }]}>
                  {community.member_count} members will receive this task
                </Text>
              </View>
            </View>
            
            <Text style={[styles.communityDescription, { color: colors.muted }]}>
              {community.des}
            </Text>
          </View>
        )}

        {/* Task Form */}
        <View style={[styles.formCard, { backgroundColor: colors.card }]}>
          {/* Task Title */}
          <View style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: colors.muted }]}>Task Title</Text>
            <TextInput
              style={[styles.input, { color: colors.text, backgroundColor: colors.background }]}
              placeholder="What needs to be done?"
              placeholderTextColor={colors.muted}
              value={title}
              onChangeText={setTitle}
            />
          </View>

          {/* Task Description */}
          <View style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: colors.muted }]}>Description</Text>
            <TextInput
              style={[
                styles.input, 
                styles.textArea, 
                { 
                  color: colors.text, 
                  backgroundColor: colors.background,
                }
              ]}
              placeholder="Add details for community members..."
              placeholderTextColor={colors.muted}
              multiline
              numberOfLines={4}
              value={description}
              onChangeText={setDescription}
            />
          </View>

          {/* Priority Selection */}
          <View style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: colors.muted }]}>Priority</Text>
            <TouchableOpacity 
              style={[
                styles.pickerButton, 
                { backgroundColor: colors.background }
              ]}
              onPress={() => setShowPriorityPicker(true)}
            >
              <MaterialCommunityIcons 
                name={currentPriority?.icon || 'equal'} 
                size={20} 
                color={currentPriority?.color || colors.warning} 
              />
              <Text style={[styles.pickerButtonText, { color: colors.text }]}>
                {currentPriority?.label}
              </Text>
              <Feather name="chevron-down" size={20} color={colors.muted} />
            </TouchableOpacity>
          </View>

          {/* Schedule Section */}
          <View style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: colors.muted }]}>Schedule</Text>
            
            {/* Date Picker */}
            <TouchableOpacity 
              style={[
                styles.pickerButton, 
                { backgroundColor: colors.background, marginBottom: 12 }
              ]}
              onPress={() => {
                setCurrentPickerMode('date');
                setShowDatePicker(true);
              }}
            >
              <MaterialIcons name="event" size={20} color={colors.primary} />
              <Text style={[styles.pickerButtonText, { color: colors.text }]}>
                {formatDate(date)}
              </Text>
            </TouchableOpacity>
            
            {/* Time Pickers */}
            <View style={styles.timePickerRow}>
              <TouchableOpacity 
                style={[
                  styles.timePickerButton, 
                  { backgroundColor: colors.background }
                ]}
                onPress={() => {
                  setCurrentTimeField('start');
                  setCurrentPickerMode('time');
                  setShowTimePicker(true);
                }}
              >
                <MaterialIcons name="access-time" size={20} color={colors.primary} />
                <Text style={[styles.pickerButtonText, { color: colors.text }]}>
                  {formatTime(startTime)}
                </Text>
              </TouchableOpacity>
              
              <View style={styles.timeSeparator}>
                <Text style={{ color: colors.muted }}>to</Text>
              </View>
              
              <TouchableOpacity 
                style={[
                  styles.timePickerButton, 
                  { backgroundColor: colors.background }
                ]}
                onPress={() => {
                  setCurrentTimeField('end');
                  setCurrentPickerMode('time');
                  setShowTimePicker(true);
                }}
              >
                <MaterialIcons name="access-time" size={20} color={colors.primary} />
                <Text style={[styles.pickerButtonText, { color: colors.text }]}>
                  {formatTime(endTime)}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Status Selection */}
          <View style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: colors.muted }]}>Status</Text>
            <TouchableOpacity 
              style={[
                styles.pickerButton, 
                { backgroundColor: colors.background }
              ]}
              onPress={() => setShowStatusPicker(true)}
            >
              <MaterialCommunityIcons 
                name={currentStatus?.icon || 'clock'} 
                size={20} 
                color={currentStatus?.color || colors.muted} 
              />
              <Text style={[styles.pickerButtonText, { color: colors.text }]}>
                {currentStatus?.label}
              </Text>
              <Feather name="chevron-down" size={20} color={colors.muted} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Submit Button */}
        <TouchableOpacity 
          style={[styles.submitButton, { shadowColor: colors.primary }]}
          onPress={handleSubmit}
          activeOpacity={0.9}
        >
          <LinearGradient
            colors={[colors.primary, colors.secondary]}
            style={styles.submitButtonGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <Text style={styles.submitButtonText}>Create Community Task</Text>
            <Feather name="users" size={20} color="white" />
          </LinearGradient>
        </TouchableOpacity>
      </ScrollView>

      {/* Date/Time Pickers */}
      {(showDatePicker || showTimePicker) && (
        <View style={styles.pickerContainer}>
          <DateTimePicker
            value={currentPickerMode === 'date' ? date : currentTimeField === 'start' ? startTime : endTime}
            mode={currentPickerMode}
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            onChange={currentPickerMode === 'date' ? handleDateChange : handleTimeChange}
            minimumDate={new Date()}
            textColor={colors.text}
            accentColor={colors.primary}
          />
          
          {Platform.OS === 'ios' && (
            <TouchableOpacity 
              style={styles.pickerDoneButton}
              onPress={() => {
                setShowDatePicker(false);
                setShowTimePicker(false);
              }}
            >
              <Text style={styles.pickerDoneButtonText}>Done</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Status Picker Modal */}
      <PickerModal
        visible={showStatusPicker}
        title="Select Status"
        onClose={() => setShowStatusPicker(false)}
        items={statusItems}
        selectedValue={status}
        onSelect={setStatus}
      />

      {/* Priority Picker Modal */}
      <PickerModal
        visible={showPriorityPicker}
        title="Select Priority"
        onClose={() => setShowPriorityPicker(false)}
        items={priorityItems}
        selectedValue={priority}
        onSelect={setPriority}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  headerContainer: {
    height: 180,
    width: '100%',
    position: 'relative',
  },
  headerBackground: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  headerBackgroundImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  headerContent: {
    position: 'absolute',
    top: 40,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTextContainer: {
    flex: 1,
    marginLeft: 12,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: 'white',
    textShadowColor: 'rgba(0,0,0,0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  communityName: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.9)',
    textShadowColor: 'rgba(0,0,0,0.2)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  scrollContainer: {
    padding: 16,
    paddingBottom: 40,
  },
  communityCard: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  communityInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  communityAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  communityInitial: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'white',
  },
  communityText: {
    flex: 1,
  },
  communityTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 4,
  },
  communityMembers: {
    fontSize: 13,
  },
  communityDescription: {
    fontSize: 14,
    lineHeight: 20,
  },
  formCard: {
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  input: {
    borderWidth: 1,
    borderColor: '#e9ecef',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    fontWeight: '500',
  },
  textArea: {
    height: 120,
    textAlignVertical: 'top',
  },
  pickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  pickerButtonText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '500',
    marginLeft: 12,
  },
  timePickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  timePickerButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  timeSeparator: {
    width: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  submitButton: {
    borderRadius: 14,
    overflow: 'hidden',
    shadowColor: '#4361ee',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  submitButtonGradient: {
    padding: 18,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  submitButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700',
    marginRight: 10,
    letterSpacing: 0.5,
  },
  pickerContainer: {
    backgroundColor: 'white',
    padding: 20,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  pickerDoneButton: {
    padding: 16,
    backgroundColor: '#4361ee',
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 10,
  },
  pickerDoneButtonText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 16,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: 'white',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '70%',
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  modalItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 10,
    marginBottom: 8,
  },
  modalItemText: {
    flex: 1,
    fontSize: 16,
    marginLeft: 12,
    color: '#6c757d',
  },
});

export default CommunityTaskCreationScreen;