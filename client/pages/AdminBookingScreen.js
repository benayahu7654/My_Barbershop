// pages/AdminBookingScreen.js
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import {
  Button,
  TextInput,
  Text,
  Card,
  Title,
  Paragraph,
  Avatar,
  useTheme,
} from 'react-native-paper';
import { useAuth } from '../context/AuthContext';
import { serverBaseUrl } from '../config/api';
import { addMinutes, format, addDays, getYear, getMonth } from 'date-fns';
import { he } from 'date-fns/locale';
import Toast from 'react-native-toast-message';

const StepHeader = ({ title, currentStep, stepNumber, colors }) => (
  <View style={createStyles(colors).stepContainer}>
    <Title
      style={[
        createStyles(colors).stepTitle,
        currentStep >= stepNumber && createStyles(colors).stepTitleCompleted,
      ]}
    >
      {title}
    </Title>
  </View>
);

const AdminBookingScreen = ({ navigation }) => {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const { token } = useAuth();

  const [step, setStep] = useState(1);
  const [users, setUsers] = useState([]);
  const [barbers, setBarbers] = useState([]);
  const [barberServices, setBarberServices] = useState([]);
  const [availableSlots, setAvailableSlots] = useState([]);
  const [monthlyAvailability, setMonthlyAvailability] = useState({});

  const [selectedClient, setSelectedClient] = useState(null);
  const [selectedBarber, setSelectedBarber] = useState(null);
  const [selectedService, setSelectedService] = useState(null);
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedSlot, setSelectedSlot] = useState(null);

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
    loadInitialData();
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
          u.firstName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          u.lastName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          u.phoneNumber?.includes(searchQuery)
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

  const renderSelectionCard = (title, onReset) => (
    <Card style={styles.card} onPress={onReset}>
      <Card.Title
        title={title}
        titleStyle={{ color: colors.text, textAlign: 'right' }}
        right={(props) => <Button {...props}>שנה</Button>}
        rightStyle={{ marginRight: 10 }}
      />
    </Card>
  );

  const resetToStep = (stepNum) => {
    setStep(stepNum);
    if (stepNum <= 1) setSelectedClient(null);
    if (stepNum <= 2) setSelectedBarber(null);
    if (stepNum <= 3) setSelectedService(null);
    if (stepNum <= 4) setSelectedDate(null);
    if (stepNum <= 5) setSelectedSlot(null);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView style={styles.container}>
        {isLoading && (
          <ActivityIndicator
            style={{ marginVertical: 20 }}
            color={colors.primary}
          />
        )}

        <StepHeader
          title="שלב 1: בחירת לקוח"
          currentStep={step}
          stepNumber={1}
          colors={colors}
        />
        {step === 1 && !isLoading && (
          <>
            <TextInput
              label="חפש לקוח לפי שם או טלפון..."
              value={searchQuery}
              onChangeText={setSearchQuery}
              style={styles.searchInput}
            />
            {filteredUsers.map((user) => (
              <Card
                key={user._id}
                style={styles.card}
                onPress={() => {
                  setSelectedClient(user);
                  setStep(2);
                }}
              >
                <Card.Content>
                  <Title style={{ color: colors.text, textAlign: 'right' }}>
                    {user.firstName} {user.lastName}
                  </Title>
                  <Paragraph
                    style={{ color: colors.placeholder, textAlign: 'right' }}
                  >
                    {user.phoneNumber}
                  </Paragraph>
                </Card.Content>
              </Card>
            ))}
          </>
        )}
        {step > 1 &&
          selectedClient &&
          renderSelectionCard(
            `${selectedClient.firstName} ${selectedClient.lastName}`,
            () => resetToStep(1)
          )}

        {step >= 2 && (
          <StepHeader
            title="שלב 2: בחירת ספר"
            currentStep={step}
            stepNumber={2}
            colors={colors}
          />
        )}
        {step === 2 &&
          !isLoading &&
          barbers.map((barber) => (
            <Card
              key={barber._id}
              style={styles.card}
              onPress={() => {
                setSelectedBarber(barber);
                setStep(3);
              }}
            >
              <Card.Title
                title={barber.name}
                titleStyle={{ color: colors.text, textAlign: 'right' }}
                left={(props) => (
                  <Avatar.Image
                    {...props}
                    source={{
                      uri:
                        barber.profileImageUrl ||
                        'https://via.placeholder.com/100',
                    }}
                  />
                )}
              />
            </Card>
          ))}
        {step > 2 &&
          selectedBarber &&
          renderSelectionCard(selectedBarber.name, () => resetToStep(2))}

        {step >= 3 && (
          <StepHeader
            title="שלב 3: בחירת שירות"
            currentStep={step}
            stepNumber={3}
            colors={colors}
          />
        )}
        {step === 3 &&
          !isLoading &&
          barberServices.map((service) => (
            <Card
              key={service._id}
              style={styles.card}
              onPress={() => {
                setSelectedService(service);
                setStep(4);
              }}
            >
              <Card.Title
                title={service.name}
                subtitle={`${service.price}₪`}
                titleStyle={{ color: colors.text, textAlign: 'right' }}
                subtitleStyle={{
                  color: colors.placeholder,
                  textAlign: 'right',
                }}
              />
            </Card>
          ))}
        {step > 3 &&
          selectedService &&
          renderSelectionCard(selectedService.name, () => resetToStep(3))}

        {step >= 4 && (
          <StepHeader
            title="שלב 4: בחירת יום"
            currentStep={step}
            stepNumber={4}
            colors={colors}
          />
        )}
        {step === 4 && !isLoading && (
          <View style={styles.gridContainer}>
            {upcomingDays.map((day) => {
              const dateString = format(day, 'yyyy-MM-dd');
              const isAvailable =
                monthlyAvailability[dateString]?.hasSlots ?? false;
              return (
                <Button
                  key={day.toString()}
                  mode={isAvailable ? 'contained-tonal' : 'outlined'}
                  style={styles.gridButton}
                  onPress={() => {
                    setSelectedDate(day);
                    setStep(5);
                  }}
                  disabled={!isAvailable}
                  labelStyle={!isAvailable ? { color: '#555' } : {}}
                >
                  {format(day, 'EEEE dd/MM', { locale: he })}
                </Button>
              );
            })}
          </View>
        )}
        {step > 4 &&
          selectedDate &&
          renderSelectionCard(
            format(selectedDate, 'EEEE, dd/MM/yyyy', { locale: he }),
            () => resetToStep(4)
          )}

        {step >= 5 && (
          <StepHeader
            title="שלב 5: בחירת שעה"
            currentStep={step}
            stepNumber={5}
            colors={colors}
          />
        )}
        {step === 5 && !isLoading && (
          <View style={styles.gridContainer}>
            {availableSlots.length > 0 ? (
              availableSlots.map((slot) => (
                <Button
                  key={slot}
                  mode="contained"
                  style={styles.gridButton}
                  onPress={() => {
                    setSelectedSlot(slot);
                    setStep(6);
                  }}
                >
                  {slot}
                </Button>
              ))
            ) : (
              <Text style={styles.noSlotsText}>אין תורים פנויים ביום זה</Text>
            )}
          </View>
        )}
        {step > 5 &&
          selectedSlot &&
          renderSelectionCard(`שעה: ${selectedSlot}`, () => resetToStep(5))}

        {step === 6 && (
          <>
            <StepHeader
              title="שלב 6: אישור פרטים"
              currentStep={step}
              stepNumber={6}
              colors={colors}
            />
            <Card style={styles.summaryCard}>
              <Card.Content>
                <Paragraph style={styles.summaryText}>
                  לקוח: {selectedClient.firstName} {selectedClient.lastName}
                </Paragraph>
                <Paragraph style={styles.summaryText}>
                  ספר: {selectedBarber.name}
                </Paragraph>
                <Paragraph style={styles.summaryText}>
                  שירות: {selectedService.name}
                </Paragraph>
                <Paragraph style={styles.summaryText}>
                  תאריך:{' '}
                  {format(selectedDate, 'EEEE, dd/MM/yyyy', { locale: he })}
                </Paragraph>
                <Paragraph style={styles.summaryText}>
                  שעה: {selectedSlot}
                </Paragraph>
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
    stepContainer: {
      borderBottomWidth: 1,
      borderBottomColor: '#333',
      paddingBottom: 10,
      marginVertical: 15,
    },
    stepTitle: { color: colors.placeholder, textAlign: 'right' },
    stepTitleCompleted: { color: colors.text, fontWeight: 'bold' },
    searchInput: {
      backgroundColor: colors.surface,
      marginBottom: 10,
      textAlign: 'right',
    },
    card: { backgroundColor: colors.surface, marginVertical: 8 },
    gridContainer: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'space-around',
    },
    gridButton: { width: '48%', marginVertical: 5 },
    noSlotsText: {
      color: colors.notification,
      textAlign: 'center',
      width: '100%',
      marginVertical: 20,
      fontSize: 16,
    },
    summaryCard: { backgroundColor: colors.surface, marginVertical: 10 },
    summaryText: {
      fontSize: 16,
      lineHeight: 26,
      textAlign: 'right',
      color: colors.text,
    },
  });

export default AdminBookingScreen;
