import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  Pressable,
  Image,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { useFocusEffect } from '@react-navigation/native';

const HomeScreen = ({ navigation }) => {
  const { user, logout } = useAuth();

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <Image
          source={{
            uri: 'https://images.unsplash.com/photo-1599351432927-235dd7489c30?q=80&w=1887&auto=format&fit=crop',
          }}
          style={styles.headerImage}
        />
        <View style={styles.content}>
          <Text style={styles.welcomeText}>
            היי {user ? user.firstName : 'אורח'}, שמחים לראות אותך!
          </Text>

          {user ? (
            <>
              {/* !!! עדכון הכפתור והניווט !!! */}
              <Pressable
                style={styles.mainButton}
                onPress={() => navigation.navigate('Booking')}
              >
                <Text style={styles.mainButtonText}>קבע תור חדש</Text>
              </Pressable>
              {/* ----------------------------- */}

              <Pressable
                style={styles.secondaryButton}
                onPress={() => navigation.navigate('MyAppointments')}
              >
                <Text style={styles.secondaryButtonText}>התורים שלי</Text>
              </Pressable>

              {user.role === 'admin' && (
                <Pressable
                  style={styles.secondaryButton}
                  onPress={() => navigation.navigate('Admin')}
                >
                  <Text style={styles.secondaryButtonText}>פאנל ניהול</Text>
                </Pressable>
              )}

              <Pressable style={styles.logoutButton} onPress={logout}>
                <Text style={styles.logoutButtonText}>התנתק</Text>
              </Pressable>
            </>
          ) : (
            <View style={styles.authButtonsContainer}>
              <Pressable
                style={styles.mainButton}
                onPress={() => navigation.navigate('Login')}
              >
                <Text style={styles.mainButtonText}>התחברות</Text>
              </Pressable>
              <Pressable
                style={styles.secondaryButton}
                onPress={() => navigation.navigate('SignUp')}
              >
                <Text style={styles.secondaryButtonText}>הרשמה</Text>
              </Pressable>
            </View>
          )}
        </View>
      </View>
    </SafeAreaView>
  );
};

// !!! עדכון מלא של העיצוב !!!
const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#000000',
  },
  container: {
    flex: 1,
  },
  headerImage: {
    width: '100%',
    height: 250,
  },
  content: {
    flex: 1,
    padding: 20,
    marginTop: -30, // Pull content up over the image
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    backgroundColor: '#000000',
  },
  welcomeText: {
    fontSize: 28,
    fontWeight: 'bold',
    color: 'white',
    textAlign: 'right',
    marginBottom: 30,
  },
  mainButton: {
    backgroundColor: '#FFA500',
    paddingVertical: 18,
    borderRadius: 15,
    alignItems: 'center',
    marginBottom: 15,
  },
  mainButtonText: {
    color: 'black',
    fontSize: 18,
    fontWeight: 'bold',
  },
  secondaryButton: {
    backgroundColor: '#1C1C1E',
    paddingVertical: 18,
    borderRadius: 15,
    alignItems: 'center',
    marginBottom: 15,
  },
  secondaryButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '600',
  },
  logoutButton: {
    marginTop: 'auto', // Push to bottom
    paddingVertical: 18,
    alignItems: 'center',
  },
  logoutButtonText: {
    color: '#FF453A',
    fontSize: 16,
    fontWeight: '600',
  },
  authButtonsContainer: {
    flex: 1,
    justifyContent: 'center',
  },
});

export default HomeScreen;
