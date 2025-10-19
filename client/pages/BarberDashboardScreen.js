import React, { useState, useCallback } from 'react';
import { View, StyleSheet, FlatList, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text, useTheme, Card, Title, Button, List } from 'react-native-paper';
import { useFocusEffect } from '@react-navigation/native';
import { format, isToday } from 'date-fns';
import { he } from 'date-fns/locale';
import Toast from 'react-native-toast-message';
import { useAuth } from '../context/AuthContext';
import { serverBaseUrl } from '../config/api';
import { Avatar, IconButton } from 'react-native-paper';
import * as ImagePicker from 'expo-image-picker';

const BarberDashboardScreen = ({ navigation }) => {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const { token } = useAuth();

  const [barberProfile, setBarberProfile] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      const fetchBarberData = async () => {
        setIsLoading(true);
        try {
          const [appointmentsRes, profileRes] = await Promise.all([
            fetch(`${serverBaseUrl}/api/barbers/me/appointments`, {
              headers: { Authorization: `Bearer ${token}` },
            }),
            fetch(`${serverBaseUrl}/api/barbers/me`, {
              headers: { Authorization: `Bearer ${token}` },
            }),
          ]);

          const appointmentsData = await appointmentsRes.json();
          if (appointmentsData.success) setAppointments(appointmentsData.data);
          else
            throw new Error(appointmentsData.message || 'לא ניתן לטעון תורים');

          const profileData = await profileRes.json();
          if (profileData.success) setBarberProfile(profileData.data);
          else throw new Error(profileData.message || 'לא ניתן לטעון פרופיל');
        } catch (error) {
          Toast.show({ type: 'error', text1: 'שגיאה', text2: error.message });
        } finally {
          setIsLoading(false);
        }
      };

      if (token) {
        fetchBarberData();
      }
    }, [token])
  );

  const handleChangeProfilePicture = async () => {
    const permissionResult =
      await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (permissionResult.granted === false) {
      alert('נדרשת הרשאה כדי לגשת לתמונות!');
      return;
    }

    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaType.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
    });

    if (!result.canceled) {
      const uri = result.assets[0].uri;
      const formData = new FormData();
      formData.append('profileImage', {
        uri: uri,
        name: `profile_${user.id}.jpg`,
        type: 'image/jpeg',
      });

      setIsLoading(true);
      try {
        const response = await fetch(
          `${serverBaseUrl}/api/barbers/me/profile-image`,
          {
            method: 'PUT',
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'multipart/form-data',
            },
            body: formData,
          }
        );

        const data = await response.json();
        if (!response.ok) throw new Error(data.message || 'העלאה נכשלה');

        setBarberProfile(data.data);
        Toast.show({
          type: 'success',
          text1: 'הצלחה',
          text2: 'תמונת הפרופיל עודכנה.',
        });
      } catch (error) {
        Toast.show({
          type: 'error',
          text1: 'שגיאת העלאה',
          text2: error.message,
        });
      } finally {
        setIsLoading(false);
      }
    }
  };

  const renderAppointmentItem = ({ item }) => {
    const appointmentDate = new Date(item.startTime);
    const dateText = isToday(appointmentDate)
      ? 'היום'
      : format(appointmentDate, 'EEEE, dd/MM', { locale: he });

    return (
      <Card style={styles.card}>
        <Card.Title
          title={`${item.user?.firstName || ''} ${
            item.user?.lastName || 'לקוח לא ידוע'
          }`}
          subtitle={`${item.service?.name || 'שירות לא ידוע'} • ${
            item.user?.phoneNumber || 'טלפון לא זמין'
          }`}
          titleStyle={styles.cardTitle}
          subtitleStyle={styles.cardSubtitle}
          left={(props) => (
            <List.Icon {...props} icon="account-circle" color={colors.text} />
          )}
          right={(props) => (
            <Title {...props} style={styles.timeText}>
              {format(appointmentDate, 'HH:mm')}
            </Title>
          )}
        />
        <Card.Content>
          <Text style={styles.dateText}>{dateText}</Text>
        </Card.Content>
      </Card>
    );
  };

  if (isLoading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['bottom', 'left', 'right']}>
      <View style={styles.profileHeader}>
        <Avatar.Image
          size={80}
          source={{
            uri:
              barberProfile?.profileImageUrl ||
              'https://via.placeholder.com/100',
          }}
        />
        <IconButton
          icon="camera"
          size={20}
          style={styles.cameraIcon}
          onPress={handleChangeProfilePicture}
        />
        <Title style={styles.title}>{barberProfile?.name || 'לוח בקרה'}</Title>
      </View>
      <View style={styles.navContainer}>
        <Button
          icon="image-multiple"
          mode="contained-tonal"
          style={styles.navButton}
          onPress={() => navigation.navigate('BarberGallery')}
        >
          ניהול גלריה
        </Button>
        <Button
          icon="message-text"
          mode="contained-tonal"
          style={styles.navButton}
          onPress={() => navigation.navigate('BarberMessages')}
        >
          שלח הודעה
        </Button>
        <Button
          icon="clipboard-list-outline"
          mode="contained-tonal"
          style={styles.navButton}
          onPress={() => navigation.navigate('BarberWaitingList')}
        >
          רשימות המתנה
        </Button>
      </View>

      <Title style={styles.listTitle}>התורים הקרובים</Title>

      {appointments.length > 0 ? (
        <FlatList
          data={appointments}
          renderItem={renderAppointmentItem}
          keyExtractor={(item) => item._id}
          contentContainerStyle={{ paddingHorizontal: 10 }}
        />
      ) : (
        <View style={styles.noAppointmentsContainer}>
          <Text style={styles.noAppointmentsText}>אין תורים עתידיים כרגע.</Text>
        </View>
      )}
    </SafeAreaView>
  );
};

const createStyles = (colors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    loader: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: colors.background,
    },
    title: {
      textAlign: 'center',
      fontSize: 26,
      fontFamily: 'Rubik-Bold',
      marginVertical: 20,
      color: colors.text,
    },
    navContainer: {
      flexDirection: 'row-reverse',
      justifyContent: 'center',
      paddingHorizontal: 10,
      marginBottom: 20,
      flexWrap: 'wrap',
    },
    navButton: { margin: 5 },
    listTitle: {
      textAlign: 'right',
      paddingHorizontal: 20,
      fontSize: 22,
      marginBottom: 10,
      color: colors.text,
      fontFamily: 'Rubik-Bold',
    },
    card: {
      backgroundColor: colors.surface,
      marginHorizontal: 15,
      marginBottom: 10,
      borderRadius: 12,
    },
    cardTitle: {
      textAlign: 'right',
      fontFamily: 'Rubik-Bold',
      color: colors.text,
    },
    cardSubtitle: {
      textAlign: 'right',
      color: colors.placeholder,
    },
    timeText: {
      color: colors.primary,
      fontFamily: 'Rubik-Bold',
      marginRight: 15,
      alignSelf: 'center',
    },
    dateText: {
      textAlign: 'right',
      color: colors.placeholder,
      marginTop: 5,
    },
    noAppointmentsContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
    },
    noAppointmentsText: {
      color: colors.placeholder,
      fontSize: 18,
    },
    profileHeader: {
      alignItems: 'center',
      marginTop: 20,
      marginBottom: 10,
    },
    title: {
      textAlign: 'center',
      fontSize: 26,
      fontFamily: 'Rubik-Bold',
      marginTop: 10,
      color: colors.text,
    },
    cameraIcon: {
      position: 'absolute',
      bottom: 0,
      right: '35%',
      backgroundColor: colors.surface,
    },
  });

export default BarberDashboardScreen;
