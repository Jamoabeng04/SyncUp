import { useState } from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet, TextInput, Alert,Platform } from 'react-native';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';

interface AddReminderModalProps {
  visible: boolean;
  onClose: () => void;
  taskStartTime?: string;
  onSubmit: (data: { date: string; time: string }) => void;
}

const AddReminderModal: React.FC<AddReminderModalProps> = ({ 
  visible, 
  onClose, 
  taskStartTime, 
  onSubmit 
}) => {
  const [dateTime, setDateTime] = useState<Date>(new Date());
  const [showPicker, setShowPicker] = useState<boolean>(false);
  const [pickerMode, setPickerMode] = useState<'date' | 'time'>('date');

  const handleDateTimeChange = (event: any, selectedDate?: Date) => {
    if (Platform.OS === 'android') {
      setShowPicker(false);
    }
    
    if (selectedDate) {
      setDateTime(selectedDate);
      
      // On iOS, switch between date and time pickers
      if (Platform.OS === 'ios' && pickerMode === 'date') {
        setPickerMode('time');
      } else {
        setShowPicker(false);
      }
    }
  };

  const openDatePicker = () => {
    setPickerMode('date');
    setShowPicker(true);
  };

  const openTimePicker = () => {
    setPickerMode('time');
    setShowPicker(true);
  };

  const handleSubmit = () => {
    if (dateTime <= new Date()) {
      Alert.alert('Invalid Time', 'Reminder must be in the future');
      return;
    }

    if (taskStartTime && dateTime > new Date(taskStartTime)) {
      Alert.alert('Invalid Time', 'Reminder cannot be after the task start time');
      return;
    }

    onSubmit({
      date: dateTime.toISOString().split('T')[0],
      time: `${String(dateTime.getHours()).padStart(2, '0')}:${String(dateTime.getMinutes()).padStart(2, '0')}`
    });
    onClose();
  };

  return (
    <Modal
      animationType="fade"
      transparent={true}
      visible={visible}
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.container}>
          <View style={styles.header}>
            <Text style={styles.title}>Set Reminder</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color="#666" />
            </TouchableOpacity>
          </View>

          <View style={styles.content}>
            <Text style={styles.label}>Date & Time</Text>
            
            <View style={styles.datetimeContainer}>
              <TouchableOpacity 
                style={styles.datetimeButton}
                onPress={openDatePicker}
              >
                <Ionicons name="calendar" size={20} color="#6c5ce7" />
                <Text style={styles.datetimeText}>
                  {dateTime.toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric'
                  })}
                </Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={styles.datetimeButton}
                onPress={openTimePicker}
              >
                <Ionicons name="time" size={20} color="#6c5ce7" />
                <Text style={styles.datetimeText}>
                  {dateTime.toLocaleTimeString('en-US', {
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: true
                  })}
                </Text>
              </TouchableOpacity>
            </View>

            {showPicker && (
              <DateTimePicker
                value={dateTime}
                mode={pickerMode}
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                onChange={handleDateTimeChange}
                minimumDate={new Date()}
                textColor="#000"
                themeVariant="light"
                style={styles.picker}
                is24Hour={false} // Ensure AM/PM is shown
              />
            )}

            {Platform.OS === 'ios' && pickerMode === 'time' && (
              <TouchableOpacity
                style={styles.doneButton}
                onPress={() => setShowPicker(false)}
              >
                <Text style={styles.doneButtonText}>Done</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity 
              style={styles.button}
              onPress={handleSubmit}
            >
              <Text style={styles.buttonText}>Set Reminder</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    width: '90%',
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 5,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    color: '#333',
  },
  content: {
    paddingHorizontal: 5,
  },
  label: {
    fontSize: 16,
    fontWeight: '500',
    color: '#555',
    marginBottom: 12,
  },
  datetimeContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  datetimeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    borderRadius: 10,
    paddingVertical: 14,
    paddingHorizontal: 15,
    borderWidth: 1,
    borderColor: '#e9ecef',
    marginHorizontal: 5,
  },
  datetimeText: {
    fontSize: 16,
    marginLeft: 10,
    color: '#333',
  },
  picker: {
    height: Platform.OS === 'ios' ? 200 : undefined,
    marginVertical: 10,
  },
  doneButton: {
    backgroundColor: '#6c5ce7',
    borderRadius: 8,
    padding: 10,
    alignItems: 'center',
    marginBottom: 15,
  },
  doneButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '500',
  },
  button: {
    backgroundColor: '#6c5ce7',
    borderRadius: 10,
    padding: 16,
    marginTop: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default AddReminderModal;