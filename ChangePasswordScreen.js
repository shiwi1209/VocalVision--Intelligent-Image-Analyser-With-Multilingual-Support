import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  StyleSheet,
  StatusBar,
  KeyboardAvoidingView,
  Platform
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';

const apiUrl = 'http://192.168.29.203:5000'; // your backend IP

export default function ChangePasswordScreen({ navigation }) {
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showOld, setShowOld] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const validatePassword = (pw) =>
    /^(?=.*[A-Z])(?=.*[0-9])(?=.*[!@#$%^&*]).{8,}$/.test(pw);

  const handleChangePassword = async () => {
    if (!oldPassword || !newPassword || !confirmPassword) {
      Alert.alert('Error', 'Please fill all fields');
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert('Error', 'Passwords do not match');
      return;
    }
    if (!validatePassword(newPassword)) {
      Alert.alert(
        'Invalid Password',
        'Password must be at least 8 characters long, include 1 uppercase letter, 1 number, and 1 special character.'
      );
      return;
    }

    try {
      const token = await AsyncStorage.getItem('accessToken'); // FIX: match your token key
      const res = await axios.post(
        `${apiUrl}/user/change-password`,
        {
          old_password: oldPassword,
          new_password: newPassword,
          confirm_password: confirmPassword
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      Alert.alert('Success', res.data.message, [
        { text: 'OK', onPress: () => navigation.goBack() }
      ]);
    } catch (err) {
      console.error('Change password error:', err.response?.data || err.message);
      Alert.alert('Error', err.response?.data?.error || 'Failed to change password');
    }
  };

  return (
    <LinearGradient colors={['#6a11cb', '#2575fc']} style={styles.container}>
      <StatusBar barStyle="light-content" />
      <KeyboardAvoidingView
        style={styles.inner}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <Text style={styles.title}>Change Password</Text>

        {/* Old Password */}
        <View style={styles.passwordContainer}>
          <TextInput
            placeholder="Old Password"
            placeholderTextColor="#ccc"
            secureTextEntry={!showOld}
            value={oldPassword}
            onChangeText={setOldPassword}
            style={[styles.input, { flex: 1 }]}
          />
          <TouchableOpacity onPress={() => setShowOld(!showOld)}>
            <Ionicons name={showOld ? 'eye' : 'eye-off'} size={22} color="#fff" />
          </TouchableOpacity>
        </View>

        {/* New Password */}
        <View style={styles.passwordContainer}>
          <TextInput
            placeholder="New Password"
            placeholderTextColor="#ccc"
            secureTextEntry={!showNew}
            value={newPassword}
            onChangeText={setNewPassword}
            style={[styles.input, { flex: 1 }]}
          />
          <TouchableOpacity onPress={() => setShowNew(!showNew)}>
            <Ionicons name={showNew ? 'eye' : 'eye-off'} size={22} color="#fff" />
          </TouchableOpacity>
        </View>

        {/* Confirm Password */}
        <View style={styles.passwordContainer}>
          <TextInput
            placeholder="Confirm New Password"
            placeholderTextColor="#ccc"
            secureTextEntry={!showConfirm}
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            style={[styles.input, { flex: 1 }]}
          />
          <TouchableOpacity onPress={() => setShowConfirm(!showConfirm)}>
            <Ionicons name={showConfirm ? 'eye' : 'eye-off'} size={22} color="#fff" />
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.changeBtn} onPress={handleChangePassword}>
          <Text style={styles.changeText}>Update Password</Text>
        </TouchableOpacity>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  inner: { flex: 1, paddingHorizontal: 30, justifyContent: 'center' },
  title: { fontSize: 28, fontWeight: 'bold', color: '#fff', marginBottom: 40, textAlign: 'center' },
  input: {
    backgroundColor: '#ffffff20',
    borderRadius: 25,
    paddingVertical: 14,
    paddingHorizontal: 20,
    fontSize: 16,
    marginBottom: 15,
    color: '#fff',
    borderWidth: 1,
    borderColor: '#ffffff50',
  },
  passwordContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff20',
    borderRadius: 25,
    paddingHorizontal: 20,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#ffffff50',
  },
  changeBtn: {
    backgroundColor: '#fff',
    paddingVertical: 14,
    borderRadius: 25,
    alignSelf: 'center',
    width: '100%',
    marginTop: 20,
  },
  changeText: { color: '#2575fc', fontSize: 18, fontWeight: 'bold', textAlign: 'center' },
});
