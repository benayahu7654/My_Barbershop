import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Pressable,
  ActivityIndicator,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { serverBaseUrl } from '../config/api';
import {
  format,
  addDays,
  getYear,
  getMonth,
  getDay,
  set,
  isAfter,
  startOfDay,
  isBefore,
  isSameMonth,
} from 'date-fns';
import { he } from 'date-fns/locale';
import Toast from 'react-native-toast-message';
import {
  Button,
  Text,
  useTheme,
  Title,
  Portal,
  Modal,
} from 'react-native-paper';

const StepCard = ({ title, children, isVisible, isLoading }) => {
  if (!isVisible) return null;
  const { colors } = useTheme();
  return (
    <View
      style={{
        backgroundColor: colors.surface,
        borderRadius: 20,
        padding: 20,
        marginVertical: 8,
      }}
    >
      <Title
        style={{
          textAlign: 'right',
          fontFamily: 'Rubik-Bold',
          marginBottom: 15,
          color: colors.text,
          fontSize: 22,
        }}
      >
        {title}
      </Title>

      {isLoading ? (
        <ActivityIndicator
          color={colors.primary}
          style={{ marginVertical: 20 }}
        />
      ) : (
        children
      )}
    </View>
  );
};

const BookingScreen = ({ navigation }) => {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { token } = useAuth();

  const [barbers, setBarbers] = useState([]);
  const [barberServices, setBarberServices] = useState([]);
  const [monthlyAvailability, setMonthlyAvailability] = useState({});
  const [availableSlots, setAvailableSlots] = useState([]);
  const [bookingAdvanceDays, setBookingAdvanceDays] = useState(14);

  const [selectedBarber, setSelectedBarber] = useState(null);
  const [selectedService, setSelectedService] = useState(null);
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedSlot, setSelectedSlot] = useState(null);

  const [isLoading, setIsLoading] = useState({
    barbers: true,
    services: false,
    days: false,
    slots: false,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isConfirmModalVisible, setIsConfirmModalVisible] = useState(false);

  const isBarberWorkingAndRelevant = useCallback((date, barber) => {
    if (!date || !barber || !barber.workingHours) return false;

    if (isBefore(date, startOfDay(new Date()))) {
      return false;
    }

    const dayOfWeek = getDay(date);
    const workingHours = barber.workingHours.find(
      (wh) => wh.dayOfWeek === dayOfWeek
    );

    if (!workingHours || !workingHours.isWorking) {
      return false;
    }

    const [endHour, endMinute] = workingHours.endTime.split(':').map(Number);
    const endOfDayTime = set(date, {
      hours: endHour,
      minutes: endMinute,
      seconds: 0,
      milliseconds: 0,
    });

    if (isAfter(new Date(), endOfDayTime)) {
      return false;
    }

    return true;
  }, []);

  useEffect(() => {
    const fetchBarbers = async () => {
      setIsLoading((prev) => ({ ...prev, barbers: true }));
      try {
        const response = await fetch(`${serverBaseUrl}/api/barbers`);
        const data = await response.json();
        if (data.success) setBarbers(data.data);
        else throw new Error('לא ניתן היה לטעון את רשימת הספרים.');
      } catch (e) {
        Toast.show({ type: 'error', text1: 'שגיאת רשת', text2: e.message });
      } finally {
        setIsLoading((prev) => ({ ...prev, barbers: false }));
      }
    };
    fetchBarbers();
  }, []);

  useEffect(() => {
    if (!selectedBarber) return;
    const fetchServices = async () => {
      setIsLoading((prev) => ({ ...prev, services: true }));
      setBarberServices([]);
      try {
        const response = await fetch(
          `${serverBaseUrl}/api/barbers/${selectedBarber._id}/services`
        );
        const data = await response.json();
        if (data.success) setBarberServices(data.data);
      } catch (e) {
        Toast.show({ type: 'error', text1: 'שגיאת רשת', text2: e.message });
      } finally {
        setIsLoading((prev) => ({ ...prev, services: false }));
      }
    };
    fetchServices();
  }, [selectedBarber]);

  // *** לוגיקה מעודכנת לטעינת זמינות רב-חודשית (תיקון 1) ***
  useEffect(() => {
    if (!selectedBarber || !selectedService) return;
    const fetchAvailability = async () => {
      setIsLoading((prev) => ({ ...prev, days: true }));
      const today = new Date();

      const fetchMonth = async (date) => {
        const year = getYear(date);
        const month = getMonth(date) + 1;
        const res = await fetch(
          `${serverBaseUrl}/api/availability/monthly?year=${year}&month=${month}&serviceId=${selectedService._id}&barberId=${selectedBarber._id}`
        );
        return await res.json();
      };

      try {
        const data1 = await fetchMonth(today);
        let combinedAvailability = {};
        let daysToBook = 14;

        if (data1.success) {
          combinedAvailability = { ...data1.data.availability };
          daysToBook = data1.data.bookingAdvanceDays || 14;
          setBookingAdvanceDays(daysToBook);
        } else {
          throw new Error(data1.message || 'שגיאה בטעינת זמינות');
        }

        const maxDate = addDays(today, daysToBook - 1);

        if (!isSameMonth(today, maxDate)) {
          const data2 = await fetchMonth(maxDate);

          if (data2.success) {
            combinedAvailability = {
              ...combinedAvailability,
              ...data2.data.availability,
            };
          }
        }

        setMonthlyAvailability(combinedAvailability);
      } catch (e) {
        Toast.show({ type: 'error', text1: 'שגיאת רשת', text2: e.message });
      } finally {
        setIsLoading((prev) => ({ ...prev, days: false }));
      }
    };
    fetchAvailability();
  }, [selectedBarber, selectedService]);

  useEffect(() => {
    if (!selectedBarber || !selectedService || !selectedDate) return;
    const fetchSlots = async () => {
      setIsLoading((prev) => ({ ...prev, slots: true }));
      setAvailableSlots([]);
      try {
        const dateString = format(selectedDate, 'yyyy-MM-dd');
        const res = await fetch(
          `${serverBaseUrl}/api/availability?date=${dateString}&serviceId=${selectedService._id}&barberId=${selectedBarber._id}`
        );
        const data = await res.json();
        if (data.success) setAvailableSlots(data.data);
      } catch (e) {
        Toast.show({ type: 'error', text1: 'שגיאת רשת', text2: e.message });
      } finally {
        setIsLoading((prev) => ({ ...prev, slots: false }));
      }
    };
    fetchSlots();
  }, [selectedBarber, selectedService, selectedDate]);

  const handleSelectBarber = (barber) => {
    setSelectedBarber(barber);
    setSelectedService(null);
    setSelectedDate(null);
    setSelectedSlot(null);
    setBookingAdvanceDays(14);
  };

  const handleSelectService = (service) => {
    setSelectedService(service);
    setSelectedDate(null);
    setSelectedSlot(null);
  };

  const handleSelectDate = (date) => {
    setSelectedDate(date);
    setSelectedSlot(null);
  };

  const handleSelectSlot = (slot) => {
    setSelectedSlot(slot);
    setIsConfirmModalVisible(true);
  };

  const handleConfirmBooking = async () => {
    setIsConfirmModalVisible(false);
    setIsSubmitting(true);
    try {
      const startTimeString = `${format(
        selectedDate,
        'yyyy-MM-dd'
      )}T${selectedSlot}:00`;
      const response = await fetch(`${serverBaseUrl}/api/appointments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          serviceId: selectedService._id,
          barberId: selectedBarber._id,
          startTime: new Date(startTimeString).toISOString(),
        }),
      });
      const data = await response.json();
      if (response.ok) {
        Toast.show({ type: 'success', text1: 'התור נקבע בהצלחה!' });
        navigation.replace('MyAppointments');
      } else {
        throw new Error(data.message || 'השעה שבחרת נתפסה. נא לבחור שעה אחרת.');
      }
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

  const handleJoinWaitingList = async (type) => {
    // ... (הקוד הקיים)
    setIsSubmitting(true);
    try {
      const body = {
        type,
        date: selectedDate,
        barberId: selectedBarber._id,
        serviceId: selectedService._id,
      };
      const response = await fetch(`${serverBaseUrl}/api/waiting-list/join`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(body),
      });
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.message || 'ההצטרפות לרשימת ההמתנה נכשלה.');
      Toast.show({ type: 'success', text1: 'הצלחה!', text2: data.message });
      navigation.goBack();
    } catch (e) {
      Toast.show({ type: 'error', text1: 'שגיאה', text2: e.message });
    } finally {
      setIsSubmitting(false);
    }
  };

  const upcomingDays = useMemo(
    () =>
      Array.from({ length: bookingAdvanceDays }, (_, i) =>
        addDays(new Date(), i)
      ),
    [bookingAdvanceDays]
  );

  const canJoinWaitingList = isBarberWorkingAndRelevant(
    selectedDate,
    selectedBarber
  );

  if (isLoading.barbers) {
    // ... (מסך טעינה)
    return (
      <View style={styles.centerContent}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom', 'left', 'right']}>
      <ScrollView style={styles.container}>
        <Title style={styles.pageTitle}>הזמנת תור</Title>

        <StepCard
          title="1. בחירת ספר"
          isVisible={true}
          isLoading={isLoading.barbers}
        >
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ flexDirection: 'row-reverse' }}
          >
            {barbers.map((barber) => (
              <Pressable
                key={barber._id}
                style={[
                  styles.choiceChip,
                  selectedBarber?._id === barber._id &&
                    styles.choiceChipSelected,
                ]}
                onPress={() => handleSelectBarber(barber)}
              >
                <Image
                  source={{
                    uri:
                      barber.profileImageUrl ||
                      'https://via.placeholder.com/100',
                  }}
                  style={styles.avatar}
                />
                <Text
                  style={[
                    styles.chipText,
                    selectedBarber?._id === barber._id &&
                      styles.chipTextSelected,
                  ]}
                >
                  {barber.name}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </StepCard>

        <StepCard
          title="2. בחירת שירות"
          isVisible={!!selectedBarber}
          isLoading={isLoading.services}
        >
          {barberServices.map((service) => (
            <Pressable
              key={service._id}
              style={[
                styles.serviceItem,
                selectedService?._id === service._id &&
                  styles.serviceItemSelected,
              ]}
              onPress={() => handleSelectService(service)}
            >
              <View>
                <Text
                  style={[
                    styles.serviceName,
                    selectedService?._id === service._id &&
                      styles.chipTextSelected,
                  ]}
                >
                  {service.name}
                </Text>

                <Text
                  style={[
                    styles.serviceDuration,
                    selectedService?._id === service._id && {
                      color: 'rgba(0,0,0,0.7)',
                    },
                  ]}
                >
                  {service.durationInMinutes} דקות
                </Text>
              </View>

              <Text
                style={[
                  styles.servicePrice,
                  selectedService?._id === service._id &&
                    styles.chipTextSelected,
                ]}
              >
                {service.price}₪
              </Text>
            </Pressable>
          ))}
        </StepCard>

        <StepCard
          title="3. בחירת יום"
          isVisible={!!selectedService}
          isLoading={isLoading.days}
        >
          <View style={styles.gridContainer}>
            {upcomingDays.map((day) => {
              const dateString = format(day, 'yyyy-MM-dd');
              const isAvailable =
                monthlyAvailability[dateString]?.hasSlots ?? false;
              const isSelected =
                selectedDate &&
                format(selectedDate, 'yyyy-MM-dd') === dateString;
              return (
                <Button
                  key={dateString}
                  mode={isSelected ? 'contained' : 'contained-tonal'}
                  style={styles.gridButton}
                  onPress={() => isAvailable && handleSelectDate(day)}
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
        </StepCard>
        <StepCard
          title="4. בחירת שעה"
          isVisible={!!selectedDate}
          isLoading={isLoading.slots}
        >
          {availableSlots.length > 0 ? (
            <View style={styles.gridContainer}>
              {availableSlots.map((slot) => (
                <Button
                  key={slot}
                  mode="contained"
                  style={styles.gridButton}
                  onPress={() => handleSelectSlot(slot)}
                >
                  {slot}
                </Button>
              ))}
            </View>
          ) : (
            <View style={{ alignItems: 'center' }}>
              <Text style={styles.noSlotsText}>
                {canJoinWaitingList
                  ? 'לא נותרו תורים פנויים ביום זה.'
                  : 'הספר אינו מקבל תורים או רשימות המתנה במועד זה.'}
              </Text>
              {canJoinWaitingList && (
                <Button
                  mode="outlined"
                  onPress={() => handleJoinWaitingList('day')}
                  loading={isSubmitting}
                  disabled={isSubmitting}
                >
                  הצטרף לרשימת המתנה
                </Button>
              )}
            </View>
          )}
        </StepCard>
        <View style={{ height: 40 }} />
      </ScrollView>

      <Portal>
        <Modal
          visible={isConfirmModalVisible}
          onDismiss={() => setIsConfirmModalVisible(false)}
          contentContainerStyle={styles.modalContent}
        >
          <Title style={styles.modalTitle}>אישור והזמנת התור</Title>
          <Text style={styles.modalText}>שירות: {selectedService?.name}</Text>
          <Text style={styles.modalText}>אצל: {selectedBarber?.name}</Text>
          <Text style={styles.modalText}>
            בתאריך:
            {selectedDate &&
              format(selectedDate, 'EEEE, dd/MM/yyyy', { locale: he })}
          </Text>
          <Text style={styles.modalText}>בשעה: {selectedSlot}</Text>
          <View style={styles.modalButtonContainer}>
            <Button
              style={styles.modalButton}
              onPress={() => setIsConfirmModalVisible(false)}
              mode="outlined"
            >
              ביטול
            </Button>
            <Button
              style={styles.modalButton}
              onPress={handleConfirmBooking}
              loading={isSubmitting}
              disabled={isSubmitting}
              mode="contained"
            >
              אשר וקבע תור
            </Button>
          </View>
        </Modal>
      </Portal>
    </SafeAreaView>
  );
};

const createStyles = (colors) =>
  StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: colors.background },
    container: { flex: 1 },
    pageTitle: {
      fontSize: 28,
      fontFamily: 'Rubik-Bold',
      textAlign: 'right',
      margin: 15,
      color: colors.text,
    },
    centerContent: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: colors.background,
    },
    choiceChip: {
      flexDirection: 'row-reverse',
      alignItems: 'center',
      backgroundColor: colors.surface,
      padding: 8,
      paddingHorizontal: 15,
      borderRadius: 30,
      marginRight: 10,
      borderWidth: 1,
      borderColor: colors.surface,
    },
    choiceChipSelected: { backgroundColor: colors.primary },
    chipText: { color: colors.text, fontFamily: 'Rubik-Medium', fontSize: 16 },
    chipTextSelected: { color: '#000', fontFamily: 'Rubik-Bold' },
    avatar: { width: 30, height: 30, borderRadius: 15, marginLeft: 8 },
    serviceItem: {
      flexDirection: 'row-reverse',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: 15,
      backgroundColor: colors.surface,
      borderRadius: 12,
      marginBottom: 10,
    },
    serviceItemSelected: { backgroundColor: colors.primary },
    serviceName: {
      color: colors.text,
      fontFamily: 'Rubik-Medium',
      textAlign: 'right',
      fontSize: 16,
    },
    serviceDuration: {
      color: colors.placeholder,
      fontSize: 13,
      textAlign: 'right',
      marginTop: 2,
    },
    servicePrice: {
      color: colors.primary,
      fontFamily: 'Rubik-Bold',
      fontSize: 16,
    },
    gridContainer: {
      flexDirection: 'row-reverse',
      flexWrap: 'wrap',
      justifyContent: 'flex-end',
    },
    gridButton: { margin: 4 },
    noSlotsText: {
      color: colors.notification,
      textAlign: 'center',
      marginBottom: 15,
      fontFamily: 'Rubik-Medium',
      paddingHorizontal: 10,
    },
    modalContent: {
      backgroundColor: colors.surface,
      padding: 25,
      margin: 20,
      borderRadius: 20,
    },
    modalTitle: {
      fontSize: 22,
      fontFamily: 'Rubik-Bold',
      color: colors.text,
      textAlign: 'center',
      marginBottom: 20,
    },
    modalText: {
      fontSize: 17,
      color: colors.text,
      textAlign: 'right',
      marginBottom: 8,
      fontFamily: 'Rubik-Regular',
      lineHeight: 24,
    },
    modalButtonContainer: {
      flexDirection: 'row-reverse',
      marginTop: 30,
      justifyContent: 'space-between',
    },
    modalButton: { flex: 1, marginHorizontal: 5 },
  });

export default BookingScreen;
