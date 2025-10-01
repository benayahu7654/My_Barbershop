import React, { useState, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Image,
  Linking,
  FlatList,
  SafeAreaView,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import {
  Button,
  Title,
  Text,
  IconButton,
  useTheme,
  Card,
} from 'react-native-paper';
import { serverBaseUrl } from '../config/api';
import Toast from 'react-native-toast-message';

const HomeScreen = () => {
  const { user } = useAuth();
  const navigation = useNavigation();
  const { colors } = useTheme();

  const [bannerMessage, setBannerMessage] = useState('');
  const [featuredBarbers, setFeaturedBarbers] = useState([]);

  // Fetch data for the home screen with improved error handling
  useFocusEffect(
    useCallback(() => {
      const fetchData = async () => {
        try {
          const urls = [
            `${serverBaseUrl}/api/settings/homeScreenMessage`,
            `${serverBaseUrl}/api/home/featured-images`,
          ];

          const responses = await Promise.all(urls.map((url) => fetch(url)));

          // This block will give us a better error message if the server responds with HTML
          for (const res of responses) {
            if (!res.ok) {
              const errorText = await res.text();
              console.error(
                `Server Error for ${res.url}: Status ${res.status}`,
                errorText
              );
              throw new Error(`השרת החזיר שגיאה. בדוק את הלוגים.`);
            }
          }

          const [settingsData, barbersData] = await Promise.all(
            responses.map((res) => res.json())
          );

          if (settingsData.success) {
            setBannerMessage(settingsData.data.value);
          }
          if (barbersData.success) {
            setFeaturedBarbers(barbersData.data);
          }
        } catch (error) {
          console.error('Failed to fetch home screen data:', error);
          Toast.show({
            type: 'error',
            text1: 'שגיאת נתונים',
            text2: error.message,
          });
        }
      };
      fetchData();
    }, [])
  );

  const handleWhatsApp = () => {
    // Replace with your admin's WhatsApp number
    Linking.openURL('https://wa.me/972501234567');
  };

  const handleNavigation = () => {
    // Replace with your barbershop's address for Google Maps
    const url = 'https://maps.google.com/?q=Your+Barbershop+Address';
    Linking.openURL(url);
  };

  const styles = createStyles(colors);

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Header with Drawer Button */}
      <View style={styles.header}>
        <Title style={styles.headerTitle}>My Barbershop</Title>
        {user && (
          <IconButton
            icon="menu"
            size={28}
            iconColor={colors.text}
            onPress={() => navigation.openDrawer()}
          />
        )}
      </View>

      <ScrollView contentContainerStyle={styles.scrollContainer}>
        {/* Banner Message */}
        {bannerMessage ? (
          <Text style={styles.banner}>{bannerMessage}</Text>
        ) : null}

        {/* Welcome Text */}
        <Title style={styles.welcomeText}>
          היי {user ? user.firstName : 'אורח'}!
        </Title>

        {/* Main Action Buttons in a Card */}
        <Card style={styles.card}>
          <Card.Content>
            {user ? (
              <>
                <Button
                  mode="contained"
                  labelStyle={styles.buttonLabel}
                  style={styles.mainButton}
                  onPress={() => navigation.navigate('Booking')}
                >
                  קבע תור חדש
                </Button>
                <Button
                  mode="outlined"
                  labelStyle={styles.buttonLabel}
                  style={styles.secondaryButton}
                  onPress={() => navigation.navigate('MyAppointments')}
                >
                  התורים שלי
                </Button>
                {(user.role === 'barber' || user.role === 'admin') && (
                  <Button
                    mode="outlined"
                    labelStyle={styles.buttonLabel}
                    style={styles.secondaryButton}
                    onPress={() => navigation.navigate('BarberDashboard')}
                  >
                    פאנל ספר
                  </Button>
                )}
                {user.role === 'admin' && (
                  <Button
                    mode="outlined"
                    labelStyle={styles.buttonLabel}
                    style={styles.secondaryButton}
                    onPress={() => navigation.navigate('Admin')}
                  >
                    פאנל ניהול
                  </Button>
                )}
              </>
            ) : (
              <>
                <Button
                  mode="contained"
                  labelStyle={styles.buttonLabel}
                  style={styles.mainButton}
                  onPress={() => navigation.navigate('Login')}
                >
                  התחברות
                </Button>
                <Button
                  mode="outlined"
                  labelStyle={styles.buttonLabel}
                  style={styles.secondaryButton}
                  onPress={() => navigation.navigate('SignUp')}
                >
                  הרשמה
                </Button>
              </>
            )}
          </Card.Content>
        </Card>

        {/* Featured Barbers Gallery */}
        {featuredBarbers.length > 0 && (
          <View style={styles.section}>
            <Title style={styles.sectionTitle}>הצוות שלנו</Title>
            <FlatList
              horizontal
              data={featuredBarbers}
              keyExtractor={(item) => item._id}
              renderItem={({ item }) => (
                <View style={styles.barberCard}>
                  <Image
                    source={{
                      uri:
                        item.preferredImage ||
                        'https://via.placeholder.com/150',
                    }}
                    style={styles.barberImage}
                  />
                  <Text style={styles.barberName}>{item.name}</Text>
                </View>
              )}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.galleryContainer}
            />
          </View>
        )}

        {/* Footer Actions */}
        <View style={styles.footer}>
          <Button icon="map-marker" onPress={handleNavigation}>
            נווט אלינו
          </Button>
          <Button icon="whatsapp" onPress={handleWhatsApp}>
            צור קשר
          </Button>
          <Button
            icon="star"
            onPress={() => {
              /* TODO: Link to app store */
            }}
          >
            דרג אותנו
          </Button>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const createStyles = (colors) =>
  StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: colors.background },
    header: {
      flexDirection: 'row-reverse',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: 20,
      paddingVertical: 10,
    },
    headerTitle: {
      fontSize: 26,
      fontWeight: 'bold',
    },
    scrollContainer: {
      paddingBottom: 40, // Add space at the bottom
    },
    banner: {
      backgroundColor: colors.primary,
      color: 'black',
      padding: 12,
      textAlign: 'center',
      fontSize: 16,
      fontWeight: '500',
      marginHorizontal: 10,
      borderRadius: 8,
      overflow: 'hidden', // Ensures borderRadius is applied to the background
    },
    content: {
      padding: 20,
    },
    welcomeText: {
      fontSize: 32,
      fontWeight: 'bold',
      color: colors.text,
      textAlign: 'right',
      marginBottom: 20,
    },
    card: {
      backgroundColor: colors.surface,
      padding: 10,
    },
    mainButton: {
      paddingVertical: 10,
      marginBottom: 15,
    },
    secondaryButton: {
      paddingVertical: 10,
      marginBottom: 15,
    },
    buttonLabel: {
      fontSize: 16,
      fontWeight: 'bold',
    },
    section: {
      marginTop: 20,
    },
    sectionTitle: {
      textAlign: 'right',
      fontSize: 24,
      fontWeight: 'bold',
      paddingHorizontal: 20,
      marginBottom: 15,
    },
    galleryContainer: {
      paddingHorizontal: 20,
    },
    barberCard: {
      marginRight: 15,
      width: 160,
    },
    barberImage: {
      width: 160,
      height: 160,
      borderRadius: 12,
      backgroundColor: colors.surface,
    },
    barberName: {
      color: colors.text,
      marginTop: 10,
      textAlign: 'center',
      fontWeight: 'bold',
      fontSize: 16,
    },
    footer: {
      borderTopWidth: 1,
      borderTopColor: colors.surface,
      marginTop: 40,
      paddingVertical: 15,
      flexDirection: 'row',
      justifyContent: 'space-around',
    },
  });

export default HomeScreen;
