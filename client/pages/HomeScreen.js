// client/pages/HomeScreen.js

//import server address
import { serverBaseUrl } from '../config/api';
import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  Pressable,
  ActivityIndicator,
  StatusBar,
  SafeAreaView,
} from 'react-native';

import { useAuth } from '../context/AuthContext';

function HomeScreen({ navigation }) {
  const { user, logout, isLoading } = useAuth();

  // state to store server message

  const [serverMessage, setServerMessage] = useState(
    'Loading message from server...'
  );

  // useEffect to fetch data when component mounts

  useEffect(() => {
    // Define the function to fetch data
    const fetchTestData = async () => {
      try {
        //===============================================================================

        // the GET request

        const response = await fetch(`${serverBaseUrl}/api/test`);

        // checking if the response is ok (status code 200-299)
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        // Parse the JSON response
        const data = await response.json();

        // Update state with the message from the server
        setServerMessage(data.message);
        console.log('Data from server:', data);
      } catch (error) {
        console.error('Failed to fetch data from server:', error);
        setServerMessage('Failed to connect to server. is it running?');
      }
    };

    // call the fetch function
    fetchTestData();
  }, []);

  if (isLoading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#0000ff" />
        <Text>טוען...</Text>
      </View>
    );
  }

  const handleNavigateToLogin = () => {
    console.log('Navigating to LoginScreen from HomeScreen...');
    navigation.navigate('Login');
  };

  return (
    <SafeAreaView style={styles.container}>
      {user ? (
        // Logged In View
        <View style={styles.loggedInContainer}>
          <Text style={styles.welcomeText}>
            שלום,{' '}
            {user.firstName
              ? `${user.firstName} ${user.lastName}`
              : user.phoneNumber}
            !
          </Text>

          {/*admin button*/}
          {user.role === 'admin' && (
            <Pressable
              style={[styles.actionButton, { backgroundColor: '#FF9500' }]}
              onPress={() => navigation.navigate('Admin')}
            >
              <Text style={styles.actionButtonText}>פאנל ניהול</Text>
            </Pressable>
          )}

          <Pressable
            style={({ pressed }) => [
              styles.actionButton,
              { opacity: pressed ? 0.7 : 1 },
            ]}
            onPress={() => navigation.navigate('Services')}
          >
            <Text style={styles.actionButtonText}>לקביעת תור</Text>
          </Pressable>

          <Pressable
            style={[styles.actionButton, { backgroundColor: '#5856D6' }]}
            onPress={() => navigation.navigate('MyAppointments')}
          >
            <Text style={styles.actionButtonText}>התורים שלי</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [
              styles.actionButton,
              styles.logoutButton,
              { opacity: pressed ? 0.7 : 1 },
            ]}
            onPress={logout}
          >
            <Text style={styles.logoutButtonText}>התנתק</Text>
          </Pressable>
        </View>
      ) : (
        <>
          <Text style={styles.welcomeText}>Welcome to My Barbershop</Text>

          {/* Display the message from the server */}
          <Text style={styles.serverMessageText}>
            הודעה מהשרת: {serverMessage}
          </Text>

          {/* style={styles.loginAndSignUpButton} */}

          <Pressable
            style={({ pressed }) => [
              styles.actionButton,
              { opacity: pressed ? 0.7 : 1 },
            ]}
            onPress={handleNavigateToLogin}
          >
            <Text style={styles.actionButtonText}>להתחברות או הרשמה</Text>
          </Pressable>
        </>
      )}

      <StatusBar style="auto" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  welcomeText: {
    fontSize: 22,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 10,
  },
  subText: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 30,
    color: 'gray',
  },
  serverMessageText: {
    fontSize: 16,
    color: 'navy',
    marginVertical: 20,
    textAlign: 'center',
    paddingHorizontal: 10,
  },
  actionButton: {
    backgroundColor: '#000000',
    paddingVertical: 12,
    paddingHorizontal: 30,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 10,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    width: '80%',
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  logoutButton: {
    backgroundColor: 'transparent',
    borderColor: '#CC3333',
    borderWidth: 1,
  },
  logoutButtonText: {
    color: '#CC3333',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default HomeScreen;
