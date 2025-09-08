import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  SafeAreaView,
  Pressable,
  Alert,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { useFocusEffect } from '@react-navigation/native';
import { serverBaseUrl } from '../config/api';

const MyAppointmentsScreen = () => {
  const { token } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useFocusEffect(
    React.useCallback(() => {
      const fetchAppointments = async () => {
        if (!token) {
          setIsLoading(false);
          return;
        }
        setIsLoading(true);
        setError(null);
        try {
          const response = await fetch(
            `${serverBaseUrl}/api/appointments/my-appointments`,
            {
              method: 'GET',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
              },
            }
          );
          const data = await response.json();
          if (response.ok && data.success) {
            setAppointments(data.data);
          } else {
            throw new Error(data.message || 'Failed to fetch appointments');
          }
        } catch (err) {
          console.error('Error in fetchAppointments:', err);
          setError(err.message);
        } finally {
          setIsLoading(false);
        }
      };

      fetchAppointments();

      return () => {};
    }, [token])
  );

  const handleCancelAppointment = async (appointmentId) => {
    try {
      const response = await fetch(
        `${serverBaseUrl}/api/appointments/${appointmentId}/cancel`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
        }
      );
      const data = await response.json();

      if (response.ok) {
        Alert.alert('הצלחה', 'התור בוטל בהצלחה.');
        setAppointments((prevAppointments) =>
          prevAppointments.filter((app) => app._id !== appointmentId)
        );
      } else {
        throw new Error(data.message);
      }
    } catch (err) {
      Alert.alert('שגיאה', err.message);
    }
  };

  const confirmCancellation = (appointmentId) => {
    Alert.alert('אישור ביטול תור', 'האם אתה בטוח שברצונך לבטל את התור?', [
      { text: 'לא השאר', style: 'cancel' },
      {
        text: 'כן, בטל',
        onPress: () => handleCancelAppointment(appointmentId),
        style: 'destructive',
      },
    ]);
  };

  const renderAppointmentItem = ({ item }) => {
    const appointmentDate = new Date(item.startTime).toLocaleDateString(
      'he-IL'
    );
    const appointmentTime = new Date(item.startTime).toLocaleTimeString(
      'he-IL',
      { hour: '2-digit', minute: '2-digit', hour12: false }
    );

    return (
      <View style={styles.appointmentItem}>
        <View style={styles.appointmentInfo}>
          <Text style={styles.serviceName}>
            {item.service?.name || 'שירות לא זמין'}
          </Text>
          <Text style={styles.dateTimeText}>בתאריך: {appointmentDate}</Text>
          <Text style={styles.dateTimeText}>בשעה: {appointmentTime}</Text>
        </View>

        <View style={styles.actionsContainer}>
          <Text style={styles.statusText}>{item.status}</Text>
          {item.status === 'scheduled' && (
            <Pressable
              style={styles.cancelButton}
              onPress={() => confirmCancellation(item._id)}
            >
              <Text style={styles.cancelButtonText}>בטל תור</Text>
            </Pressable>
          )}
        </View>
      </View>
    );
  };

  if (isLoading) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <ActivityIndicator size="large" color="#0000ff" />
      </View>
    );
  }
  if (error) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <Text style={styles.errorText}>אירעה שגיאה: {error}</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <FlatList
        data={appointments}
        renderItem={renderAppointmentItem}
        keyExtractor={(item) => item._id}
        contentContainerStyle={styles.listContainer}
        ListHeaderComponent={<Text style={styles.title}>התורים הבאים שלי</Text>}
        ListEmptyComponent={
          <Text style={styles.emptyText}>אין לך תורים עתידיים כרגע.</Text>
        }
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F0F4F7' },
  container: { flex: 1 },
  centerContent: { justifyContent: 'center', alignItems: 'center' },
  listContainer: { padding: 10 },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginVertical: 20,
    color: '#333',
  },
  appointmentItem: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    marginVertical: 8,
    marginHorizontal: 16,
    borderRadius: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.22,
    shadowRadius: 2.22,
    flexDirection: 'row-reverse',
  },
  appointmentInfo: {},
  serviceName: { fontSize: 18, fontWeight: 'bold', textAlign: 'right' },
  dateTimeText: {
    fontSize: 16,
    color: 'gray',
    marginTop: 5,
    textAlign: 'right',
    flex: 1,
    alignItems: 'flex-end',
  },
  statusText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#34C759',
    alignSelf: 'flex-start',
  },
  errorText: { fontSize: 16, color: 'red', textAlign: 'center' },
  emptyText: {
    fontSize: 16,
    color: 'gray',
    textAlign: 'center',
    marginTop: 50,
  },
  actionsContainer: {
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#FF3B30',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 15,
    marginTop: 10,
  },
  cancelButtonText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
});

export default MyAppointmentsScreen;
