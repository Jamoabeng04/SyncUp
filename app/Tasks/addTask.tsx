import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, Modal, StatusBar, Platform, Alert } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialIcons, Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '@/contexts/AuthContext';

type TaskStatus = 'pending' | 'in-progress' | 'completed' | 'overdue';
type TaskPriority = 'low' | 'medium' | 'high';

export default function TaskCreationScreen() {
  const router = useRouter();
  
  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(new Date());
  const [startTime, setStartTime] = useState(new Date());
  const [endTime, setEndTime] = useState(new Date(new Date().setHours(new Date().getHours() + 1)));
  const [status, setStatus] = useState<TaskStatus>('pending');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  
  // Picker visibility states
  const [activePicker, setActivePicker] = useState<'date' | 'start' | 'end' | 'status' | 'priority' | null>(null);

  // Color scheme
  const colors = {
    primary: '#4361ee',
    primaryLight: '#4895ef',
    secondary: '#3f37c9',
    accent: '#f72585',
    success: '#4cc9f0',
    warning: '#f8961e',
    danger: '#f94144',
    background: '#f8f9fa',
    card: '#ffffff',
    text: '#212529',
    muted: '#6c757d'
  };

  const statusConfig = {
    pending: { color: colors.muted, icon: 'clock' },
    'in-progress': { color: colors.primary, icon: 'activity' },
    completed: { color: colors.success, icon: 'check-circle' },
    overdue: { color: colors.danger, icon: 'alert-circle' }
  };

  const priorityConfig = {
    low: { color: colors.success, label: 'Low' },
    medium: { color: colors.warning, label: 'Medium' },
    high: { color: colors.danger, label: 'High' }
  };

  const handleSubmit = async () => {
    try {
      const token = await SecureStore.getItemAsync('authToken');
      const response = await fetch('http://192.168.0.184:8000/taskApi/addTask/', {
          method: 'POST',
          headers: {
              'Authorization': `Token ${token}`,
              'Content-Type': 'application/json'
          },
          body: JSON.stringify({title:title,
              description:description,
              date: new Date(date).toISOString().split('T')[0], 
              startTime: new Date(startTime).toISOString().split('T')[1].split('.')[0],
              endTime:new Date(endTime).toISOString().split('T')[1].split('.')[0],
              task_status:status, 
              priority:priority})
      });

      if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || 'Request failed');
        }

      const data = await response.json();
      if (data){
          console.log('Task created:', data.task.title);
          Alert.alert('Success', `Welcome  ${data.task.title}`);
          router.back();
      }}
    catch (error) {
        console.error('Error:', error);
        Alert.alert('Error', 'Failed to create task');
      }
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString([], { 
      weekday: 'short', 
      month: 'short', 
      day: 'numeric' 
    });
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString([], { 
      hour12: false,
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const renderPicker = () => {
    switch (activePicker) {
      case 'date':
        return (
          <DateTimePicker
            value={date}
            mode="date"
            display="spinner"
            onChange={(_, selectedDate) => {
              setActivePicker(null);
              if (selectedDate) setDate(selectedDate);
            }}
            themeVariant="light"
            textColor={colors.text}
          />
        );
      case 'start':
        return (
          <DateTimePicker
            value={startTime}
            mode="time"
            display="spinner"
            onChange={(_, selectedTime) => {
              setActivePicker(null);
              if (selectedTime) {
                setStartTime(selectedTime);
                if (selectedTime > endTime) {
                  setEndTime(new Date(selectedTime.getTime() + 3600000));
                }
              }
            }}
            themeVariant="light"
            textColor={colors.text}
          />
        );
      case 'end':
        return (
          <DateTimePicker
            value={endTime}
            mode="time"
            display="spinner"
            onChange={(_, selectedTime) => {
              setActivePicker(null);
              if (selectedTime) setEndTime(selectedTime);
            }}
            themeVariant="light"
            textColor={colors.text}
          />
        );
      default:
        return null;
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
      
      {/* Header */}
      <LinearGradient
        colors={[colors.primary, colors.secondary]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.header}
      >
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="chevron-back" size={28} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>New Task</Text>
        <View style={{ width: 28 }} />
      </LinearGradient>

      <ScrollView contentContainerStyle={styles.scrollContainer}>
        {/* Task Card */}
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          {/* Title */}
          <View style={styles.inputContainer}>
            <Text style={[styles.label, { color: colors.muted }]}>TASK TITLE</Text>
            <TextInput
              style={[styles.input, { color: colors.text, backgroundColor: colors.background }]}
              placeholder="Enter task title..."
              placeholderTextColor={colors.muted}
              value={title}
              onChangeText={setTitle}
            />
          </View>

          {/* Description */}
          <View style={styles.inputContainer}>
            <Text style={[styles.label, { color: colors.muted }]}>DESCRIPTION</Text>
            <TextInput
              style={[
                styles.input, 
                styles.multilineInput, 
                { 
                  color: colors.text, 
                  backgroundColor: colors.background,
                  height: 120
                }
              ]}
              placeholder="Add task details..."
              placeholderTextColor={colors.muted}
              multiline
              value={description}
              onChangeText={setDescription}
            />
          </View>

          {/* Priority */}
          <Text style={[styles.sectionTitle, { color: colors.muted }]}>PRIORITY</Text>
          <TouchableOpacity 
            style={[
              styles.pickerButton, 
              { backgroundColor: colors.background }
            ]}
            onPress={() => setActivePicker('priority')}
          >
            <View style={[styles.indicator, { backgroundColor: priorityConfig[priority].color }]} />
            <Text style={[styles.pickerText, { color: colors.text }]}>
              {priorityConfig[priority].label}
            </Text>
            <Feather name="chevron-down" size={20} color={colors.muted} />
          </TouchableOpacity>

          {/* Schedule Section */}
          <Text style={[styles.sectionTitle, { color: colors.muted }]}>SCHEDULE</Text>
          
          {/* Date Picker */}
          <TouchableOpacity 
            style={[
              styles.pickerButton, 
              { backgroundColor: colors.background, marginBottom: 12 }
            ]}
            onPress={() => setActivePicker('date')}
          >
            <View style={[styles.iconContainer, { backgroundColor: '#e0e7ff' }]}>
              <MaterialIcons name="date-range" size={20} color={colors.primary} />
            </View>
            <Text style={[styles.pickerText, { color: colors.text }]}>
              {formatDate(date)}
            </Text>
          </TouchableOpacity>
          
          {/* Time Pickers */}
          <View style={styles.timeRow}>
            <TouchableOpacity 
              style={[
                styles.pickerButton, 
                { 
                  flex: 1, 
                  marginRight: 8,
                  backgroundColor: colors.background 
                }
              ]}
              onPress={() => setActivePicker('start')}
            >
              <View style={[styles.iconContainer, { backgroundColor: '#e0e7ff' }]}>
                <Ionicons name="time-outline" size={20} color={colors.primary} />
              </View>
              <Text style={[styles.pickerText, { color: colors.text }]}>
                {formatTime(startTime)}
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[
                styles.pickerButton, 
                { 
                  flex: 1, 
                  marginLeft: 8,
                  backgroundColor: colors.background 
                }
              ]}
              onPress={() => setActivePicker('end')}
            >
              <View style={[styles.iconContainer, { backgroundColor: '#e0e7ff' }]}>
                <Ionicons name="time-outline" size={20} color={colors.primary} />
              </View>
              <Text style={[styles.pickerText, { color: colors.text }]}>
                {formatTime(endTime)}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Status */}
          <Text style={[styles.sectionTitle, { color: colors.muted }]}>STATUS</Text>
          <TouchableOpacity 
            style={[
              styles.pickerButton, 
              { backgroundColor: colors.background }
            ]}
            onPress={() => setActivePicker('status')}
          >
            <View style={[styles.indicator, { backgroundColor: statusConfig[status].color }]} />
            <Text style={[styles.pickerText, { color: colors.text }]}>
              {status === 'in-progress' ? 'In Progress' : status.charAt(0).toUpperCase() + status.slice(1)}
            </Text>
            <Feather name={statusConfig[status].icon as any} size={20} color={statusConfig[status].color} />
          </TouchableOpacity>
        </View>

        {/* Submit Button */}
        <TouchableOpacity 
          style={styles.submitButton}
          onPress={handleSubmit}
          activeOpacity={0.9}
        >
          <LinearGradient
            colors={[colors.primary, colors.secondary]}
            style={styles.gradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <Text style={styles.submitText}>CREATE TASK</Text>
            <Feather name="plus" size={22} color="white" />
          </LinearGradient>
        </TouchableOpacity>
      </ScrollView>

      {/* Picker Modals */}
      <Modal
        visible={!!activePicker && ['date', 'start', 'end'].includes(activePicker)}
        transparent={true}
        animationType="slide"
      >
        <View style={styles.modalContainer}>
          <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
            {renderPicker()}
            <TouchableOpacity 
              style={[styles.modalButton, { backgroundColor: colors.primary }]}
              onPress={() => setActivePicker(null)}
            >
              <Text style={styles.modalButtonText}>DONE</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Status/Priority Picker Modal */}
      <Modal
        visible={!!activePicker && ['status', 'priority'].includes(activePicker)}
        transparent={true}
        animationType="slide"
      >
        <View style={styles.modalContainer}>
          <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              Select {activePicker === 'status' ? 'Status' : 'Priority'}
            </Text>
            
            {activePicker === 'status' ? (
              <>
                <PickerItem 
                  label="Pending"
                  value="pending"
                  selected={status === 'pending'}
                  color={statusConfig.pending.color}
                  onPress={() => setStatus('pending')}
                />
                <PickerItem 
                  label="In Progress"
                  value="in-progress"
                  selected={status === 'in-progress'}
                  color={statusConfig['in-progress'].color}
                  onPress={() => setStatus('in-progress')}
                />
                <PickerItem 
                  label="Completed"
                  value="completed"
                  selected={status === 'completed'}
                  color={statusConfig.completed.color}
                  onPress={() => setStatus('completed')}
                />
                <PickerItem 
                  label="Overdue"
                  value="overdue"
                  selected={status === 'overdue'}
                  color={statusConfig.overdue.color}
                  onPress={() => setStatus('overdue')}
                />
              </>
            ) : (
              <>
                <PickerItem 
                  label="Low"
                  value="low"
                  selected={priority === 'low'}
                  color={priorityConfig.low.color}
                  onPress={() => setPriority('low')}
                />
                <PickerItem 
                  label="Medium"
                  value="medium"
                  selected={priority === 'medium'}
                  color={priorityConfig.medium.color}
                  onPress={() => setPriority('medium')}
                />
                <PickerItem 
                  label="High"
                  value="high"
                  selected={priority === 'high'}
                  color={priorityConfig.high.color}
                  onPress={() => setPriority('high')}
                />
              </>
            )}
            
            <TouchableOpacity 
              style={[styles.modalButton, { backgroundColor: colors.primary }]}
              onPress={() => setActivePicker(null)}
            >
              <Text style={styles.modalButtonText}>CONFIRM</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const PickerItem = ({ label, value, selected, color, onPress }: any) => (
  <TouchableOpacity
    style={[
      styles.pickerItem,
      selected && { backgroundColor: '#f8f9fa' }
    ]}
    onPress={onPress}
  >
    <View style={[styles.pickerIndicator, { backgroundColor: color }]} />
    <Text style={[styles.pickerItemText, selected && { fontWeight: '600' }]}>
      {label}
    </Text>
    {selected && <Ionicons name="checkmark" size={20} color={color} />}
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingTop: 40,
    paddingBottom: 10,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 10,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: 'white',
    textAlign: 'center',
    flex: 1,
  },
  scrollContainer: {
    padding: 20,
    paddingBottom: 40,
  },
  card: {
    borderRadius: 16,
    padding: 24,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  inputContainer: {
    marginBottom: 20,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 8,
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
  multilineInput: {
    textAlignVertical: 'top',
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 12,
    marginTop: 8,
    letterSpacing: 0.5,
  },
  pickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  indicator: {
    width: 16,
    height: 16,
    borderRadius: 8,
    marginRight: 12,
  },
  pickerText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '500',
  },
  timeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  submitButton: {
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#4361ee',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  gradient: {
    padding: 18,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  submitText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700',
    marginRight: 10,
    letterSpacing: 0.5,
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalContent: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    paddingBottom: Platform.OS === 'ios' ? 30 : 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 20,
    textAlign: 'center',
  },
  modalButton: {
    borderRadius: 10,
    padding: 16,
    alignItems: 'center',
    marginTop: 10,
  },
  modalButtonText: {
    color: 'white',
    fontWeight: '700',
    fontSize: 16,
  },
  pickerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 10,
    marginBottom: 8,
  },
  pickerIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 12,
  },
  pickerItemText: {
    flex: 1,
    fontSize: 16,
    color: '#212529',
  },
});