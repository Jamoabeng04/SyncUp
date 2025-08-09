import React, { useState } from 'react';
import { View,Text, StyleSheet, TouchableOpacity, Dimensions, SafeAreaView, ScrollView, Modal, TextInput, Alert, ActivityIndicator,RefreshControl } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { AntDesign } from '@expo/vector-icons';
import axios from 'axios';
import { useEffect , useCallback} from 'react';
import { Link, useRouter } from 'expo-router';
import { useApi } from '@/hooks/useApi';
import { useAuth } from '@/contexts/AuthContext';
import * as SecureStore from 'expo-secure-store';

// Types
interface Category {
  id: string;
  name: string;
  color: string;
  created_at: string;
  task_count: number;
}


interface CategoryCardProps {
  category: Category;
  onPress?: () => void;
}

interface CategoryGridProps {
  categories: Category[];
  onCategoryPress?: (categoryId: string) => void;
  onAddCategory?: (newCategory: { name: string; color: string }) => Promise<void>;
  loading: boolean;
}



// Components
const CategoryCard: React.FC<CategoryCardProps> = ({ category, onPress }) => {
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.8}>
      <LinearGradient
        colors={[category.color, '#1e40af']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.card}
      >
        <View style={styles.content}>
          <Text style={styles.name} numberOfLines={2} ellipsizeMode="tail">
            {category.name}
          </Text>
          <View style={styles.taskCountContainer}>
            <Text style={styles.taskCount}>{category.task_count}</Text>
            <Text style={styles.taskLabel}>tasks</Text>
          </View>
          <Text style={styles.date} numberOfLines={2} ellipsizeMode="tail">
            {category.created_at}
          </Text>
        </View>
        
        <View style={styles.iconContainer}>
          <AntDesign name="arrowright" size={20} color="white" />
        </View>
      </LinearGradient>
    </TouchableOpacity>
  );
};

const AddCategoryButton: React.FC<{ onPress: () => void }> = ({ onPress }) => {
  return (
    <TouchableOpacity onPress={onPress} style={styles.addButton}>
      <LinearGradient
        colors={['#e0e7ff', '#c7d2fe']}
        style={styles.addButtonGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <AntDesign name="plus" size={24} color="#1e40af" />
        <Text style={styles.addButtonText}>Add Category</Text>
      </LinearGradient>
    </TouchableOpacity>
  );
};

const AddCategoryModal: React.FC<{
  visible: boolean;
  onClose: () => void;
  onSubmit: (name: string, color: string) => Promise<void>;
  }> = ({ visible, onClose, onSubmit }) => {
  const [name, setName] = useState('');
  const [color, setColor] = useState('#3b82f6');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!name.trim()) {
      Alert.alert('Error', 'Please enter a category name');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit(name, color);
      setName('');
      setColor('#3b82f6');
      onClose();
    } catch (error) {
      Alert.alert('Error', 'Failed to add category');
    } finally {
      setIsSubmitting(false);
    }
  };

  const colors = ['#3b82f6', '#ec4899', '#10b981', '#f59e0b', '#6366f1', '#ef4444', '#8b5cf6', '#06b6d4', '#84cc16', '#f97316', '#64748b', '#a855f7', '#d946ef', '#0ea5e9', '#22d3ee', '#14b8a6', '#facc15', '#7c3aed', '#f43f5e', '#fb7185', '#f87171', '#eab308', '#22c55e', '#c026d3', '#9333ea', '#4f46e5', '#2563eb', '#1d4ed8', '#0369a1', '#0d9488', '#059669', '#16a34a', '#65a30d', '#ca8a04', '#d97706', '#ea580c', '#dc2626', '#b91c1c', '#991b1b', '#9f1239', '#be123c', '#9d174d', '#831843', '#6b21a8', '#4338ca', '#3730a3', '#1e40af', '#1e3a8a', '#164e63', '#155e75', '#0f766e', '#047857', '#15803d', '#4d7c0f', '#a16207', '#713f12', '#78350f', '#7f1d1d', '#6d28d9', '#5b21b6'];

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>New Category</Text>
          
          <TextInput
            style={styles.input}
            placeholder="Category name"
            value={name}
            onChangeText={setName}
            placeholderTextColor="#94a3b8"
          />
          
          <View style={styles.colorPickerContainer}>
            <Text style={styles.colorPickerLabel}>Select Color</Text>
            <ScrollView 
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.colorPicker}
            >
              {colors.map((c) => (
                <TouchableOpacity
                  key={c}
                  style={[
                    styles.colorOption,
                    { backgroundColor: c },
                    color === c && styles.selectedColorOption,
                  ]}
                  onPress={() => setColor(c)}
                />
              ))}
            </ScrollView>
          </View>
          
          <View style={styles.modalButtons}>
            <TouchableOpacity onPress={onClose} style={styles.cancelButton}>
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              onPress={handleSubmit} 
              style={styles.submitButton}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <ActivityIndicator color="white" />
              ) : (
                <Text style={styles.submitButtonText}>Add Category</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const CategoryGrid: React.FC<CategoryGridProps> = ({ 
  categories, 
  onCategoryPress, 
  onAddCategory,
  loading 
}) => {
  const [modalVisible, setModalVisible] = useState(false);

  const handleAddCategory = async (name: string, color: string) => {
    if (onAddCategory) {
      await onAddCategory({ name, color });
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#1e40af" />
      </View>
    );
  }

  return (
    <>
      <View style={styles.gridContainer}>
        {categories.map((category) => (
          <CategoryCard
            key={category.id}
            category={category}
            onPress={() => onCategoryPress?.(category.id)}
          />
        ))}
        
        <AddCategoryButton onPress={() => setModalVisible(true)} />
      </View>
      
      <AddCategoryModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        onSubmit={handleAddCategory}
      />
    </>
  );
};

const CategoriesScreen: React.FC = () => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  // Fetch categories function
  const fetchCategories = useCallback(async (isRefreshing = false) => {
    try {
        const token = await SecureStore.getItemAsync('authToken'); // Moved inside fetchTasks
        if (isRefreshing) setRefreshing(true);
        if (!token) {
            setError('Not authenticated');
            return;
        }
        
        const response = await axios.get<Category[]>('http://192.168.0.184:8000/taskApi/categorylist/', {
            headers: {
                'Authorization': `Token ${token}`,
            },  
        });
        setCategories(response.data);
        setError(null);
    } catch (error) {
      console.error('Error fetching categories:', error);
      Alert.alert('Error', 'Failed to load categories');
    } finally {
      setLoading(false);
      if (isRefreshing) setRefreshing(false);
    }
  },[]);

  // Initial load
  useEffect(() => {
    fetchCategories();
  }, []);

  // Handle refresh
  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchCategories();
    setRefreshing(false);
  };

  // Handle category press
  const handleCategoryPress = (categoryId: string) => {
    router.push({
      pathname: "/Tasks/category/[cat]",
      params: { cat: categoryId }
    });
  };

  // Submit new category
  const handleAddCategory = async (newCategory: { name: string; color: string }): Promise<void> => {
    try {
      const token = await SecureStore.getItemAsync('authToken');
      const response = await axios.post<Category>(
        'http://192.168.0.184:8000/taskApi/addCategory/',
        newCategory,
        {
          headers: {
            'Authorization': `Token ${token}`,
            'Content-Type': 'application/json',
          }
        }
      );
      fetchCategories();
    } catch (error) {
      console.error('Error adding category:', error);
      Alert.alert('Error', 'Failed to add category');
      throw error;
    }
  };

  return (
    <SafeAreaView style={styles.mainContainer}>
      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
          />
        }
      >
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Categories</Text>
        </View>
        
        <CategoryGrid 
          categories={categories} 
          onCategoryPress={handleCategoryPress}
          onAddCategory={handleAddCategory}
          loading={loading}
        />
      </ScrollView>
    </SafeAreaView>
  );
};

// Styles
const screenWidth = Dimensions.get('window').width;
const cardWidth = (screenWidth - 48) / 2; // 48 = padding * 2 + gap

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    backgroundColor: '#1e40af', // Blue background for the header
  },
  safeArea: {
    backgroundColor: 'transparent',
  },
  headerGradient: {
    paddingBottom: 24,
  },
  scrollView: {
    flex: 1,
    backgroundColor: '#f8fafc', // Light background for the content
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    marginTop: -20,
    paddingTop: 20,
  },
  scrollContainer: {
    paddingBottom: 40,
  },
  header: {
    paddingHorizontal: 24,
    paddingTop: 16,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: 'white',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.9)',
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    gap: 16,
    marginBottom: 16,
  },
  card: {
    width: cardWidth,
    borderRadius: 16,
    padding: 16,
    aspectRatio: 1,
    justifyContent: 'space-between',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  content: {
    flex: 1,
  },
  name: {
    fontSize: 18,
    fontWeight: '700',
    color: 'white',
    marginBottom: 8,
  },
  date:{
    fontSize: 18,
    fontWeight: '300',
    color: 'white',
    marginTop: 8,
  },
  taskCountContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 4,
  },
  taskCount: {
    fontSize: 38,
    fontWeight: 'bold',
    color: 'white',
  },
  taskLabel: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    marginBottom: 4,
  },
  iconContainer: {
    alignSelf: 'flex-end',
  },
  addButton: {
    width: cardWidth,
    aspectRatio: 1,
  },
  addButtonGradient: {
    flex: 1,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e0e7ff',
  },
  addButtonText: {
    marginTop: 8,
    color: '#1e40af',
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '80%',
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 24,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 20,
    color: '#1e293b',
  },
  input: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 8,
    padding: 12,
    marginBottom: 20,
    fontSize: 16,
    color: '#1e293b',
  },
  colorPickerContainer: {
    marginBottom: 24,
  },
  colorPickerLabel: {
    marginBottom: 8,
    color: '#64748b',
    fontSize: 14,
  },
  colorPicker: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 4,
  },
  colorOption: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  selectedColorOption: {
    borderWidth: 3,
    borderColor: '#1e40af',
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
  cancelButton: {
    padding: 12,
  },
  cancelButtonText: {
    color: '#64748b',
    fontWeight: '600',
  },
  submitButton: {
    backgroundColor: '#1e40af',
    padding: 12,
    borderRadius: 8,
    minWidth: 120,
    justifyContent: 'center',
    alignItems: 'center',
  },
  submitButtonText: {
    color: 'white',
    fontWeight: '600',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
});

export default CategoriesScreen;