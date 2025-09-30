import React, { useState, useEffect, useMemo } from 'react';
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
} from 'react-native-paper';
import { useAuth } from '../context/AuthContext';
import { serverBaseUrl } from '../config/api';
import { addMinutes, format, addDays } from 'date-fns';
import { he } from 'date-fns/locale';
import Toast from 'react-native-toast-message';

// --- Colors (Hardcoded for simplicity) ---
const colors = {
  primary: '#BB86FC',
  background: '#121212',
  surface: '#1E1E1E',
  text: '#FFFFFF',
  placeholder: 'rgba(255, 255, 255, 0.7)',
  notification: '#FF453A',
};

const StepHeader = ({ title, currentStep, stepNumber }) => (
  <View style={styles.stepContainer}>
    <Title
      style={[
        styles.stepTitle,
        currentStep > stepNumber && styles.stepTitleCompleted,
      ]}
    >
      {title}
    </Title>
  </View>
);

const AdminBookingScreen = ({ navigation }) => {
  const { token } = useAuth();

  const [step, setStep] = useState(1);
  const [users, setUsers] = useState([]);
  const [barbers, setBarbers] = useState([]);
  const [barberServices, setBarberServices] = useState([]);
  const [availableSlots, setAvailableSlots] = useState([]);

  const [selectedClient, setSelectedClient] = useState(null);
  const [selectedBarber, setSelectedBarber] = useState(null);
  const [selectedService, setSelectedService] = useState(null);
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedSlot, setSelectedSlot] = useState(null);

  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const upcomingDays = useMemo(
    () => Array.from({ length: 14 }, (_, i) => addDays(new Date(), i)),
    []
  );

  useEffect(() => {
    const loadInitialData = async () => {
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
    if (!searchQuery) return users.slice(0, 15);
    return users
      .filter(
        (u) =>
          u.firstName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          u.phoneNumber?.includes(searchQuery)
      )
      .slice(0, 15);
  }, [users, searchQuery]);

  const handleConfirmBooking = async () => {
    // בדיקה מקדימה: האם לשירות יש משך זמן תקין?
    // שים לב שהבדיקה כאן עודכנה גם כן
    if (
      !selectedService ||
      typeof selectedService.durationInMinutes !== 'number' ||
      selectedService.durationInMinutes <= 0
    ) {
      Toast.show({
        type: 'error',
        text1: 'שגיאה',
        text2: 'לשירות שנבחר אין משך זמן מוגדר. נא לעדכן את פרטי השירות.',
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const startTimeObject = new Date(
        `${format(selectedDate, 'yyyy-MM-dd')}T${selectedSlot}:00`
      );

      // <-- !!! התיקון כאן !!!
      const endTimeObject = addMinutes(
        startTimeObject,
        selectedService.durationInMinutes
      );

      if (isNaN(endTimeObject.getTime())) {
        throw new Error('Calculation resulted in an invalid date.');
      }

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
        titleStyle={{ color: colors.text }}
        right={(props) => <Button {...props}>שנה</Button>}
      />
    </Card>
  );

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
                  <Title style={{ color: colors.text }}>
                    {user.firstName} {user.lastName}
                  </Title>
                  <Paragraph style={{ color: colors.placeholder }}>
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
            () => setStep(1)
          )}

        {step >= 2 && (
          <StepHeader
            title="שלב 2: בחירת ספר"
            currentStep={step}
            stepNumber={2}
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
                titleStyle={{ color: colors.text }}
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
          renderSelectionCard(selectedBarber.name, () => setStep(2))}

        {step >= 3 && (
          <StepHeader
            title="שלב 3: בחירת שירות"
            currentStep={step}
            stepNumber={3}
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
                titleStyle={{ color: colors.text }}
                subtitleStyle={{ color: colors.placeholder }}
              />
            </Card>
          ))}
        {step > 3 &&
          selectedService &&
          renderSelectionCard(selectedService.name, () => setStep(3))}

        {step >= 4 && (
          <StepHeader
            title="שלב 4: בחירת יום"
            currentStep={step}
            stepNumber={4}
          />
        )}
        {step === 4 && (
          <View style={styles.gridContainer}>
            {upcomingDays.map((day) => (
              <Button
                key={day.toString()}
                mode="outlined"
                style={styles.gridButton}
                onPress={() => {
                  setSelectedDate(day);
                  setStep(5);
                }}
              >
                {format(day, 'EEEE dd/MM', { locale: he })}
              </Button>
            ))}
          </View>
        )}
        {step > 4 &&
          selectedDate &&
          renderSelectionCard(
            format(selectedDate, 'EEEE, dd/MM/yyyy', { locale: he }),
            () => setStep(4)
          )}

        {step >= 5 && (
          <StepHeader
            title="שלב 5: בחירת שעה"
            currentStep={step}
            stepNumber={5}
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
              <Text style={styles.noSlotsText}>אין תורים פנויים</Text>
            )}
          </View>
        )}
        {step > 5 &&
          selectedSlot &&
          renderSelectionCard(`שעה: ${selectedSlot}`, () => setStep(5))}

        {step === 6 && (
          <>
            <StepHeader
              title="שלב 6: אישור פרטים"
              currentStep={step}
              stepNumber={6}
            />
            <Card style={styles.summaryCard}>
              <Card.Content>
                <Paragraph style={styles.summaryText}>
                  לקוח: {selectedClient.firstName}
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
                  style={{ flex: 1 }}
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

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  container: { flex: 1, paddingHorizontal: 15 },
  stepContainer: {
    borderBottomWidth: 1,
    borderBottomColor: '#333',
    paddingBottom: 10,
    marginVertical: 15,
  },
  stepTitle: { color: colors.placeholder },
  stepTitleCompleted: { color: colors.text },
  searchInput: {
    backgroundColor: colors.surface,
    marginBottom: 10,
    textAlign: 'right',
  },
  card: { backgroundColor: colors.surface, marginVertical: 8 },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  gridButton: { width: '48%', marginVertical: 5 },
  noSlotsText: {
    color: colors.notification,
    textAlign: 'center',
    width: '100%',
    marginVertical: 20,
  },
  summaryCard: { backgroundColor: colors.surface, marginVertical: 10 },
  summaryText: {
    fontSize: 16,
    lineHeight: 24,
    textAlign: 'right',
    color: colors.text,
  },
});

export default AdminBookingScreen;
