// pages/HomeScreen.js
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
  Paragraph,
  IconButton,
  useTheme,
  Text,
} from 'react-native-paper';
import { serverBaseUrl } from '../config/api';

const HomeScreen = () => {
  const { user } = useAuth();
  const navigation = useNavigation();
  const { colors } = useTheme();

  const [bannerMessage, setBannerMessage] = useState('');
  const [featuredBarbers, setFeaturedBarbers] = useState([]);

  // Fetch data for the home screen
  useFocusEffect(
    useCallback(() => {
      const fetchData = async () => {
        try {
          // Fetch banner message
          const settingsRes = await fetch(
            `${serverBaseUrl}/api/settings/homeScreenMessage`
          );
          const settingsData = await settingsRes.json();
          if (settingsData.success) {
            setBannerMessage(settingsData.data.value);
          }
          // Fetch featured images
          const barbersRes = await fetch(
            `${serverBaseUrl}/api/home/featured-images`
          );
          const barbersData = await barbersRes.json();
          if (barbersData.success) {
            setFeaturedBarbers(barbersData.data);
          }
        } catch (error) {
          console.error('Failed to fetch home screen data:', error);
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
    const url =
      'https://www.google.com/maps/search/?api=1&query=your+barbershop+address';
    Linking.openURL(url);
  };

  const styles = createStyles(colors);

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Title style={styles.headerTitle}>My Barbershop</Title>
        <IconButton
          icon="menu"
          size={28}
          iconColor={colors.text}
          onPress={() => navigation.openDrawer()}
        />
      </View>
      <ScrollView>
        {/* Banner Message */}
        {bannerMessage ? (
          <Text style={styles.banner}>{bannerMessage}</Text>
        ) : null}

        {/* Main Action Buttons */}
        <View style={styles.content}>
          <Text style={styles.welcomeText}>
            היי {user ? user.firstName : 'אורח'}!
          </Text>

          {user ? (
            <>
              <Button
                mode="contained"
                style={styles.mainButton}
                onPress={() => navigation.navigate('Booking')}
              >
                קבע תור חדש
              </Button>
              <Button
                mode="outlined"
                style={styles.secondaryButton}
                onPress={() => navigation.navigate('MyAppointments')}
              >
                התורים שלי
              </Button>
              {(user.role === 'barber' || user.role === 'admin') && (
                <Button
                  mode="outlined"
                  style={styles.secondaryButton}
                  onPress={() => navigation.navigate('BarberDashboard')}
                >
                  פאנל ספר
                </Button>
              )}
              {user.role === 'admin' && (
                <Button
                  mode="outlined"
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
                style={styles.mainButton}
                onPress={() => navigation.navigate('Login')}
              >
                התחברות
              </Button>
              <Button
                mode="outlined"
                style={styles.secondaryButton}
                onPress={() => navigation.navigate('SignUp')}
              >
                הרשמה
              </Button>
            </>
          )}
        </View>

        {/* Featured Barbers Gallery */}
        {featuredBarbers.length > 0 && (
          <View>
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
            עקבו אחרינו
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
      paddingHorizontal: 10,
      paddingTop: 10,
      backgroundColor: colors.background,
    },
    headerTitle: { fontSize: 24, fontWeight: 'bold' },
    banner: {
      backgroundColor: colors.primary,
      color: 'black',
      padding: 10,
      textAlign: 'center',
      fontSize: 16,
    },
    content: { padding: 20 },
    welcomeText: {
      fontSize: 28,
      fontWeight: 'bold',
      color: colors.text,
      textAlign: 'right',
      marginBottom: 20,
    },
    mainButton: { paddingVertical: 8, marginBottom: 15 },
    secondaryButton: { paddingVertical: 8, marginBottom: 15 },
    sectionTitle: {
      textAlign: 'right',
      fontSize: 22,
      fontWeight: 'bold',
      paddingHorizontal: 20,
      marginBottom: 10,
    },
    galleryContainer: { paddingLeft: 20 },
    barberCard: { marginRight: 15, width: 150 },
    barberImage: {
      width: 150,
      height: 150,
      borderRadius: 12,
      backgroundColor: colors.surface,
    },
    barberName: {
      color: colors.text,
      marginTop: 8,
      textAlign: 'center',
      fontWeight: 'bold',
    },
    footer: {
      borderTopWidth: 1,
      borderTopColor: colors.surface,
      marginTop: 30,
      paddingVertical: 10,
      flexDirection: 'row',
      justifyContent: 'space-around',
    },
  });

export default HomeScreen;
