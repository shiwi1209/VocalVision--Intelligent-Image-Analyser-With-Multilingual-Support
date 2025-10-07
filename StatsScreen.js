import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ActivityIndicator, TouchableOpacity
} from 'react-native';
import axios from 'axios';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../context/ThemeContext';

export default function StatsScreen({ navigation }) {
  const { darkMode } = useTheme();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  const baseURL = 'http://192.168.29.203:5000';

  useEffect(() => {
    const fetchStats = async () => {
      const guestFlag = await AsyncStorage.getItem('guest');
      const email = guestFlag === 'true' ? 'guest' : await AsyncStorage.getItem('email');
      try {
        const res = await axios.post(`${baseURL}/user/stats`, { email });
        setStats(res.data);
      } catch (err) {
        console.error('Stats fetch error:', err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  return (
    <View style={[styles.container, darkMode && styles.containerDark]}>
      <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
        <Ionicons name="arrow-back" size={24} color={darkMode ? '#fff' : '#333'} />
        <Text style={[styles.backText, darkMode && styles.textDark]}>Back</Text>
      </TouchableOpacity>

      <Text style={[styles.heading, darkMode && styles.textDark]}>📊 Your Statistics</Text>

      {loading ? (
        <ActivityIndicator size="large" color="#6a11cb" style={{ marginTop: 30 }} />
      ) : stats ? (
        <View style={[styles.table, darkMode && styles.tableDark]}>
          <View style={[styles.row, styles.headerRow, darkMode && styles.headerRowDark]}>
            <Text style={[styles.cell, styles.headerCell, darkMode && styles.headerTextDark]}>Metric</Text>
            <Text style={[styles.cell, styles.headerCell, darkMode && styles.headerTextDark]}>Value</Text>
          </View>

          <View style={[styles.row, darkMode && styles.rowDark]}>
            <Text style={[styles.cell, darkMode && styles.textDark]}>🧾 Total Uploads</Text>
            <Text style={[styles.cell, darkMode && styles.textDark]}>{stats.total_uploads}</Text>
          </View>

          <View style={[styles.row, darkMode ? styles.altRowDark : styles.altRowLight]}>
            <Text style={[styles.cell, darkMode && styles.textDark]}>✍️ Words Summarized</Text>
            <Text style={[styles.cell, darkMode && styles.textDark]}>{stats.total_words}</Text>
          </View>

          <View style={[styles.row, darkMode && styles.rowDark]}>
            <Text style={[styles.cell, darkMode && styles.textDark]}>🕒 Last Upload</Text>
            <Text style={[styles.cell, darkMode && styles.textDark]}>{stats.last_upload || 'N/A'}</Text>
          </View>
        </View>
      ) : (
        <Text style={[styles.noData, darkMode && styles.textDark]}>No stats found.</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#fff',
  },
  containerDark: {
    backgroundColor: '#111',
  },
  heading: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 15,
    color: '#222',
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  backText: {
    fontSize: 16,
    marginLeft: 6,
    color: '#222',
  },
  table: {
    borderRadius: 12,
    overflow: 'hidden',
    elevation: 2,
    backgroundColor: '#fff',
  },
  tableDark: {
    backgroundColor: '#222',
    borderColor: '#444',
    borderWidth: 1,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#ccc',
  },
  rowDark: {
    borderBottomColor: '#444',
  },
  altRowLight: {
    backgroundColor: '#f9fafb',
  },
  altRowDark: {
    backgroundColor: '#2c2c2c',
  },
  headerRow: {
    backgroundColor: '#6a11cb',
  },
  headerRowDark: {
    backgroundColor: '#444',
  },
  headerCell: {
    fontWeight: 'bold',
    fontSize: 15,
    color: '#fff',
  },
  headerTextDark: {
    color: '#fff',
  },
  cell: {
    flex: 1,
    fontSize: 14,
    color: '#222',
  },
  textDark: {
    color: '#eee',
  },
  noData: {
    marginTop: 30,
    textAlign: 'center',
    fontSize: 16,
    color: '#666',
  },
});
