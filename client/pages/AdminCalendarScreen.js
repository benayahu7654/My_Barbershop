// pages/AdminCalendarScreen.js

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
  FlatList,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Title,
  useTheme,
  Text,
  Button,
  List,
  TextInput,
  Card,
} from 'react-native-paper';
import { Calendar } from 'react-native-calendars';
import { Picker } from '@react-native-picker/picker';
import { format, startOfDay, getYear, getMonth } from 'date-fns';
import Toast from 'react-native-toast-message';
import { useAuth } from '../context/AuthContext';
import { serverBaseUrl } from '../config/api';

const AdminCalendarScreen = () => {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { token } = useAuth();

  const [barbers, setBarbers] = useState([]);
  const [selectedBarberId, setSelectedBarberId] = useState(null);
  const [selectedDate, setSelectedDate] = useState(
    format(new Date(), 'yyyy-MM-dd')
  );

  const [monthlyAppointments, setMonthlyAppointments] = useState([]);
  const [slotInterval, setSlotInterval] = useState('');

  const [isLoading, setIsLoading] = useState(true);
  const [isAppointmentsLoading, setIsAppointmentsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const fetchBarbers = async () => {
      try {
        const response = await fetch(`${serverBaseUrl}/api/admin/barbers`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await response.json();
        if (data.success) {
          setBarbers(data.data);
          if (data.data.length > 0) {
            setSelectedBarberId(data.data[0]._id);
            setSlotInterval(data.data[0].slotInterval?.toString() || '15');
          }
        } else {
          throw new Error('Failed to fetch barbers.');
        }
      } catch (error) {
        Toast.show({ type: 'error', text1: 'שגיאה', text2: error.message });
      } finally {
        setIsLoading(false);
      }
    };

    if (token) {
      fetchBarbers();
    }
  }, [token]);

  useEffect(() => {
    const fetchAppointments = async () => {
      if (!selectedBarberId) return;

      setIsAppointmentsLoading(true);
      const dateObj = new Date(selectedDate);
      const year = getYear(dateObj);
      const month = getMonth(dateObj) + 1;

      try {
        const response = await fetch(
          `${serverBaseUrl}/api/admin/appointments?year=${year}&month=${month}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        const data = await response.json();
        if (data.success) {
          setMonthlyAppointments(data.data);
        } else {
          throw new Error('Failed to fetch appointments.');
        }
      } catch (error) {
        Toast.show({ type: 'error', text1: 'שגיאה', text2: error.message });
        setMonthlyAppointments([]);
      } finally {
        setIsAppointmentsLoading(false);
      }
    };

    fetchAppointments();
  }, [selectedBarberId, selectedDate, token]);

  const dailyAppointments = useMemo(() => {
    if (!monthlyAppointments.length) return [];

    return monthlyAppointments
      .filter((app) => {
        const appDate = format(new Date(app.startTime), 'yyyy-MM-dd');
        return app.barber === selectedBarberId && appDate === selectedDate;
      })
      .sort((a, b) => new Date(a.startTime) - new Date(b.startTime));
  }, [monthlyAppointments, selectedBarberId, selectedDate]);

  const handleUpdateInterval = async () => {
    if (!selectedBarberId || !slotInterval) return;

    setIsSubmitting(true);
    try {
      const response = await fetch(
        `${serverBaseUrl}/api/admin/barbers/${selectedBarberId}/settings`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ slotInterval: Number(slotInterval) }),
        }
      );
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.message || 'Failed to update settings');

      Toast.show({
        type: 'success',
        text1: 'הצלחה',
        text2: 'המרווח בין תורים עודכן.',
      });
    } catch (error) {
      Toast.show({ type: 'error', text1: 'שגיאה', text2: error.message });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancelAppointment = async (appointmentId) => {
    Alert.alert('אישור ביטול תור', 'האם אתה בטוח שברצונך לבטל את התור הזה?', [
      { text: 'חזור', style: 'cancel' },
      {
        text: 'בטל את התור',
        style: 'destructive',
        onPress: async () => {
          try {
            const response = await fetch(
              `${serverBaseUrl}/api/admin/appointments/${appointmentId}/cancel`,
              {
                method: 'PUT',
                headers: { Authorization: `Bearer ${token}` },
              }
            );
            const data = await response.json();
            if (!response.ok)
              throw new Error(data.message || 'Failed to cancel appointment');

            Toast.show({
              type: 'success',
              text1: 'הצלחה',
              text2: 'התור בוטל.',
            });
            setMonthlyAppointments((prev) =>
              prev.filter((app) => app._id !== appointmentId)
            );
          } catch (error) {
            Toast.show({ type: 'error', text1: 'שגיאה', text2: error.message });
          }
        },
      },
    ]);
  };

  const renderAppointmentItem = ({ item }) => (
    <List.Item
      title={`${format(new Date(item.startTime), 'HH:mm')} - ${
        item.user.firstName
      } ${item.user.lastName}`}
      description={item.service.name}
      right={() => (
        <Button
          icon="cancel"
          textColor={colors.notification}
          onPress={() => handleCancelAppointment(item._id)}
        >
          בטל
        </Button>
      )}
      style={styles.listItem}
      titleStyle={{ color: colors.text }}
      descriptionStyle={{ color: colors.placeholder }}
    />
  );

  if (isLoading) {
    return <ActivityIndicator style={styles.loader} size="large" />;
  }

  return (
    <SafeAreaView style={styles.container} edges={['bottom', 'left', 'right']}>
      <FlatList
        ListHeaderComponent={
          <>
            <Title style={styles.title}>לוח שנה ניהולי</Title>

            <Card style={styles.card}>
              <Card.Content>
                <Title style={styles.cardTitle}>1. בחר ספר</Title>
                <View style={styles.pickerContainer}>
                  <Picker
                    selectedValue={selectedBarberId}
                    onValueChange={(itemValue) => {
                      setSelectedBarberId(itemValue);
                      const barber = barbers.find((b) => b._id === itemValue);
                      if (barber) {
                        setSlotInterval(
                          barber.slotInterval?.toString() || '15'
                        );
                      }
                    }}
                    style={{ color: colors.text }}
                  >
                    {barbers.map((barber) => (
                      <Picker.Item
                        key={barber._id}
                        label={barber.name}
                        value={barber._id}
                      />
                    ))}
                  </Picker>
                </View>
              </Card.Content>
            </Card>

            {selectedBarberId && (
              <>
                <Card style={styles.card}>
                  <Card.Content>
                    <Title style={styles.cardTitle}>2. בחר תאריך</Title>
                    <Calendar
                      current={selectedDate}
                      onDayPress={(day) => setSelectedDate(day.dateString)}
                      markedDates={{
                        [selectedDate]: {
                          selected: true,
                          selectedColor: colors.primary,
                        },
                      }}
                      theme={{
                        calendarBackground: colors.surface,
                        dayTextColor: colors.text,
                        textDisabledColor: colors.disabled,
                        monthTextColor: colors.text,
                        arrowColor: colors.primary,
                        todayTextColor: colors.accent,
                      }}
                      style={styles.calendar}
                    />
                  </Card.Content>
                </Card>

                <Card style={styles.card}>
                  <Card.Content>
                    <Title style={styles.cardTitle}>3. הגדרות לספר הנבחר</Title>
                    <TextInput
                      label="מרווח בין תורים (בדקות)"
                      value={slotInterval}
                      onChangeText={setSlotInterval}
                      keyboardType="numeric"
                      mode="outlined"
                      style={styles.input}
                    />
                    <Button
                      mode="contained"
                      onPress={handleUpdateInterval}
                      loading={isSubmitting}
                      disabled={isSubmitting}
                      style={{ marginTop: 10 }}
                    >
                      שמור הגדרות
                    </Button>
                  </Card.Content>
                </Card>

                <Title style={styles.listTitle}>
                  תורים ליום {format(new Date(selectedDate), 'dd/MM/yyyy')}
                </Title>
                {isAppointmentsLoading && (
                  <ActivityIndicator style={{ marginVertical: 20 }} />
                )}
              </>
            )}
          </>
        }
        data={dailyAppointments}
        renderItem={renderAppointmentItem}
        keyExtractor={(item) => item._id}
        ListEmptyComponent={
          !isAppointmentsLoading && selectedBarberId ? (
            <Text style={styles.emptyText}>אין תורים ביום זה לספר הנבחר.</Text>
          ) : null
        }
        contentContainerStyle={{ paddingBottom: 20 }}
      />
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
    },
    title: {
      fontSize: 28,
      textAlign: 'center',
      marginVertical: 20,
      color: colors.text,
    },
    card: {
      marginVertical: 8,
      marginHorizontal: 15,
      backgroundColor: colors.surface,
    },
    cardTitle: {
      textAlign: 'right',
      marginBottom: 10,
      fontSize: 20,
    },
    pickerContainer: {
      borderColor: colors.placeholder,
      borderWidth: 1,
      borderRadius: 4,
    },
    calendar: {
      borderRadius: 8,
    },
    input: {
      backgroundColor: colors.background,
    },
    listTitle: {
      textAlign: 'right',
      fontSize: 22,
      marginTop: 20,
      marginRight: 15,
    },
    listItem: {
      backgroundColor: colors.surface,
      marginHorizontal: 15,
      marginTop: 5,
      borderRadius: 8,
    },
    emptyText: {
      textAlign: 'center',
      marginTop: 20,
      fontSize: 16,
      color: colors.placeholder,
    },
  });

export default AdminCalendarScreen;
