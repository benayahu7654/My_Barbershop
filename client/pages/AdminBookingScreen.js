import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { View, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Button,
  TextInput,
  Text,
  Card,
  Title,
  Avatar,
  useTheme,
} from 'react-native-paper';
import { useAuth } from '../context/AuthContext';
import { serverBaseUrl } from '../config/api';
import { addMinutes, format, addDays, getYear, getMonth } from 'date-fns';
import { he } from 'date-fns/locale';
import Toast from 'react-native-toast-message';

const StepHeader = ({ title }) => {
  const { colors } = useTheme();
  return (
    <Title
      style={{
        textAlign: 'right',
        fontFamily: 'Rubik-Bold',
        fontSize: 22,
        borderBottomWidth: 1,
        borderBottomColor: colors.surface,
        paddingBottom: 10,
        marginBottom: 15,
        color: colors.text,
      }}
    >
      {title}
    </Title>
  );
};

const SelectedItemCard = ({ title, onReset, colors }) => (
  <Card
    style={{
      backgroundColor: colors.surface,
      marginVertical: 8,
      borderRadius: 12,
    }}
    onPress={onReset}
  >
    <Card.Title
      title={title}
      titleStyle={{
        color: colors.text,
        textAlign: 'right',
        fontFamily: 'Rubik-Medium',
      }}
      right={(props) => <Button {...props}>שנה</Button>}
      rightStyle={{ marginRight: 10 }}
    />
  </Card>
);

const AdminBookingScreen = ({ navigation }) => {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { token } = useAuth();

  // States for data
  const [users, setUsers] = useState([]);
  const [barbers, setBarbers] = useState([]);
  const [barberServices, setBarberServices] = useState([]);
  const [availableSlots, setAvailableSlots] = useState([]);
  const [monthlyAvailability, setMonthlyAvailability] = useState({});

  // States for selection
  const [selectedClient, setSelectedClient] = useState(null);
  const [selectedBarber, setSelectedBarber] = useState(null);
  const [selectedService, setSelectedService] = useState(null);
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedSlot, setSelectedSlot] = useState(null);

  // States for UI
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const upcomingDays = useMemo(
    () => Array.from({ length: 30 }, (_, i) => addDays(new Date(), i)),
    []
  );

  useEffect(() => {
    const loadInitialData = async () => {
      setIsLoading(true);
      try {
        const [usersRes, barbersRes] = await Promise.all([
          fetch(`${serverBaseUrl}/api/admin/users`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
          fetch(`${serverBaseUrl}/api/barbers`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);
        const usersData = await usersRes.json();
        const barbersData = await barbersRes.json();
        if (usersData.success) setUsers(usersData.data);
        if (barbersData.success) setBarbers(barbersData.data);
      } catch (e) {
        Toast.show({ type: 'error', text1: 'שגיאה בטעינת נתונים' });
      } finally {
        setIsLoading(false);
      }
    };
    if (token) {
      loadInitialData();
    }
  }, [token]);

  useEffect(() => {
    if (!selectedBarber) return;
    const fetchServices = async () => {
      setIsLoading(true);
      try {
        const res = await fetch(
          `${serverBaseUrl}/api/barbers/${selectedBarber._id}/services`
        );
        const data = await res.json();
        if (data.success) setBarberServices(data.data);
      } catch (e) {
        Toast.show({ type: 'error', text1: 'שגיאה בטעינת שירותים' });
      } finally {
        setIsLoading(false);
      }
    };
    fetchServices();
  }, [selectedBarber]);

  useEffect(() => {
    if (!selectedService || !selectedBarber) return;
    const fetchMonthlyAvailability = async () => {
      setIsLoading(true);
      const today = new Date();
      try {
        const res = await fetch(
          `${serverBaseUrl}/api/availability/monthly?year=${getYear(
            today
          )}&month=${getMonth(today) + 1}&serviceId=${
            selectedService._id
          }&barberId=${selectedBarber._id}`
        );
        const data = await res.json();
        if (data.success) setMonthlyAvailability(data.data.availability);
      } catch (e) {
        Toast.show({ type: 'error', text1: 'שגיאה בטעינת זמינות' });
      } finally {
        setIsLoading(false);
      }
    };
    fetchMonthlyAvailability();
  }, [selectedService, selectedBarber]);

  useEffect(() => {
    if (!selectedDate || !selectedService || !selectedBarber) return;
    const fetchSlots = async () => {
      setIsLoading(true);
      try {
        const dateString = format(selectedDate, 'yyyy-MM-dd');
        const res = await fetch(
          `${serverBaseUrl}/api/availability?date=${dateString}&serviceId=${selectedService._id}&barberId=${selectedBarber._id}`
        );
        const data = await res.json();
        if (data.success) setAvailableSlots(data.data);
      } catch (e) {
        Toast.show({ type: 'error', text1: 'שגיאה בטעינת שעות' });
      } finally {
        setIsLoading(false);
      }
    };
    fetchSlots();
  }, [selectedDate, selectedService, selectedBarber]);

  const filteredUsers = useMemo(() => {
    if (!searchQuery) return users.slice(0, 10);
    return users
      .filter(
        (u) =>
          (u.firstName?.toLowerCase() || '').includes(
            searchQuery.toLowerCase()
          ) ||
          (u.lastName?.toLowerCase() || '').includes(
            searchQuery.toLowerCase()
          ) ||
          (u.phoneNumber || '').includes(searchQuery)
      )
      .slice(0, 10);
  }, [users, searchQuery]);

  const handleConfirmBooking = async () => {
    setIsSubmitting(true);
    try {
      const startTimeObject = new Date(
        `${format(selectedDate, 'yyyy-MM-dd')}T${selectedSlot}:00`
      );
      const endTimeObject = addMinutes(
        startTimeObject,
        selectedService.durationInMinutes
      );

      const bookingData = {
        userId: selectedClient._id,
        serviceId: selectedService._id,
        barberId: selectedBarber._id,
        startTime: startTimeObject.toISOString(),
        endTime: endTimeObject.toISOString(),
      };

      const response = await fetch(`${serverBaseUrl}/api/admin/appointments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(bookingData),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'השעה שבחרת נתפסה.');

      Toast.show({
        type: 'success',
        text1: `תור נקבע בהצלחה עבור ${selectedClient.firstName}`,
      });
      navigation.navigate('Admin');
    } catch (e) {
      Toast.show({
        type: 'error',
        text1: 'שגיאה בקביעת התור',
        text2: e.message,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom', 'left', 'right']}>
      <ScrollView style={styles.container}>
        <Title style={styles.pageTitle}>קביעת תור ללקוח</Title>

        {isLoading && (
          <ActivityIndicator
            animating={true}
            color={colors.primary}
            style={{ marginVertical: 20 }}
          />
        )}

        {!selectedClient ? (
          <>
            <StepHeader title="שלב 1: בחירת לקוח" />
            <TextInput
              label="חיפוש לקוח בשם או טלפון..."
              value={searchQuery}
              onChangeText={setSearchQuery}
              style={styles.searchInput}
            />
            {filteredUsers.map((user) => (
              <Card
                key={user._id}
                style={styles.itemCard}
                onPress={() => setSelectedClient(user)}
              >
                <Card.Title
                  title={`${user.firstName} ${user.lastName}`}
                  subtitle={user.phoneNumber}
                  titleStyle={styles.itemTitle}
                  subtitleStyle={styles.itemSubtitle}
                />
              </Card>
            ))}
          </>
        ) : (
          <SelectedItemCard
            title={`${selectedClient.firstName} ${selectedClient.lastName}`}
            onReset={() => setSelectedClient(null)}
            colors={colors}
          />
        )}

        {selectedClient && !selectedBarber && (
          <>
            <StepHeader title="שלב 2: בחירת ספר" />
            {barbers.map((barber) => (
              <Card
                key={barber._id}
                style={styles.itemCard}
                onPress={() => setSelectedBarber(barber)}
              >
                <Card.Title
                  title={barber.name}
                  titleStyle={styles.itemTitle}
                  left={(props) => (
                    <Avatar.Image
                      {...props}
                      size={40}
                      source={{
                        uri:
                          barber.profileImageUrl ||
                          `https://ui-avatars.com/api/?name=${barber.name}`,
                      }}
                    />
                  )}
                />
              </Card>
            ))}
          </>
        )}
        {selectedBarber && (
          <SelectedItemCard
            title={selectedBarber.name}
            onReset={() => setSelectedBarber(null)}
            colors={colors}
          />
        )}

        {selectedBarber && !selectedService && (
          <>
            <StepHeader title="שלב 3: בחירת שירות" />
            {barberServices.map((service) => (
              <Card
                key={service._id}
                style={styles.itemCard}
                onPress={() => setSelectedService(service)}
              >
                <Card.Title
                  title={service.name}
                  subtitle={`${service.price}₪ • ${service.durationInMinutes} דקות`}
                  titleStyle={styles.itemTitle}
                  subtitleStyle={styles.itemSubtitle}
                />
              </Card>
            ))}
          </>
        )}
        {selectedService && (
          <SelectedItemCard
            title={selectedService.name}
            onReset={() => setSelectedService(null)}
            colors={colors}
          />
        )}

        {selectedService && !selectedDate && (
          <>
            <StepHeader title="שלב 4: בחירת יום" />
            <View style={styles.gridContainer}>
              {upcomingDays.map((day) => {
                const dateString = format(day, 'yyyy-MM-dd');
                const isAvailable =
                  monthlyAvailability[dateString]?.hasSlots ?? false;
                return (
                  <Button
                    key={dateString}
                    mode="contained-tonal"
                    style={styles.gridButton}
                    onPress={() => isAvailable && setSelectedDate(day)}
                    disabled={!isAvailable}
                    labelStyle={
                      !isAvailable
                        ? {
                            color: colors.placeholder,
                            textDecorationLine: 'line-through',
                          }
                        : {}
                    }
                  >
                    {format(day, 'EEE, dd/MM', { locale: he })}
                  </Button>
                );
              })}
            </View>
          </>
        )}
        {selectedDate && (
          <SelectedItemCard
            title={format(selectedDate, 'EEEE, dd/MM/yyyy', { locale: he })}
            onReset={() => setSelectedDate(null)}
            colors={colors}
          />
        )}

        {selectedDate && !selectedSlot && (
          <>
            <StepHeader title="שלב 5: בחירת שעה" />
            {availableSlots.length > 0 ? (
              <View style={styles.gridContainer}>
                {availableSlots.map((slot) => (
                  <Button
                    key={slot}
                    mode="contained"
                    style={styles.gridButton}
                    onPress={() => setSelectedSlot(slot)}
                  >
                    {slot}
                  </Button>
                ))}
              </View>
            ) : (
              <Text style={styles.noSlotsText}>אין תורים פנויים ביום זה</Text>
            )}
          </>
        )}
        {selectedSlot && (
          <SelectedItemCard
            title={`שעה: ${selectedSlot}`}
            onReset={() => setSelectedSlot(null)}
            colors={colors}
          />
        )}

        {selectedClient &&
          selectedBarber &&
          selectedService &&
          selectedDate &&
          selectedSlot && (
            <>
              <StepHeader title="שלב 6: אישור פרטים" />
              <Card style={styles.summaryCard}>
                <Card.Content>
                  <Text style={styles.summaryText}>
                    לקוח: {selectedClient.firstName} {selectedClient.lastName}
                  </Text>
                  <Text style={styles.summaryText}>
                    ספר: {selectedBarber.name}
                  </Text>
                  <Text style={styles.summaryText}>
                    שירות: {selectedService.name}
                  </Text>
                  <Text style={styles.summaryText}>
                    תאריך:{' '}
                    {format(selectedDate, 'EEEE, dd/MM/yyyy', { locale: he })}
                  </Text>
                  <Text style={styles.summaryText}>שעה: {selectedSlot}</Text>
                </Card.Content>
                <Card.Actions>
                  <Button
                    mode="contained"
                    loading={isSubmitting}
                    disabled={isSubmitting}
                    onPress={handleConfirmBooking}
                    style={{ flex: 1, paddingVertical: 5 }}
                  >
                    אישור וקביעת תור
                  </Button>
                </Card.Actions>
              </Card>
            </>
          )}
      </ScrollView>
    </SafeAreaView>
  );
};

const createStyles = (colors) =>
  StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: colors.background },
    container: { flex: 1, paddingHorizontal: 15 },
    pageTitle: {
      fontSize: 28,
      fontFamily: 'Rubik-Bold',
      textAlign: 'center',
      marginVertical: 20,
      color: colors.text,
    },
    searchInput: {
      backgroundColor: colors.surface,
      marginBottom: 10,
      textAlign: 'right',
      borderRadius: 12,
    },
    itemCard: {
      backgroundColor: colors.surface,
      marginVertical: 5,
      borderRadius: 12,
    },
    itemTitle: {
      textAlign: 'right',
      color: colors.text,
    },
    itemSubtitle: {
      textAlign: 'right',
      color: colors.placeholder,
    },
    gridContainer: {
      flexDirection: 'row-reverse',
      flexWrap: 'wrap',
      justifyContent: 'flex-start',
    },
    gridButton: {
      margin: 4,
    },
    noSlotsText: {
      color: colors.notification,
      textAlign: 'center',
      width: '100%',
      marginVertical: 20,
      fontSize: 16,
    },
    summaryCard: {
      backgroundColor: colors.surface,
      marginVertical: 10,
      borderRadius: 12,
    },
    summaryText: {
      fontSize: 16,
      lineHeight: 26,
      textAlign: 'right',
      color: colors.text,
      fontFamily: 'Rubik-Regular',
    },
  });

export default AdminBookingScreen;
