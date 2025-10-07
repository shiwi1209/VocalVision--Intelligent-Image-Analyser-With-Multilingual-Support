import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Image,
  ActivityIndicator,
  ScrollView,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as ImagePicker from "expo-image-picker";
import { useTheme } from "../context/ThemeContext"; // ✅ Import useTheme

const apiUrl = "http://192.168.29.203:5000";

export default function ProfileScreen({ navigation }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [age, setAge] = useState("");
  const [qualification, setQualification] = useState("");
  const [photo, setPhoto] = useState(null);
  const [loading, setLoading] = useState(false);

  const { darkMode } = useTheme(); // ✅ Get dark mode value

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      let token = await AsyncStorage.getItem("accessToken");

      let response = await fetch(`${apiUrl}/user/profile`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.status === 401 || response.status === 422) {
        console.log("Access token expired. Trying refresh...");
        const newToken = await refreshAccessToken();
        if (newToken) {
          response = await fetch(`${apiUrl}/user/profile`, {
            headers: { Authorization: `Bearer ${newToken}` },
          });
        } else {
          Alert.alert("Session Expired", "Please log in again.");
          navigation.replace("Login");
          return;
        }
      }

      if (!response.ok) {
        Alert.alert("Error", "Failed to load profile.");
        return;
      }

      const data = await response.json();
      setName(data.name || "");
      setPhone(data.phone || "");
      setAge(data.age ? String(data.age) : "");
      setQualification(data.qualification || "");
      if (data.profile_photo) {
        setPhoto(`${apiUrl}/${data.profile_photo}`);
      }
    } catch (error) {
      console.error("Profile fetch error:", error);
      Alert.alert("Error", "Unable to load profile.");
    } finally {
      setLoading(false);
    }
  };

  const refreshAccessToken = async () => {
    try {
      const refreshToken = await AsyncStorage.getItem("refreshToken");
      if (!refreshToken) return null;

      const response = await fetch(`${apiUrl}/refresh-token`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh_token: refreshToken }),
      });

      if (!response.ok) return null;

      const data = await response.json();
      if (data.access_token) {
        await AsyncStorage.setItem("accessToken", data.access_token);
        return data.access_token;
      }
      return null;
    } catch (error) {
      console.error("Token refresh error:", error);
      return null;
    }
  };

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });

    if (!result.canceled) {
      setPhoto(result.assets[0].uri);
    }
  };

  const updateProfile = async () => {
    try {
      setLoading(true);
      const token = await AsyncStorage.getItem("accessToken");

      const formData = new FormData();
      formData.append("name", name);
      formData.append("phone", phone);
      formData.append("age", age);
      formData.append("qualification", qualification);

      if (photo && !photo.startsWith("http")) {
        formData.append("profile_photo", {
          uri: photo,
          type: "image/jpeg",
          name: "profile.jpg",
        });
      }

      let response = await fetch(`${apiUrl}/user/profile`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });

      if (response.status === 401 || response.status === 422) {
        const newToken = await refreshAccessToken();
        if (newToken) {
          response = await fetch(`${apiUrl}/user/profile`, {
            method: "PUT",
            headers: { Authorization: `Bearer ${newToken}` },
            body: formData,
          });
        } else {
          Alert.alert("Session Expired", "Please log in again.");
          navigation.replace("Login");
          return;
        }
      }

      if (!response.ok) {
        throw new Error("Failed to update profile details");
      }

      Alert.alert("Success", "Profile updated successfully!");
      fetchProfile();
    } catch (error) {
      console.error("Profile update error:", error);
      Alert.alert("Error", "Failed to update profile details");
    } finally {
      setLoading(false);
    }
  };

  const deleteAccount = async () => {
    Alert.alert(
      "Delete Account",
      "Are you sure you want to delete your account? This action cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              setLoading(true);
              const token = await AsyncStorage.getItem("accessToken");

              const response = await fetch(`${apiUrl}/user/delete-account`, {
                method: "DELETE",
                headers: { Authorization: `Bearer ${token}` },
              });

              if (!response.ok) throw new Error("Failed to delete account");

              await AsyncStorage.clear();
              navigation.replace("Login");
            } catch (error) {
              console.error("Delete account error:", error);
              Alert.alert("Error", "Failed to delete account.");
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  return (
    <ScrollView
      contentContainerStyle={[
        styles.container,
        { backgroundColor: darkMode ? "#000" : "#fff" }, // ✅ Dark mode background
      ]}
    >
      <Text style={[styles.title, { color: darkMode ? "#fff" : "#000" }]}>
        Edit Profile
      </Text>

      <TouchableOpacity onPress={pickImage}>
        <Image
          source={
            photo
              ? { uri: photo }
              : { uri: "https://static.vecteezy.com/system/resources/previews/010/882/225/original/woman-avatar-person-female-illustration-icon-character-face-portrait-woman-avatar-cartoon-girl-user-human-profile-isolated-white-adult-icon-office-headshot-employee-face-head-clipart-vector.jpg" }
          }
          style={styles.avatar}
        />
        <Text style={{ color: darkMode ? "#4da6ff" : "#2575fc" }}>
          Change Photo
        </Text>
      </TouchableOpacity>

      <TextInput
        style={[
          styles.input,
          {
            backgroundColor: darkMode ? "#1c1c1c" : "#f5f5f5",
            color: darkMode ? "#fff" : "#000",
          },
        ]}
        placeholder="Name"
        placeholderTextColor={darkMode ? "#aaa" : "#666"}
        value={name}
        onChangeText={setName}
      />
      <TextInput
        style={[
          styles.input,
          {
            backgroundColor: darkMode ? "#1c1c1c" : "#f5f5f5",
            color: darkMode ? "#fff" : "#000",
          },
        ]}
        placeholder="Phone"
        placeholderTextColor={darkMode ? "#aaa" : "#666"}
        value={phone}
        onChangeText={setPhone}
      />
      <TextInput
        style={[
          styles.input,
          {
            backgroundColor: darkMode ? "#1c1c1c" : "#f5f5f5",
            color: darkMode ? "#fff" : "#000",
          },
        ]}
        placeholder="Age"
        placeholderTextColor={darkMode ? "#aaa" : "#666"}
        value={age}
        onChangeText={setAge}
        keyboardType="numeric"
      />
      <TextInput
        style={[
          styles.input,
          {
            backgroundColor: darkMode ? "#1c1c1c" : "#f5f5f5",
            color: darkMode ? "#fff" : "#000",
          },
        ]}
        placeholder="Qualification"
        placeholderTextColor={darkMode ? "#aaa" : "#666"}
        value={qualification}
        onChangeText={setQualification}
      />

      <TouchableOpacity
        style={[
          styles.button,
          { backgroundColor: darkMode ? "#4da6ff" : "#2575fc" },
        ]}
        onPress={updateProfile}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>Save</Text>
        )}
      </TouchableOpacity>
      <TouchableOpacity
  style={[
    styles.changePassButton,
    { backgroundColor: darkMode ? "#4da6ff" : "#6a11cb" },
  ]}
  onPress={() => navigation.navigate("ChangePassword")}
>
  <Text style={styles.buttonText}>Change Password</Text>
</TouchableOpacity>


      <TouchableOpacity
        style={styles.deleteButton}
        onPress={deleteAccount}
      >
        <Text style={styles.deleteText}>Delete Account</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    alignItems: "center",
  },
  title: {
    fontSize: 22,
    fontWeight: "bold",
    marginBottom: 15,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    marginBottom: 5,
  },
  input: {
    width: "100%",
    padding: 10,
    borderRadius: 8,
    marginBottom: 15,
  },
  button: {
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
    width: "100%",
    marginTop: 10,
  },
  buttonText: {
    color: "#fff",
    fontWeight: "bold",
  },
  changePassButton: {
  padding: 12,
  borderRadius: 8,
  alignItems: "center",
  width: "100%",
  marginTop: 15,
},
  deleteButton: {
    backgroundColor: "red",
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
    width: "100%",
    marginTop: 15,
  },
  deleteText: {
    color: "#fff",
    fontWeight: "bold",
  },
});
