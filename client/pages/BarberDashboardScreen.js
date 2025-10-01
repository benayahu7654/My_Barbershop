// pages/BarberDashboardScreen.js
import React, { useState, useCallback } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  SafeAreaView,
} from 'react-native';
import { Text, useTheme, Card, Title, Button, List } from 'react-native-paper';
import { useFocusEffect } from '@react-navigation/native';
import { format, isToday } from 'date-fns';
import { he } from 'date-fns/locale';
import Toast from 'react-native-toast-message';
import { useAuth } from '../context/AuthContext';
import { serverBaseUrl } from '../config/api';

const BarberDashboardScreen = ({ navigation }) => {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const { token } = useAuth();

  const [appointments, setAppointments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      const fetchBarberData = async () => {
        setIsLoading(true);
        try {
          const response = await fetch(
            `${serverBaseUrl}/api/barbers/me/appointments`,
            {
              headers: { Authorization: `Bearer ${token}` },
            }
          );
          const data = await response.json();
          if (data.success) {
            setAppointments(data.data);
          } else {
            throw new Error(data.message || 'לא ניתן היה לטעון את התורים');
          }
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
      <ActivityIndicator
        style={styles.loader}
        size="large"
        color={colors.primary}
      />
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <Title style={styles.title}>לוח הבקרה שלי</Title>

      <View style={styles.navContainer}>
        <Button
          icon="image-multiple"
          mode="contained"
          style={styles.navButton}
          onPress={() => navigation.navigate('BarberGallery')}
        >
          ניהול גלריה
        </Button>
        <Button
          icon="message-text"
          mode="contained"
          style={styles.navButton}
          onPress={() => navigation.navigate('BarberMessages')}
        >
          שלח הודעה
        </Button>
        <Button
          icon="clipboard-list-outline"
          mode="contained"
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
    container: { flex: 1, backgroundColor: colors.background },
    loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    title: {
      textAlign: 'center',
      fontSize: 26,
      fontWeight: 'bold',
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
      fontSize: 20,
      marginBottom: 10,
      color: colors.text,
    },
    card: {
      backgroundColor: colors.surface,
      marginHorizontal: 15,
      marginBottom: 10,
    },
    cardTitle: { textAlign: 'right', fontWeight: 'bold', color: colors.text },
    cardSubtitle: { textAlign: 'right', color: colors.placeholder },
    timeText: {
      color: colors.primary,
      fontWeight: 'bold',
      marginRight: 15,
      alignSelf: 'center',
    },
    dateText: { textAlign: 'right', color: colors.placeholder, marginTop: 5 },
    noAppointmentsContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
    },
    noAppointmentsText: { color: colors.placeholder, fontSize: 18 },
  });

export default BarberDashboardScreen;
