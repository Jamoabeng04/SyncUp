import React, { useState } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  StyleSheet, 
  ScrollView, 
  Image, 
  Alert, KeyboardAvoidingView,Platform
} from 'react-native';
import { Picker } from '@react-native-picker/picker';
import * as ImagePicker from 'expo-image-picker';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';
import * as SecureStore from 'expo-secure-store';
import { useRouter } from 'expo-router';

const CommunityCreationScreen = () => {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: 'general',
    website: '',
    rules: '',
    location: '',
  });
  const [bannerImage, setBannerImage] = useState<string | null>(null);
  const [profileImage, setProfileImage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();

  const categories = [
    'General',
    'Technology',
    'Sports',
    'Entertainment',
    'Education',
    'Health',
    'Business',
    'Art',
    'Other'
  ];

  const pickImage = async (type: 'banner' | 'profile') => {
    // Request permissions
    const { granted } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!granted) {
      Alert.alert('Permission required', 'Please allow photo library access');
      return;
    }
  
    // Launch image picker
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: type === 'banner' ? [4, 1] : [1, 1],
      quality: 0.8,
    });
  
    if (!result.canceled && result.assets.length > 0) {
      const imageUri = result.assets[0].uri;
      if (type === 'banner') {
        setBannerImage(imageUri);
      } else {
        setProfileImage(imageUri);
      }
    }
  };

  const handleSubmit = async () => {
    if (!formData.name||!formData.description||!formData.category||!formData.rules) {
      Alert.alert('Error', 'Community name is required');
      return;
    }

    setIsSubmitting(true);
    try {
      // Here you would typically call your API to create the community
      const token = await SecureStore.getItemAsync('authToken');
      if (!token) {
        throw new Error('Authentication token not found');
      }
      const response = await fetch(`http://192.168.0.184:8000/ComApi/createCom/`, {
        method: 'POST',
        headers: {
          'Authorization': `Token ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: formData.name,
          description: formData.description,
          category : formData.category,
          website:formData.website,
          location:formData.location,
          rules:formData.rules,
          banner_image:bannerImage,
          profile_image:profileImage
        })
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Request failed');
      }
      const data = await response.json();
      if (data){
        console.log('Community created:', data.community.name);
        Alert.alert('Success', `Welcome  ${data.community.name}`);
        router.back();
      }}
    catch (error) {
      Alert.alert('Error', 'Failed to create community');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
        {/* Banner Image */}
        <TouchableOpacity 
          style={styles.bannerContainer}
          onPress={() => pickImage('banner')}
        >
          {bannerImage ? (
            <Image source={{ uri: bannerImage }} style={styles.bannerImage} />
          ) : (
            <View style={styles.placeholderBanner}>
              <MaterialIcons name="add-photo-alternate" size={40} color="#6c5ce7" />
              <Text style={styles.placeholderText}>Add Banner Image</Text>
            </View>
          )}
        </TouchableOpacity>

        {/* Profile Image */}
        <TouchableOpacity 
          style={styles.profileImageContainer}
          onPress={() => pickImage('profile')}
        >
          {profileImage ? (
            <Image source={{ uri: profileImage }} style={styles.profileImage} />
          ) : (
            <View style={styles.placeholderProfile}>
              <Ionicons name="person-circle-outline" size={40} color="#6c5ce7" />
            </View>
          )}
        </TouchableOpacity>

        {/* Form Fields */}
        <View style={styles.formContainer}>
          <Text style={styles.label}>Community Name*</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter community name"
            value={formData.name}
            onChangeText={(text) => setFormData({...formData, name: text})}
          />

          <Text style={styles.label}>Description</Text>
          <TextInput
            style={[styles.input, styles.multilineInput]}
            placeholder="What's this community about?"
            multiline
            numberOfLines={4}
            value={formData.description}
            onChangeText={(text) => setFormData({...formData, description: text})}
          />

          <Text style={styles.label}>Category</Text>
          <View style={styles.pickerContainer}>
            <Picker
              selectedValue={formData.category}
              onValueChange={(itemValue) => setFormData({...formData, category: itemValue})}
            >
              {categories.map((category) => (
                <Picker.Item key={category} label={category} value={category.toLowerCase()} />
              ))}
            </Picker>
          </View>

          <Text style={styles.label}>Website</Text>
          <TextInput
            style={styles.input}
            placeholder="https://example.com"
            keyboardType="url"
            value={formData.website}
            onChangeText={(text) => setFormData({...formData, website: text})}
          />

          <Text style={styles.label}>Location</Text>
          <TextInput
            style={styles.input}
            placeholder="City, Country"
            value={formData.location}
            onChangeText={(text) => setFormData({...formData, location: text})}
          />

          <Text style={styles.label}>Rules</Text>
          <TextInput
            style={[styles.input, styles.multilineInput]}
            placeholder="Community guidelines (one per line)"
            multiline
            numberOfLines={4}
            value={formData.rules}
            onChangeText={(text) => setFormData({...formData, rules: text})}
          />

          <TouchableOpacity 
            style={styles.submitButton} 
            onPress={handleSubmit}
            disabled={isSubmitting}
          >
            <Text style={styles.submitButtonText}>
              {isSubmitting ? 'Creating...' : 'Create Community'}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  contentContainer: {
    paddingBottom: 40,
  },
  bannerContainer: {
    height: 180,
    width: '100%',
    backgroundColor: '#f0f2f5',
  },
  bannerImage: {
    width: '100%',
    height: '100%',
  },
  placeholderBanner: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderText: {
    marginTop: 8,
    color: '#6c5ce7',
    fontWeight: '500',
  },
  profileImageContainer: {
    position: 'absolute',
    top: 140,
    left: 20,
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#fff',
    borderWidth: 3,
    borderColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileImage: {
    width: '100%',
    height: '100%',
    borderRadius: 40,
  },
  placeholderProfile: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f0f2f5',
    borderRadius: 40,
  },
  formContainer: {
    marginTop: 50,
    paddingHorizontal: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
    marginTop: 16,
    color: '#333',
  },
  input: {
    backgroundColor: '#f8f9fa',
    borderRadius: 10,
    padding: 14,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  multilineInput: {
    height: 100,
    textAlignVertical: 'top',
  },
  pickerContainer: {
    backgroundColor: '#f8f9fa',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e9ecef',
    marginBottom: 8,
  },
  submitButton: {
    backgroundColor: '#6c5ce7',
    borderRadius: 10,
    padding: 16,
    marginTop: 30,
    alignItems: 'center',
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
});

export default CommunityCreationScreen;