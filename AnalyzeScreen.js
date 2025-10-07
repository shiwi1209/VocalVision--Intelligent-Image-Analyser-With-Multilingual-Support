
import React, { useEffect, useLayoutEffect, useState } from 'react';
import {
  View, Text, Image, TouchableOpacity, StyleSheet,
  ActivityIndicator, Alert, ScrollView
} from 'react-native';
import { Picker } from '@react-native-picker/picker';
import axios from 'axios';
import * as WebBrowser from 'expo-web-browser';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useNavigation, useRoute } from '@react-navigation/native';

export default function AnalyzeScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { imageUri, initialLang = 'en', isGuest, userEmail, baseURL } = route.params || {};

  const { darkMode } = useTheme();

  const [selectedLang, setSelectedLang] = useState(initialLang || 'en');
  const [loading, setLoading] = useState(false);
  const [extracted, setExtracted] = useState(null);
  const [summary, setSummary] = useState(null);
  const [translation, setTranslation] = useState(null);
  const [audioUrl, setAudioUrl] = useState(null);

  useLayoutEffect(() => {
    navigation.setOptions({
      title: 'Analyze',
      headerStyle: { backgroundColor: darkMode ? '#111' : '#e0e7ff' },
      headerTitleStyle: { fontWeight: 'bold', color: darkMode ? '#fff' : '#000' },
      headerTintColor: darkMode ? '#fff' : '#000',
    });
  }, [navigation, darkMode]);

  const runAnalyze = async (lang) => {
    if (!imageUri) {
      Alert.alert('No image selected');
      return;
    }
    setLoading(true);

    const email = isGuest ? 'guest' : (userEmail || 'guest');
    const formData = new FormData();
    formData.append('image', {
      uri: imageUri,
      name: 'photo.jpg',
      type: 'image/jpeg',
    });
    formData.append('lang', lang);
    formData.append('email', email);

    try {
      const response = await axios.post(`${baseURL}/analyze`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setExtracted(response.data.extracted_text || '');
      setSummary(response.data.summary || '');
      setTranslation(response.data.translation || '');
      setAudioUrl(response.data.audio_url || null);
    } catch (err) {
      console.error(err);
      Alert.alert('Analyze Failed', err.message);
    } finally {
      setLoading(false);
    }
  };

  // auto-run once with initial language
  useEffect(() => {
    runAnalyze(selectedLang);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const playAudio = () => {
    if (audioUrl) {
      WebBrowser.openBrowserAsync(audioUrl);
    } else {
      Alert.alert('Audio not available');
    }
  };

  return (
    <ScrollView contentContainerStyle={[styles.container, darkMode && { backgroundColor: '#111' }]}>
      <Text style={[styles.title, darkMode && { color: '#fff' }]}>🧠 Extract & Summarize</Text>

      {imageUri && <Image source={{ uri: imageUri }} style={styles.image} />}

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

      <TouchableOpacity
        style={styles.primaryBtn}
        onPress={() => runAnalyze(selectedLang)}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.primaryBtnText}>Extract • Summarize • Translate</Text>
        )}
      </TouchableOpacity>

      {(extracted || summary || translation) && (
        <View style={styles.resultContainer}>
          <Text style={[styles.sectionTitle, darkMode && { color: '#fff' }]}>Extracted Text</Text>
          <Text style={[styles.text, darkMode && { color: '#ddd' }]}>{extracted || '—'}</Text>

          <Text style={[styles.sectionTitle, darkMode && { color: '#fff' }]}>Summary</Text>
          <Text style={[styles.text, darkMode && { color: '#ddd' }]}>{summary || '—'}</Text>

          <Text style={[styles.sectionTitle, darkMode && { color: '#fff' }]}>Translation</Text>
          <Text style={[styles.text, darkMode && { color: '#ddd' }]}>{translation || '—'}</Text>

          <TouchableOpacity style={styles.audioButton} onPress={playAudio}>
            <Ionicons name="volume-high" size={18} color="#fff" />
            <Text style={styles.audioText}>  Listen</Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 30,
    paddingHorizontal: 20,
    backgroundColor: '#f8fafc',
  },
  title: { fontSize: 22, fontWeight: 'bold', marginBottom: 10 },
  image: {
    width: '100%',
    height: 260,
    resizeMode: 'contain',
    borderRadius: 12,
    marginVertical: 10,
    backgroundColor: '#eef2ff',
  },
  dropdown: { width: '100%', marginTop: 10, marginBottom: 8 },
  label: { fontSize: 16, fontWeight: '600', marginBottom: 6, color: '#333' },
  picker: { height: 50, width: '100%', backgroundColor: '#e5e7eb', borderRadius: 10 },
  primaryBtn: {
    backgroundColor: '#6a11cb',
    paddingVertical: 12,
    borderRadius: 30,
    marginTop: 12,
    alignItems: 'center',
  },
  primaryBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  resultContainer: { marginTop: 20 },
  sectionTitle: { fontSize: 18, fontWeight: '700', marginTop: 12, marginBottom: 6 },
  text: { fontSize: 15, color: '#374151' },
  audioButton: {
    backgroundColor: '#2575fc',
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 24,
    marginTop: 16,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
  },
  audioText: { color: '#fff', fontWeight: '600', fontSize: 15 },
});
