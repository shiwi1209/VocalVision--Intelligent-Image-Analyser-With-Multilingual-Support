import React, { useState } from 'react';
import {
  View, TextInput, Text, TouchableOpacity,
  KeyboardAvoidingView, Platform, StatusBar, Alert, StyleSheet
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import axios from 'axios';

const apiUrl = 'http://192.168.29.203:5000'; // your backend IP

export default function SignupScreen({ navigation }) {
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);

  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const validatePassword = pw =>
    /^(?=.*[A-Z])(?=.*[0-9])(?=.*[!@#$%^&*]).{8,}$/.test(pw);

  const sendOtp = async () => {
    if (!email) {
      Alert.alert('Error', 'Please enter your email');
      return;
    }
    try {
      const res = await axios.post(`${apiUrl}/send-otp`, { email });
      if (res.status === 200) {
        setOtpSent(true);
        Alert.alert('OTP Sent', 'Check your email for the verification code');
      }
    } catch (err) {
      Alert.alert('Error', err.response?.data?.error || 'Failed to send OTP');
    }
  };

  const verifyOtp = async () => {
    if (!otp) {
      Alert.alert('Error', 'Enter the OTP you received');
      return;
    }
    try {
      const res = await axios.post(`${apiUrl}/verify-otp`, { email, otp });
      if (res.data.valid) {
        setOtpVerified(true);
        Alert.alert('✅ Email Verified');
      } else {
        Alert.alert('❌ Invalid OTP');
      }
    } catch (err) {
      Alert.alert('Error', 'OTP verification failed');
    }
  };

  const handleSignup = async () => {
    if (!name || !email || !password || !confirmPassword) {
      Alert.alert('Validation Error', 'Please fill all fields');
      return;
    }
    if (!validatePassword(password)) {
      Alert.alert('Invalid Password', 'Must be 8+ characters, 1 uppercase, 1 number, 1 special char');
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert('Password Mismatch', 'Passwords do not match');
      return;
    }

    try {
      const res = await axios.post(`${apiUrl}/register`, {
        name, email, password, confirm_password: confirmPassword
      });
      if (res.status === 201) {
        Alert.alert('Signup Successful', 'Please login now.');
        navigation.navigate('Login');
      }
    } catch (err) {
      Alert.alert('Signup failed', err.response?.data?.error || 'Something went wrong');
    }
  };

  return (
    <LinearGradient colors={['#6a11cb', '#2575fc']} style={styles.container}>
      <StatusBar barStyle="light-content" />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.inner}
      >
        <Text style={styles.title}>Create Account</Text>

        {/* Email input */}
        <TextInput
          placeholder="Email"
          placeholderTextColor="#ccc"
          keyboardType="email-address"
          style={styles.input}
          value={email}
          onChangeText={(text) => {
            setEmail(text);
            setOtpVerified(false);
            setOtpSent(false);
            setOtp('');
          }}
        />

        <TouchableOpacity style={styles.verifyBtn} onPress={sendOtp}>
          <Text style={styles.verifyText}>Send OTP</Text>
        </TouchableOpacity>

        {otpSent && !otpVerified && (
          <>
            <TextInput
              placeholder="Enter OTP"
              placeholderTextColor="#ccc"
              keyboardType="numeric"
              style={styles.input}
              value={otp}
              onChangeText={setOtp}
            />
            <TouchableOpacity style={styles.verifyBtn} onPress={verifyOtp}>
              <Text style={styles.verifyText}>Verify OTP</Text>
            </TouchableOpacity>
          </>
        )}

        {/* Fields enabled after OTP verification */}
        <TextInput
          placeholder="Name"
          placeholderTextColor="#ccc"
          style={[styles.input, !otpVerified && styles.disabled]}
          value={name}
          editable={otpVerified}
          onChangeText={setName}
        />

        <View style={[styles.passwordContainer, !otpVerified && styles.disabled]}>
          <TextInput
            placeholder="Password"
            placeholderTextColor="#ccc"
            secureTextEntry={!showPassword}
            value={password}
            onChangeText={setPassword}
            style={[styles.input, { flex: 1 }]}
            editable={otpVerified}
          />
          <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
            <Ionicons name={showPassword ? 'eye' : 'eye-off'} size={22} color="#fff" />
          </TouchableOpacity>
        </View>

        <View style={[styles.passwordContainer, !otpVerified && styles.disabled]}>
          <TextInput
            placeholder="Confirm Password"
            placeholderTextColor="#ccc"
            secureTextEntry={!showConfirm}
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            style={[styles.input, { flex: 1 }]}
            editable={otpVerified}
          />
          <TouchableOpacity onPress={() => setShowConfirm(!showConfirm)}>
            <Ionicons name={showConfirm ? 'eye' : 'eye-off'} size={22} color="#fff" />
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={[styles.signupBtn, !otpVerified && { backgroundColor: '#ccc' }]}
          onPress={handleSignup}
          disabled={!otpVerified}
        >
          <Text style={styles.signupText}>Sign Up</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => navigation.navigate('Login')}>
          <Text style={styles.link}>
            Already have account? <Text style={styles.linkBold}>Login</Text>
          </Text>
        </TouchableOpacity>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  inner: { flex: 1, paddingHorizontal: 30, justifyContent: 'center' },
  title: { fontSize: 32, fontWeight: 'bold', color: '#fff', marginBottom: 40, textAlign: 'center' },
  input: {
    backgroundColor: '#ffffff20', borderRadius: 25, paddingVertical: 14,
    paddingHorizontal: 20, fontSize: 16, marginBottom: 15, color: '#fff',
    borderWidth: 1, borderColor: '#ffffff50',
  },
  passwordContainer: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#ffffff20',
    borderRadius: 25, paddingHorizontal: 20, marginBottom: 15,
    borderWidth: 1, borderColor: '#ffffff50',
  },
  signupBtn: {
    backgroundColor: '#fff', paddingVertical: 14,
    borderRadius: 25, alignSelf: 'center', width: '100%', marginBottom: 15
  },
  signupText: { color: '#2575fc', fontSize: 18, fontWeight: 'bold' },
  verifyBtn: {
    backgroundColor: '#fff', paddingVertical: 10, borderRadius: 20,
    marginBottom: 20, alignItems: 'center',
  },
  verifyText: { color: '#2575fc', fontWeight: '600', fontSize: 16 },
  link: { color: '#fff', textAlign: 'center', fontSize: 15 },
  linkBold: { fontWeight: 'bold', textDecorationLine: 'underline' },
  disabled: { opacity: 0.5 },
});
