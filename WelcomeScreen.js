// WelcomeScreen.js

import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Image,
  Dimensions,
  Animated,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Animatable from 'react-native-animatable';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width } = Dimensions.get('window');

export default function WelcomeScreen({ navigation }) {
  const textOpacity = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const [currentImage, setCurrentImage] = useState(0);

  const images = [
    {
      uri: 'https://www.globaleducationideas.com/wp-content/uploads/2017/02/globe-with-flags-of-languages-of-the-world.png',
    },
    { uri: 'https://static.vecteezy.com/system/resources/thumbnails/016/314/366/small_2x/language-translation-icon-free-png.png'},
    { uri: 'https://www.casefox.com/wp-content/uploads/2023/06/multilingual-support-1-min.png' },
  ];

  const imageIndex = useRef(0);

  useEffect(() => {
    Animated.timing(textOpacity, {
      toValue: 1,
      duration: 2000,
      useNativeDriver: true,
    }).start();

    fadeInOutImage();

    const interval = setInterval(() => {
      imageIndex.current = (imageIndex.current + 1) % images.length;
      setCurrentImage(imageIndex.current);
      fadeInOutImage();
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  const fadeInOutImage = () => {
    fadeAnim.setValue(0);
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 1000,
      useNativeDriver: true,
    }).start();
  };

  const handleGuestContinue = async () => {
    try {
      const count = await AsyncStorage.getItem('guest_usage_count');
      const usageCount = count ? parseInt(count) : 0;

      if (usageCount < 3) {
        await AsyncStorage.setItem('guest', 'true');
        await AsyncStorage.setItem('guest_usage_count', (usageCount + 1).toString());
        navigation.navigate('MainFunction');
      } else {
        Alert.alert(
          'Limit Reached',
          'Guest usage limit reached. Please sign up to continue.',
          [{ text: 'OK' }]
        );
      }
    } catch (error) {
      console.error('Guest login error:', error);
    }
  };

  const resetGuestUsage = async () => {
    await AsyncStorage.removeItem('guest');
    await AsyncStorage.removeItem('guest_usage_count');
    alert('Guest usage reset!');
  };

  return (
    <LinearGradient colors={['#6a11cb', '#2575fc']} style={styles.container}>
      <StatusBar barStyle="light-content" />
      <View style={styles.header}>
        <Text style={styles.title}>Welcome to VocalVision</Text>
        <Animated.Text style={[styles.subtitle, { opacity: textOpacity }]}>
          Capture. Summarize. Translate. Listen.
        </Animated.Text>
        <Animated.Image
          source={images[currentImage]}
          style={[styles.image, { opacity: fadeAnim }]}
          resizeMode="contain"
        />
        <View style={styles.dotsContainer}>
          {images.map((_, index) => (
            <View
              key={index}
              style={[
                styles.dot,
                currentImage === index && styles.activeDot,
              ]}
            />
          ))}
        </View>
      </View>

      <Animatable.View animation="fadeInUp" delay={300} style={styles.buttonWrapper}>
        <TouchableOpacity
          style={[styles.button, styles.guestButton]}
          onPress={handleGuestContinue}
        >
          <Text style={[styles.buttonText, { color: '#333' }]}>Continue as Guest</Text>
        </TouchableOpacity>

        <Text style={styles.orText}>or</Text>

        <TouchableOpacity
          style={styles.button}
          onPress={() => navigation.navigate('Login')}
        >
          <Text style={[styles.buttonText, { color: '#333' }]}>Login</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.signUpButton]}
          onPress={() => navigation.navigate('SignUp')}
        >
          <Text style={[styles.buttonText, { color: '#fff' }]}>Sign Up</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={resetGuestUsage}>
          <Text style={styles.debugText}>Reset Guest Usage (Dev)</Text>
        </TouchableOpacity>
      </Animatable.View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flex: 2,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 50,
  },
  title: {
    color: '#fff',
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  subtitle: {
    color: '#fff',
    fontSize: 16,
    marginBottom: 20,
  },
  image: {
    width: width * 0.8,
    height: width * 0.6,
    marginBottom: 10,
  },
  dotsContainer: {
    flexDirection: 'row',
    marginTop: 5,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#ccc',
    marginHorizontal: 5,
  },
  activeDot: {
    backgroundColor: '#fff',
    width: 10,
    height: 10,
  },
  buttonWrapper: {
    flex: 1,
    paddingHorizontal: 20,
    justifyContent: 'flex-start',
    marginTop: -20,
  },
  button: {
    backgroundColor: '#fff',
    paddingVertical: 12,
    borderRadius: 25,
    marginBottom: 15,
    alignItems: 'center',
  },
  guestButton: {
    backgroundColor: '#fff',
  },
  signUpButton: {
    backgroundColor: '#6a11cb',
  },
  buttonText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  debugText: {
    color: '#ddd',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 10,
  },
  orText: {
    color: '#fff',
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 10,
    fontWeight: '500',
  },
});
