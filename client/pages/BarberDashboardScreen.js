// pages/BarberDashboardScreen.js

import React, { useState, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  FlatList,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react--native-safe-area-context';
import {
  Text,
  useTheme,
  Card,
  Title,
  Paragraph,
  Button,
  List,
} from 'react-native-paper';
import { useFocusEffect } from '@react-navigation/native';
import { format } from 'date-fns';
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

  const renderAppointmentItem = ({ item }) => (
    <List.Item
      key={item._id}
      title={`${item.user?.firstName || ''} ${
        item.user?.lastName || 'לקוח לא ידוע'
      }`}
      description={`${item.service?.name || 'שירות לא ידוע'}\nטלפון: ${
        item.user?.phoneNumber || 'אין'
      }`}
      right={() => (
        <Text style={styles.timeText}>
          {format(new Date(item.startTime), 'HH:mm')}
        </Text>
      )}
      left={(props) => (
        <List.Icon {...props} icon="account-circle" color={colors.text} />
      )}
      style={styles.listItem}
      titleStyle={{
        color: colors.text,
        textAlign: 'right',
        fontWeight: 'bold',
      }}
      descriptionStyle={{ color: colors.placeholder, textAlign: 'right' }}
    />
  );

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
      <View style={styles.header}>
        <Title style={styles.title}>לוח הבקרה שלי</Title>
      </View>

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
          שלח הודעה למנהל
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

      <Title style={styles.listTitle}>התורים להיום והלאה</Title>

      {appointments.length > 0 ? (
        <FlatList
          data={appointments}
          renderItem={renderAppointmentItem}
          keyExtractor={(item) => item._id}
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
    header: { padding: 20 },
    title: { textAlign: 'center', fontSize: 26, fontWeight: 'bold' },
    navContainer: {
      flexDirection: 'row',
      justifyContent: 'space-around',
      paddingHorizontal: 10,
      marginBottom: 20,
    },
    navButton: {
      flex: 1,
      marginHorizontal: 5,
    },
    listTitle: {
      textAlign: 'right',
      paddingHorizontal: 20,
      fontSize: 20,
      marginBottom: 10,
    },
    listItem: {
      backgroundColor: colors.surface,
      marginHorizontal: 15,
      marginBottom: 8,
      borderRadius: 8,
      paddingVertical: 5,
    },
    timeText: {
      color: colors.primary,
      fontSize: 16,
      fontWeight: 'bold',
      alignSelf: 'center',
      marginRight: 10,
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
  });

export default BarberDashboardScreen;
