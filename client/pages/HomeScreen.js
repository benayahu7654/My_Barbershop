import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Image,
  Linking,
  FlatList,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import {
  Button,
  Title,
  Text,
  IconButton,
  useTheme,
  Card,
  FAB,
  Portal,
  Modal,
  List,
  ActivityIndicator,
} from 'react-native-paper';
import { format } from 'date-fns';
import { he } from 'date-fns/locale';
import { serverBaseUrl } from '../config/api';
import Toast from 'react-native-toast-message';

const HomeScreen = () => {
  const { user } = useAuth();
  const navigation = useNavigation();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [bannerMessage, setBannerMessage] = useState('');
  const [featuredBarbers, setFeaturedBarbers] = useState([]);
  const [links, setLinks] = useState({ whatsapp: '', navigation: '' });

  const [modalVisible, setModalVisible] = useState(false);
  const [nextAppointments, setNextAppointments] = useState([]);
  const [isFetchingNext, setIsFetchingNext] = useState(false);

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
            text2: 'טעינת נתוני דף הבית נכשלה',
          });
        }
      };
      fetchData();
    }, [])
  );

  const findNextAvailable = async () => {
    setIsFetchingNext(true);
    setModalVisible(true);
    try {
      const servicesRes = await fetch(`${serverBaseUrl}/api/services`);
      const servicesData = await servicesRes.json();
      if (!servicesData.success || servicesData.data.length === 0) {
        throw new Error('לא נמצאו שירותים זמינים');
      }
      const defaultServiceId = servicesData.data[0]._id;

      const response = await fetch(
        `${serverBaseUrl}/api/appointments/next-available?serviceId=${defaultServiceId}`
      );
      const data = await response.json();
      if (data.success) {
        setNextAppointments(data.data);
      } else {
        throw new Error('לא נמצאו תורים קרובים');
      }
    } catch (error) {
      Toast.show({ type: 'error', text1: 'שגיאה', text2: error.message });
      setModalVisible(false);
    } finally {
      setIsFetchingNext(false);
    }
  };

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

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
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

        {bannerMessage ? (
          <Card style={styles.bannerCard}>
            <Card.Content>
              <Text style={styles.bannerText}>{bannerMessage}</Text>
            </Card.Content>
          </Card>
        ) : null}

        <Title style={styles.welcomeText}>
          היי {user ? user.firstName : 'אורח'}!
        </Title>

        <Card style={styles.actionsCard}>
          <Card.Content>
            {user ? (
              <>
                <Button
                  mode="contained"
                  style={styles.mainButton}
                  labelStyle={styles.buttonLabel}
                  onPress={() => navigation.navigate('Booking')}
                >
                  קבע תור חדש
                </Button>
                <Button
                  mode="outlined"
                  style={styles.secondaryButton}
                  labelStyle={styles.buttonLabel}
                  onPress={() => navigation.navigate('MyAppointments')}
                >
                  התורים שלי
                </Button>
                {user.role === 'admin' && (
                  <Button
                    mode="outlined"
                    style={styles.secondaryButton}
                    labelStyle={styles.buttonLabel}
                    onPress={() => navigation.navigate('Admin')}
                  >
                    פאנל ניהול
                  </Button>
                )}
                {(user.role === 'barber' || user.role === 'admin') && (
                  <Button
                    mode="outlined"
                    style={styles.secondaryButton}
                    labelStyle={styles.buttonLabel}
                    onPress={() => navigation.navigate('BarberDashboard')}
                  >
                    פאנל ספר
                  </Button>
                )}
              </>
            ) : (
              <Button
                mode="contained"
                style={styles.mainButton}
                labelStyle={styles.buttonLabel}
                onPress={() => navigation.navigate('Login')}
              >
                התחברות / הרשמה
              </Button>
            )}
          </Card.Content>
        </Card>

        {featuredBarbers.length > 0 && (
          <View style={styles.section}>
            <Title style={styles.sectionTitle}>הצוות שלנו</Title>
            <FlatList
              horizontal
              inverted // RTL scroll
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
              /* Link to app store */
            }}
          >
            דרג אותנו
          </Button>
        </View>
      </ScrollView>
      <FAB
        icon="calendar-clock"
        style={styles.fab}
        onPress={findNextAvailable}
        label="תורים קרובים"
      />

      <Portal>
        <Modal
          visible={modalVisible}
          onDismiss={() => setModalVisible(false)}
          contentContainerStyle={styles.modalContainer}
        >
          <Title style={{ textAlign: 'right', marginBottom: 15 }}>
            5 התורים הפנויים הבאים
          </Title>
          {isFetchingNext ? (
            <ActivityIndicator color={colors.primary} size="large" />
          ) : nextAppointments.length > 0 ? (
            nextAppointments.map((app, index) => (
              <List.Item
                key={index}
                title={`אצל ${app.barber.name}`}
                description={format(
                  new Date(app.startTime),
                  'EEEE, dd/MM HH:mm',
                  { locale: he }
                )}
                titleStyle={{ textAlign: 'right' }}
                descriptionStyle={{ textAlign: 'right' }}
                left={() => <List.Icon icon="calendar" />}
              />
            ))
          ) : (
            <Text style={{ textAlign: 'center' }}>
              לא נמצאו תורים פנויים בקרוב.
            </Text>
          )}
        </Modal>
      </Portal>
    </SafeAreaView>
  );
};

const createStyles = (colors) =>
  StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: colors.background },
    scrollContainer: { paddingBottom: 40 },
    header: {
      flexDirection: 'row-reverse',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: 15,
      paddingVertical: 10,
    },
    headerTitle: { fontFamily: 'Rubik-Bold', fontSize: 24, color: colors.text },
    bannerCard: {
      marginHorizontal: 15,
      marginTop: 10,
      backgroundColor: colors.primary,
      borderRadius: 12,
    },
    bannerText: {
      color: '#000',
      fontFamily: 'Rubik-Medium',
      fontSize: 16,
      textAlign: 'center',
      lineHeight: 24,
    },
    welcomeText: {
      fontFamily: 'Rubik-Bold',
      fontSize: 32,
      textAlign: 'right',
      marginVertical: 25,
      marginHorizontal: 20,
      color: colors.text,
    },
    actionsCard: {
      marginHorizontal: 20,
      borderRadius: 20,
      backgroundColor: colors.surface,
    },
    mainButton: {
      marginBottom: 15,
      borderRadius: 12,
      paddingVertical: 8,
      backgroundColor: colors.primary,
    },
    secondaryButton: {
      marginBottom: 15,
      borderRadius: 12,
      paddingVertical: 5,
      borderColor: colors.primary,
    },
    buttonLabel: { fontFamily: 'Rubik-Bold', fontSize: 16 },
    section: { marginTop: 40 },
    sectionTitle: {
      fontFamily: 'Rubik-Bold',
      fontSize: 22,
      textAlign: 'right',
      paddingHorizontal: 20,
      marginBottom: 15,
      color: colors.text,
    },
    galleryContainer: { paddingHorizontal: 20 },
    barberCard: { marginLeft: 15, width: 140 },
    barberImage: {
      width: 140,
      height: 140,
      borderRadius: 12,
      backgroundColor: colors.surface,
    },
    barberName: {
      color: colors.text,
      marginTop: 10,
      textAlign: 'center',
      fontFamily: 'Rubik-Medium',
    },
    footer: {
      borderTopWidth: 1,
      borderTopColor: colors.surface,
      marginTop: 40,
      paddingVertical: 15,
      flexDirection: 'row',
      justifyContent: 'space-around',
    },
    fab: {
      position: 'absolute',
      margin: 16,
      left: 0,
      bottom: 0,
      backgroundColor: colors.primary,
    },
    modalContainer: {
      backgroundColor: colors.surface,
      padding: 20,
      margin: 20,
      borderRadius: 12,
    },
  });

export default HomeScreen;
