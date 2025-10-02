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
  const [links, setLinks] = useState({ whatsapp: '', navigation: '' });

  useFocusEffect(
    useCallback(() => {
      const fetchData = async () => {
        try {
          const [settingsRes, barbersRes, whatsappRes, navigationRes] =
            await Promise.all([
              fetch(`${serverBaseUrl}/api/settings/homeScreenMessage`),
              fetch(`${serverBaseUrl}/api/home/featured-images`),
              fetch(`${serverBaseUrl}/api/settings/whatsappLink`),
              fetch(`${serverBaseUrl}/api/settings/navigationLink`),
            ]);

          const settingsData = await settingsRes.json();
          if (settingsData.success) setBannerMessage(settingsData.data.value);

          const barbersData = await barbersRes.json();
          if (barbersData.success) setFeaturedBarbers(barbersData.data);

          const whatsappData = await whatsappRes.json();
          const navigationData = await navigationRes.json();
          setLinks({
            whatsapp: whatsappData.success ? whatsappData.data.value : '',
            navigation: navigationData.success ? navigationData.data.value : '',
          });
        } catch (error) {
          console.error('Failed to fetch home screen data:', error);
          Toast.show({
            type: 'error',
            text1: 'שגיאה',
            text2: 'לא ניתן לטעון את נתוני מסך הבית.',
          });
        }
      };
      fetchData();
    }, [])
  );

  const handleLinkPress = (url) => {
    if (url) {
      Linking.openURL(url).catch((err) =>
        Toast.show({
          type: 'error',
          text1: 'שגיאה',
          text2: 'לא ניתן לפתוח את הקישור',
        })
      );
    } else {
      Toast.show({
        type: 'info',
        text1: 'מידע',
        text2: 'הקישור אינו מוגדר במערכת.',
      });
    }
  };

  const styles = createStyles(colors);

  return (
    <SafeAreaView style={styles.safeArea}>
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
        {bannerMessage ? (
          <Text style={styles.banner}>{bannerMessage}</Text>
        ) : null}

        <Title style={styles.welcomeText}>
          היי {user ? user.firstName : 'אורח'}!
        </Title>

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

        <View style={styles.footer}>
          <Button
            icon="map-marker"
            onPress={() => handleLinkPress(links.navigation)}
          >
            נווט אלינו
          </Button>
          <Button
            icon="whatsapp"
            onPress={() => handleLinkPress(links.whatsapp)}
          >
            צור קשר
          </Button>
          <Button
            icon="star"
            onPress={() => {
              /*Link to app store */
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
      paddingBottom: 40,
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
      overflow: 'hidden',
    },
    welcomeText: {
      fontSize: 32,
      fontWeight: 'bold',
      color: colors.text,
      textAlign: 'right',
      marginVertical: 20,
      paddingHorizontal: 20,
    },
    card: {
      backgroundColor: colors.surface,
      marginHorizontal: 20,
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
      marginTop: 30,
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
