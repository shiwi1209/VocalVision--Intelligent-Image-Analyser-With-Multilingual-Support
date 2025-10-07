import React, { useState, useLayoutEffect, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, Image, StyleSheet,
  ActivityIndicator, Alert, ScrollView, Modal
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import axios from 'axios';
import { Picker } from '@react-native-picker/picker';
import { Ionicons, MaterialIcons, FontAwesome5 } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../context/ThemeContext';
import * as WebBrowser from 'expo-web-browser';

export default function MainFunctionScreen() {
  const navigation = useNavigation();
  const { darkMode, toggleTheme } = useTheme();

  const [image, setImage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [selectedLang, setSelectedLang] = useState('en');
  const [audioUrl, setAudioUrl] = useState(null);
  const [dashboardVisible, setDashboardVisible] = useState(false);
  const [isGuest, setIsGuest] = useState(true);
  const [userName, setUserName] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [imagePickerVisible, setImagePickerVisible] = useState(false); // NEW for custom picker modal

  const baseURL = 'http://192.168.29.203:5000';

  useEffect(() => {
    const loadUserData = async () => {
      const guest = await AsyncStorage.getItem('guest');
      const email = await AsyncStorage.getItem('email');
      let name = await AsyncStorage.getItem('name');

      setIsGuest(guest === 'true');
      setUserEmail(email);

      if (!name && guest !== 'true' && email) {
        try {
          const token = await AsyncStorage.getItem('access_token');
          const res = await axios.get(`${baseURL}/get-profile`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          name = res.data.name;
          if (name) await AsyncStorage.setItem('name', name);
        } catch (err) {
          console.log('Fetch name error:', err.message);
        }
      }
      setUserName(name || '');
    };
    loadUserData();
  }, []);

  useLayoutEffect(() => {
    navigation.setOptions({
      title: 'VocalVision',
      headerStyle: { backgroundColor: darkMode ? '#111' : '#e0e7ff' },
      headerTitleStyle: { fontWeight: 'bold', color: darkMode ? '#fff' : '#000' },
      headerRight: () => (
        <TouchableOpacity onPress={() => setDashboardVisible(true)} style={{ marginRight: 15 }}>
          <Ionicons name="menu" size={28} color={darkMode ? '#fff' : '#333'} />
        </TouchableOpacity>
      ),
    });
  }, [navigation, darkMode]);

  const pickFromCamera = async () => {
    setImagePickerVisible(false);
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Denied', 'Camera permission is required.');
      return;
    }
    let result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 1,
    });
    if (!result.canceled) {
      setImage(result.assets[0].uri);
      setResult(null);
    }
  };

  const pickFromGallery = async () => {
    setImagePickerVisible(false);
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Denied', 'Gallery permission is required.');
      return;
    }
    let result = await ImagePicker.launchImageLibraryAsync({
      allowsEditing: true,
      quality: 1,
    });
    if (!result.canceled) {
      setImage(result.assets[0].uri);
      setResult(null);
    }
  };

  const goToAnalyzePage = async () => {
    if (!image) {
      Alert.alert('Please select an image first!');
      return;
    }
    navigation.navigate('Analyze', {
      imageUri: image,
      initialLang: selectedLang,
      isGuest,
      userEmail,
      baseURL,
    });
  };

  const playAudio = () => {
    if (audioUrl) {
      WebBrowser.openBrowserAsync(audioUrl);
    } else {
      Alert.alert("Audio not available");
    }
  };

  const handleLogout = async () => {
    await AsyncStorage.clear();
    navigation.reset({ index: 0, routes: [{ name: 'Welcome' }] });
  };

  return (
    <>
      <ScrollView contentContainerStyle={[styles.container, darkMode && { backgroundColor: '#111' }]}>
        <Text style={[styles.title, darkMode && { color: '#fff' }]}>📸 Upload Screenshot</Text>

        <TouchableOpacity style={styles.button} onPress={() => setImagePickerVisible(true)}>
          <Text style={styles.buttonText}>Select Image</Text>
        </TouchableOpacity>

        <View style={styles.dropdown}>
          <Text style={[styles.label, darkMode && { color: '#fff' }]}>Translate To:</Text>
          <Picker
            selectedValue={selectedLang}
            style={[styles.picker, darkMode && { backgroundColor: '#333', color: '#fff' }]}
            onValueChange={(val) => setSelectedLang(val)}
          >
            <Picker.Item label="English" value="en" />
            <Picker.Item label="Hindi" value="hi" />
            <Picker.Item label="French" value="fr" />
            <Picker.Item label="Spanish" value="es" />
            <Picker.Item label="German" value="de" />
            <Picker.Item label="Bengali" value="bn" />
            <Picker.Item label="Tamil" value="ta" />
            <Picker.Item label="Telugu" value="te" />
            <Picker.Item label="Gujarati" value="gu" />
          </Picker>
        </View>

        {image && <Image source={{ uri: image }} style={styles.image} />}

        {image && (
          <TouchableOpacity style={styles.button} onPress={goToAnalyzePage}>
            <Text style={styles.buttonText}>Analyze</Text>
          </TouchableOpacity>
        )}

        {loading && <ActivityIndicator size="large" color="#6a11cb" style={{ marginTop: 20 }} />}

        {result && (
          <View style={styles.resultContainer}>
            <Text style={[styles.label, darkMode && { color: '#fff' }]}>Extracted Text:</Text>
            <Text style={[styles.text, darkMode && { color: '#ddd' }]}>{result.extracted_text || 'No text found.'}</Text>

            <Text style={[styles.label, darkMode && { color: '#fff' }]}>Summary:</Text>
            <Text style={[styles.text, darkMode && { color: '#ddd' }]}>{result.summary || 'No summary.'}</Text>

            <Text style={[styles.label, darkMode && { color: '#fff' }]}>Translated Summary:</Text>
            <Text style={[styles.text, darkMode && { color: '#ddd' }]}>{result.translation || 'Translation not available'}</Text>

            <TouchableOpacity style={styles.audioButton} onPress={playAudio}>
              <Text style={styles.buttonText}>🔊 Listen</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      {/* Image Picker Custom Modal */}
     <Modal visible={imagePickerVisible} transparent animationType="fade">
  <View style={styles.modalContainer}>
    <View style={[styles.modalCard, darkMode && { backgroundColor: '#222' }]}>
      {/* Title */}
      <Text style={[styles.modalTitle, darkMode && { color: '#fff' }]}>Select Image Source</Text>

      <TouchableOpacity onPress={pickFromCamera} style={{ marginTop: 10 }}>
        <Text style={[styles.modalOptionText, { color: '#0381f0ff' }]}>📷 Capture from Camera</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={pickFromGallery} style={{ marginTop: 15 }}>
        <Text style={[styles.modalOptionText, { color: '#0381f0ff' }]}>🖼 Pick from Gallery</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => setImagePickerVisible(false)} style={{ marginTop: 15 }}>
        <Text style={[styles.modalOptionText, { color: '#ef4444', fontWeight: 'bold' }]}>Cancel</Text>
      </TouchableOpacity>
    </View>
  </View>
</Modal>


      {/* Dashboard Modal */}
      <Modal
        visible={dashboardVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setDashboardVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={[styles.modalCard, darkMode && { backgroundColor: '#222' }]}>
            <Text style={[styles.modalTitle, darkMode && { color: '#fff' }]}>👤 Dashboard</Text>
            <Text style={[styles.modalText, darkMode && { color: '#eee' }]}>
              User: {isGuest ? 'Guest' : (userName || 'Logged In User')}
            </Text>
            <Text style={[styles.modalText, darkMode && { color: '#eee' }]}>Language: {selectedLang}</Text>

            {!isGuest && (
              <>
                <TouchableOpacity style={styles.modalButton} onPress={() => { setDashboardVisible(false); navigation.navigate('Profile'); }}>
                  <Ionicons name="person" size={18} color="#fff" />
                  <Text style={styles.modalButtonText}> Profile</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.modalButton} onPress={() => { setDashboardVisible(false); navigation.navigate('History'); }}>
                  <FontAwesome5 name="history" size={16} color="#fff" />
                  <Text style={styles.modalButtonText}> View History</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.modalButton} onPress={() => { setDashboardVisible(false); navigation.navigate('Stats'); }}>
                  <Ionicons name="stats-chart" size={18} color="#fff" />
                  <Text style={styles.modalButtonText}> View Stats</Text>
                </TouchableOpacity>
              </>
            )}

            <TouchableOpacity style={styles.modalButton} onPress={toggleTheme}>
              <Ionicons name="moon" size={18} color="#fff" />
              <Text style={styles.modalButtonText}> Toggle {darkMode ? 'Light' : 'Dark'} Mode</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.modalButton, { backgroundColor: '#ef4444' }]} onPress={handleLogout}>
              <MaterialIcons name="logout" size={20} color="#fff" />
              <Text style={styles.modalButtonText}> Logout</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.closeButton} onPress={() => setDashboardVisible(false)}>
              <MaterialIcons name="close" size={20} color="#fff" />
              <Text style={styles.modalButtonText}> Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: { paddingVertical: 40, paddingHorizontal: 20, alignItems: 'center', backgroundColor: '#f0f4f8' },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 20 },
  button: { backgroundColor: '#6a11cb', paddingVertical: 12, paddingHorizontal: 24, borderRadius: 30, marginVertical: 10 },
  buttonText: { color: '#fff', fontWeight: '600', fontSize: 16 },
  image: { width: 280, height: 280, resizeMode: 'contain', borderRadius: 15, marginVertical: 15 },
  dropdown: { width: '100%', marginVertical: 10 },
  label: { fontSize: 16, fontWeight: '600', marginBottom: 5, color: '#333' },
  picker: { height: 50, width: '100%', backgroundColor: '#e5e7eb', borderRadius: 10 },
  resultContainer: { marginTop: 20, width: '100%' },
  text: { fontSize: 15, marginBottom: 10, color: '#374151' },
  audioButton: { backgroundColor: '#2575fc', paddingVertical: 10, paddingHorizontal: 24, borderRadius: 30, marginTop: 15, alignSelf: 'flex-start' },
  modalContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#000000aa', padding: 20 },
  modalCard: { backgroundColor: '#fff', borderRadius: 20, padding: 25, alignItems: 'center', width: '85%' },
  modalTitle: { fontSize: 22, fontWeight: '700', marginBottom: 15 },
  modalText: { fontSize: 16, color: '#444', marginVertical: 5 },
  modalButton: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', backgroundColor: '#6a11cb', paddingVertical: 12, paddingHorizontal: 20, borderRadius: 25, marginTop: 15, width: '100%' },
  modalButtonText: { color: '#fff', fontSize: 15, textAlign: 'center' },
  closeButton: { flexDirection: 'row', alignItems: 'center', marginTop: 20 },
});
