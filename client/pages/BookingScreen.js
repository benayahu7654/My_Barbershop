import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  Pressable,
  ActivityIndicator,
  Image,
  Modal,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { serverBaseUrl } from '../config/api';
import { format, addDays, getMonth, getYear } from 'date-fns';
import { he } from 'date-fns/locale';
import Toast from 'react-native-toast-message';
import { Button, Paragraph } from 'react-native-paper';

const StepHeader = ({ title }) => (
  <View style={styles.stepContainer}>
    <Text style={styles.stepTitle}>{title}</Text>
  </View>
);

const BookingScreen = ({ navigation }) => {
  const { token } = useAuth();

  const [step, setStep] = useState(1);
  const [barbers, setBarbers] = useState([]);
  const [barberServices, setBarberServices] = useState([]);
  const [monthlyAvailability, setMonthlyAvailability] = useState({});
  const [availableSlots, setAvailableSlots] = useState([]);

  const [selectedBarber, setSelectedBarber] = useState(null);
  const [selectedService, setSelectedService] = useState(null);
  const [selectedDate, setSelectedDate] = useState(null);

  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [isConfirmModalVisible, setIsConfirmModalVisible] = useState(false);
  const [tempSlot, setTempSlot] = useState(null);

  useEffect(() => {
    const fetchBarbers = async () => {
      try {
        const response = await fetch(`${serverBaseUrl}/api/barbers`);
        const data = await response.json();
        if (data.success) setBarbers(data.data);
        else throw new Error('לא ניתן היה לטעון את רשימת הספרים.');
      } catch (e) {
        Toast.show({ type: 'error', text1: 'שגיאת רשת', text2: e.message });
      } finally {
        setIsLoading(false);
      }
    };
    fetchBarbers();
  }, []);

  useEffect(() => {
    if (selectedBarber) {
      const fetchServicesForBarber = async () => {
        setIsLoading(true);
        setBarberServices([]);
        try {
          const response = await fetch(
            `${serverBaseUrl}/api/barbers/${selectedBarber._id}/services`
          );
          const data = await response.json();
          if (data.success) setBarberServices(data.data);
          else throw new Error('לא ניתן היה לטעון את שירותי הספר.');
        } catch (e) {
          Toast.show({ type: 'error', text1: 'שגיאת רשת', text2: e.message });
        } finally {
          setIsLoading(false);
        }
      };
      fetchServicesForBarber();
    }
  }, [selectedBarber]);

  useEffect(() => {
    if (selectedService && selectedBarber) {
      const fetchAvailabilityForDays = async () => {
        setIsLoading(true);
        const today = new Date();
        const year = getYear(today);
        const month = getMonth(today) + 1;
        try {
          const res = await fetch(
            `${serverBaseUrl}/api/availability/monthly?year=${year}&month=${month}&serviceId=${selectedService._id}&barberId=${selectedBarber._id}`
          );
          const data = await res.json();
          if (data.success) {
            setMonthlyAvailability(data.data.availability);
          } else {
            throw new Error('לא ניתן היה לטעון את זמינות הימים.');
          }
        } catch (e) {
          Toast.show({ type: 'error', text1: 'שגיאת רשת', text2: e.message });
        } finally {
          setIsLoading(false);
        }
      };
      fetchAvailabilityForDays();
    }
  }, [selectedService]);

  useEffect(() => {
    if (selectedDate) {
      const fetchSlots = async () => {
        setIsLoading(true);
        setAvailableSlots([]);
        try {
          const dateString = format(selectedDate, 'yyyy-MM-dd');
          const response = await fetch(
            `${serverBaseUrl}/api/availability?date=${dateString}&serviceId=${selectedService._id}&barberId=${selectedBarber._id}`
          );
          const data = await response.json();
          if (data.success) {
            setAvailableSlots(data.data);
          } else {
            throw new Error('לא ניתן היה לטעון את השעות הפנויות.');
          }
        } catch (e) {
          Toast.show({ type: 'error', text1: 'שגיאת רשת', text2: e.message });
        } finally {
          setIsLoading(false);
        }
      };
      fetchSlots();
    }
  }, [selectedDate]);

  const handleBarberSelect = (barber) => {
    setSelectedBarber(barber);
    setSelectedService(null);
    setSelectedDate(null);
    setStep(2);
  };

  const handleServiceSelect = (service) => {
    setSelectedService(service);
    setSelectedDate(null);
    setStep(3);
  };

  const handleDateSelect = (day) => {
    setSelectedDate(day.date);
    setStep(4);
  };

  const handleSlotSelect = (slot) => {
    setTempSlot(slot);
    setIsConfirmModalVisible(true);
  };

  const handleConfirmBooking = async () => {
    setIsConfirmModalVisible(false);
    setIsSubmitting(true);
    try {
      const startTimeString = `${format(
        selectedDate,
        'yyyy-MM-dd'
      )}T${tempSlot}:00`;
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
      if (response.status === 201) {
        Toast.show({ type: 'success', text1: 'התור נקבע בהצלחה!' });
        setTimeout(() => navigation.navigate('Home'), 2000);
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

      navigation.navigate('Home');
    } catch (e) {
      Toast.show({ type: 'error', text1: 'שגיאה', text2: e.message });
    } finally {
      setIsSubmitting(false);
    }
  };

  const upcomingDays = useMemo(() => {
    const today = new Date();
    return Array.from({ length: 14 }, (_, i) => addDays(today, i));
  }, []);

  if (isLoading && step === 1) {
    return (
      <View style={styles.centerContent}>
        <ActivityIndicator size="large" color="#FFA500" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView style={styles.container}>
        {/* שלב 1: בחירת ספר */}
        <StepHeader title="בחירת ספר" />
        <View style={styles.selectionContainer}>
          {(selectedBarber ? [selectedBarber] : barbers).map((barber) => (
            <Pressable
              key={barber._id}
              style={[
                styles.card,
                selectedBarber?._id === barber._id && styles.cardSelected,
              ]}
              onPress={() => {
                if (!selectedBarber) handleBarberSelect(barber);
              }}
            >
              <Image
                source={{
                  uri:
                    barber.profileImageUrl || 'https://via.placeholder.com/100',
                }}
                style={styles.profileImage}
              />
              <Text style={styles.cardTitle}>{barber.name}</Text>
              {selectedBarber && (
                <Pressable
                  onPress={() => {
                    setSelectedBarber(null);
                    setStep(1);
                  }}
                >
                  <Text style={styles.changeText}>שנה</Text>
                </Pressable>
              )}
            </Pressable>
          ))}
        </View>

        {/* שלב 2: בחירת שירות */}
        {step >= 2 && (
          <>
            <StepHeader title="בחירת שירות" />
            {isLoading ? (
              <ActivityIndicator
                color="#FFA500"
                style={{ marginVertical: 20 }}
              />
            ) : selectedService ? (
              <Pressable
                style={styles.card}
                onPress={() => {
                  setSelectedService(null);
                  setStep(2);
                }}
              >
                <Text style={styles.cardTitle}>{selectedService.name}</Text>
                <Text style={styles.cardSubText}>{selectedService.price}₪</Text>
                <Pressable
                  onPress={() => {
                    setSelectedService(null);
                    setStep(2);
                  }}
                >
                  <Text style={styles.changeText}>שנה</Text>
                </Pressable>
              </Pressable>
            ) : (
              barberServices.map((service) => (
                <Pressable
                  key={service._id}
                  style={[
                    styles.card,
                    selectedService?._id === service._id && styles.cardSelected,
                  ]}
                  onPress={() => handleServiceSelect(service)}
                >
                  <Text style={styles.cardTitle}>{service.name}</Text>
                  <Text style={styles.cardSubText}>{service.price}₪</Text>
                </Pressable>
              ))
            )}
          </>
        )}

        {/* שלב 3: בחירת יום */}
        {step >= 3 && (
          <>
            <StepHeader title="בחירת יום" />
            {isLoading ? (
              <ActivityIndicator
                color="#FFA500"
                style={{ marginVertical: 20 }}
              />
            ) : selectedDate ? (
              <Pressable
                style={styles.dayCard}
                onPress={() => {
                  setSelectedDate(null);
                  setStep(3);
                }}
              >
                <Text style={styles.dayText}>
                  {format(selectedDate, 'EEEE', { locale: he })}
                </Text>
                <Text style={styles.dateText}>
                  {format(selectedDate, 'dd/MM')}
                </Text>
                <Pressable
                  onPress={() => {
                    setSelectedDate(null);
                    setStep(3);
                  }}
                >
                  <Text style={styles.changeText}>שנה</Text>
                </Pressable>
              </Pressable>
            ) : (
              <View style={styles.daysVerticalContainer}>
                {upcomingDays.map((day) => {
                  const dateString = format(day, 'yyyy-MM-dd');
                  const isAvailable =
                    monthlyAvailability[dateString]?.hasSlots ?? false;
                  return (
                    <Pressable
                      key={dateString}
                      style={[
                        styles.dayCard,
                        !isAvailable && styles.dayCardDisabled,
                      ]}
                      onPress={() =>
                        isAvailable && handleDateSelect({ date: day })
                      }
                      disabled={!isAvailable}
                    >
                      <Text
                        style={[
                          styles.dayText,
                          !isAvailable && styles.dayTextDisabled,
                        ]}
                      >
                        {format(day, 'EEEE', { locale: he })}
                      </Text>
                      <Text
                        style={[
                          styles.dateText,
                          !isAvailable && styles.dayTextDisabled,
                        ]}
                      >
                        {format(day, 'dd/MM')}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            )}
          </>
        )}

        {/* שלב 4: בחירת שעה */}
        {step >= 4 && (
          <>
            <StepHeader title="בחירת שעה" />
            <View style={styles.slotsContainer}>
              {isLoading ? (
                <ActivityIndicator color="#FFA500" />
              ) : availableSlots.length > 0 ? (
                availableSlots.map((slot) => (
                  <Pressable
                    key={slot}
                    style={styles.slotButton}
                    onPress={() => handleSlotSelect(slot)}
                  >
                    <Text style={styles.slotText}>{slot}</Text>
                  </Pressable>
                ))
              ) : (
                <View style={styles.noSlotsContainer}>
                  <Text style={styles.noSlotsText}>
                    לא נותרו תורים פנויים ליום זה
                  </Text>
                  <Paragraph style={styles.waitlistInfo}>
                    באפשרותך להצטרף לרשימת המתנה ולקבל עדכון אם יתפנה תור.
                  </Paragraph>
                  <Button
                    mode="contained"
                    onPress={() => handleJoinWaitingList('day')}
                    style={styles.waitlistButton}
                    disabled={isSubmitting}
                    loading={isSubmitting}
                  >
                    הצטרף לרשימת המתנה ליום זה
                  </Button>
                  <Button
                    mode="outlined"
                    onPress={() => handleJoinWaitingList('service')}
                    style={styles.waitlistButton}
                    disabled={isSubmitting}
                  >
                    הצטרף לרשימת המתנה לשירות זה
                  </Button>
                </View>
              )}
            </View>
          </>
        )}
      </ScrollView>

      <Modal
        visible={isConfirmModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setIsConfirmModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>אישור והזמנת התור</Text>
            <Text style={styles.modalText}>שירות: {selectedService?.name}</Text>
            <Text style={styles.modalText}>אצל: {selectedBarber?.name}</Text>
            <Text style={styles.modalText}>
              בתאריך:{' '}
              {selectedDate &&
                format(selectedDate, 'EEEE, dd/MM/yyyy', { locale: he })}
            </Text>
            <Text style={styles.modalText}>בשעה: {tempSlot}</Text>
            <View style={styles.modalButtonContainer}>
              <Pressable
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setIsConfirmModalVisible(false)}
              >
                <Text style={styles.modalButtonText}>ביטול</Text>
              </Pressable>
              <Pressable
                style={[styles.modalButton, styles.confirmButton]}
                onPress={handleConfirmBooking}
                disabled={isSubmitting}
              >
                {isSubmitting && !isConfirmModalVisible ? ( // Logic might need adjustment depending on overall state management
                  <ActivityIndicator color="white" />
                ) : (
                  <Text style={styles.modalButtonText}>אשר וקבע תור</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#000000' },
  container: { flex: 1, paddingHorizontal: 15 },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000000',
  },
  stepContainer: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    marginVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
    paddingBottom: 10,
  },
  stepTitle: { fontSize: 22, fontWeight: '600', color: 'white' },
  selectionContainer: { paddingBottom: 20 },
  card: {
    backgroundColor: '#1C1C1E',
    borderRadius: 12,
    padding: 15,
    marginVertical: 8,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  cardSelected: { borderColor: '#FFA500' },
  profileImage: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginLeft: 15,
    backgroundColor: '#333',
  },
  cardTitle: {
    fontSize: 18,
    color: 'white',
    fontWeight: '500',
    flex: 1,
    textAlign: 'right',
  },
  cardSubText: { fontSize: 16, color: '#FFA500', fontWeight: 'bold' },
  changeText: {
    fontSize: 14,
    color: '#007AFF',
    fontWeight: '600',
    marginLeft: 10,
  },
  daysVerticalContainer: { paddingBottom: 20 },
  dayCard: {
    backgroundColor: '#1C1C1E',
    borderRadius: 12,
    padding: 15,
    marginVertical: 5,
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dayCardDisabled: { backgroundColor: '#1C1C1E', opacity: 0.4 },
  dayText: { color: 'white', fontSize: 16, fontWeight: '600' },
  dayTextDisabled: { color: '#888' },
  dateText: { color: '#aaa', fontSize: 16 },
  slotsContainer: { paddingVertical: 10 },
  slotButton: {
    backgroundColor: '#1C1C1E',
    borderRadius: 10,
    paddingVertical: 15,
    marginVertical: 5,
    alignItems: 'center',
  },
  slotText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
  noSlotsText: {
    color: '#FF453A',
    textAlign: 'center',
    fontSize: 18,
    fontWeight: 'bold',
  },
  noSlotsContainer: {
    alignItems: 'center',
    paddingVertical: 30,
    paddingHorizontal: 15,
    backgroundColor: '#1C1C1E',
    borderRadius: 12,
    marginVertical: 10,
  },
  waitlistInfo: {
    color: '#aaa',
    textAlign: 'center',
    fontSize: 15,
    marginTop: 10,
    marginBottom: 20,
    lineHeight: 22,
  },
  waitlistButton: {
    width: '100%',
    marginVertical: 8,
    paddingVertical: 5,
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.7)',
  },
  modalContent: {
    backgroundColor: '#1C1C1E',
    width: '100%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 25,
    paddingBottom: 40,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: 'white',
    textAlign: 'center',
    marginBottom: 20,
  },
  modalText: {
    fontSize: 18,
    color: '#ccc',
    textAlign: 'right',
    marginBottom: 8,
  },
  modalButtonContainer: {
    flexDirection: 'row-reverse',
    marginTop: 30,
    justifyContent: 'space-between',
  },
  modalButton: {
    flex: 1,
    padding: 15,
    borderRadius: 15,
    alignItems: 'center',
    marginHorizontal: 5,
  },
  cancelButton: { backgroundColor: '#555' },
  confirmButton: { backgroundColor: '#34C759' },
  modalButtonText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
});

export default BookingScreen;
