// client/pages/BookingScreen.js
import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  Pressable,
  ActivityIndicator,
  FlatList,
  Alert,
} from 'react-native';
import { Calendar } from 'react-native-calendars';
import { useAuth } from '../context/AuthContext';
import { serverBaseUrl } from '../config/api';

const BookingScreen = ({ route, navigation }) => {
  // State for the data flow
  const [barbers, setBarbers] = useState([]);
  const [selectedBarber, setSelectedBarber] = useState(null);
  const [selectedService, setSelectedService] = useState(null);
  const [selectedDate, setSelectedDate] = useState('');
  const [availableSlots, setAvailableSlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [monthlyAvailability, setMonthlyAvailability] = useState({});
  const [bookingAdvanceDays, setBookingAdvanceDays] = useState(14);

  //State for loading indicators
  const [isBarbersLoading, setIsBarbersLoading] = useState(true);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);

  const { token } = useAuth();

  // Effect to get selected service from navigation params
  useEffect(() => {
    if (route.params?.service) {
      setSelectedService(route.params.service);
    }
  }, [route.params?.service]);

  // Effect to fetch the list of barbers when the screen loads
  useEffect(() => {
    const fetchBarbers = async () => {
      try {
        const response = await fetch(`${serverBaseUrl}/api/barbers`);
        const data = await response.json();
        if (response.ok && data.success) {
          setBarbers(data.data);
        }
      } catch (e) {
        console.error('Error fetching barbers:', e);
      } finally {
        setIsBarbersLoading(false);
      }
    };
    fetchBarbers();
  }, []);

  // Data Fetching Functions
  const fetchMonthlyAvailability = async (date, serviceId, barberId) => {
    if (!date || !serviceId || !barberId) return;
    const year = date.getFullYear();
    const month = date.getMonth() + 1;

    try {
      const response = await fetch(
        `${serverBaseUrl}/api/availability/monthly?year=${year}&month=${month}&serviceId=${serviceId}&barberId=${barberId}`
      );
      const data = await response.json();
      if (response.ok && data.success) {
        setMonthlyAvailability(data.data.availability);
        setBookingAdvanceDays(data.data.bookingAdvanceDays);
      }
    } catch (e) {
      console.error('Error fetching monthly availability:', e);
    }
  };

  const fetchAvailability = async (date, serviceId, barberId) => {
    if (!date || !serviceId || !barberId) return;

    setSlotsLoading(true);
    setAvailableSlots([]);
    setSelectedSlot(null);

    try {
      const response = await fetch(
        `${serverBaseUrl}/api/availability?date=${date}&serviceId=${serviceId}&barberId=${barberId}`
      );
      const data = await response.json();
      if (response.ok && data.success) {
        setAvailableSlots(data.data);
      }
    } catch (e) {
      console.error('Network error fetching slots:', e);
    } finally {
      setSlotsLoading(false);
    }
  };

  // Event Handlers

  const handleBarberSelect = (barber) => {
    setSelectedBarber(barber);
    setSelectedDate('');
    setAvailableSlots([]);
    setSelectedSlot(null);
    fetchMonthlyAvailability(new Date(), selectedService._id, barber._id);
  };

  const onDayPress = (day) => {
    if (!selectedBarber) {
      Alert.alert('יש לבחור ספר קודם');
      return;
    }
    setSelectedDate(day.dateString);
    fetchAvailability(day.dateString, selectedService._id, selectedBarber._id);
  };

  const onMonthChange = (month) => {
    if (!selectedBarber) return;
    setSelectedDate('');
    setAvailableSlots([]);
    setSelectedSlot(null);

    fetchMonthlyAvailability(
      new Date(month.dateString),
      selectedService._id,
      selectedBarber._id
    );
  };

  const handleConfirmBooking = async () => {
    if (!selectedDate || !selectedSlot || isConfirming) return;

    setIsConfirming(true);

    try {
      const startTimeString = `${selectedDate}T${selectedSlot}:00`;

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
      if (response.status === 201 && data.success) {
        Alert.alert(
          'התור נקבע בהצלחה!',
          `נתראה בתאריך ${selectedDate} בשעה ${selectedSlot}.`,
          [{ text: 'מעולה!', onPress: () => navigation.navigate('Home') }]
        );
      } else {
        Alert.alert(
          'שגיאה בקביעת התור',
          data.message || 'אירעה שגיאה. נסה שוב.'
        );
      }
    } catch (error) {
      Alert.alert('אירעה שגיאה בתקשורת עם השרת', 'שגיאת רשת.');
    } finally {
      setIsConfirming(false);
    }
  };

  // Render Functions

  const renderSlotItem = ({ item: slot }) => (
    <Pressable
      style={[styles.slotButton, selectedSlot === slot && styles.selectedSlot]}
      onPress={() => setSelectedSlot(slot)}
    >
      <Text
        style={[
          styles.slotText,
          selectedSlot === slot && styles.selectedSlotText,
        ]}
      >
        {slot}
      </Text>
    </Pressable>
  );

  const maxDate = useMemo(() => {
    const today = new Date();
    today.setDate(today.getDate() + bookingAdvanceDays);
    return today.toISOString().split('T')[0];
  }, [bookingAdvanceDays]);

  const renderListHeader = () => (
    <>
      <Text style={styles.title}>קביעת תור עבור</Text>
      <Text style={styles.serviceName}>{selectedService?.name}</Text>

      <Text style={styles.sectionTitle}>בחר/י ספר</Text>
      {isBarbersLoading ? (
        <ActivityIndicator />
      ) : (
        <View style={styles.barberSelector}>
          {barbers.map((barber) => (
            <Pressable
              key={barber._id}
              style={[
                styles.barberButton,
                selectedBarber?._id === barber._id &&
                  styles.selectedBarberButton,
              ]}
              onPress={() => handleBarberSelect(barber)}
            >
              <Text
                style={[
                  styles.barberButtonText,
                  selectedBarber?._id === barber._id &&
                    styles.selectedBarberButtonText,
                ]}
              >
                {barber.name}
              </Text>
            </Pressable>
          ))}
        </View>
      )}

      {selectedBarber && (
        <>
          <Text style={styles.sectionTitle}>בחר/י תאריך</Text>
          <Calendar
            onDayPress={onDayPress}
            onMonthChange={onMonthChange}
            markedDates={Object.keys(monthlyAvailability).reduce(
              (acc, date) => {
                const { hasSlots } = monthlyAvailability[date];
                if (!hasSlots) {
                  acc[date] = {
                    disabled: true,
                    disableTouchEvent: true,
                    customStyles: {
                      container: { backgroundColor: '#ffe6e6' },
                      text: {
                        color: 'gray',
                        textDecorationLine: 'line-through',
                      },
                    },
                  };
                }
                return acc;
              },
              {
                [selectedDate]: {
                  selected: true,
                  selectedColor: '#007AFF',
                  disableTouchEvent: true,
                  customStyles: {
                    text: { color: 'white', fontWeight: 'bold' },
                  },
                },
              }
            )}
            minDate={new Date().toISOString().split('T')[0]}
            maxDate={maxDate}
            monthFormat={'MMMM yyyy'}
            hideExtraDays={true}
            firstDay={0}
          />
        </>
      )}

      {selectedDate && <Text style={styles.sectionTitle}>בחר/י שעה</Text>}
    </>
  );

  if (!selectedService) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={{ flex: 1 }}>
        <FlatList
          data={availableSlots}
          renderItem={renderSlotItem}
          keyExtractor={(item) => item}
          numColumns={3}
          columnWrapperStyle={styles.row}
          ListHeaderComponent={renderListHeader}
          ListFooterComponent={<View style={{ height: 120 }} />}
          ListEmptyComponent={
            slotsLoading ? (
              <ActivityIndicator
                size="large"
                color="#007AFF"
                style={{ marginTop: 20 }}
              />
            ) : (
              selectedDate &&
              !isBarbersLoading && (
                <Text style={styles.noSlotsText}>
                  אין תורים פנויים ליום זה.
                </Text>
              )
            )
          }
        />

        {selectedDate && selectedSlot && (
          <View style={styles.bottomButtonContainer}>
            <Pressable
              style={styles.confirmButton}
              onPress={handleConfirmBooking}
              disabled={isConfirming}
            >
              {isConfirming ? (
                <ActivityIndicator color="FFFFFF" />
              ) : (
                <Text style={styles.confirmButtonText}>
                  אשר/י תור ל {selectedDate} בשעה {selectedSlot}
                </Text>
              )}
            </Pressable>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F0F4F7',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  row: {
    justifyContent: 'center',
    marginBottom: 10,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 10,
  },
  serviceName: {
    fontSize: 20,
    textAlign: 'center',
    color: '#007AFF',
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 20,
    marginBottom: 10,
    textAlign: 'right',
  },
  barberSelector: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    marginBottom: 15,
  },
  barberButton: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    margin: 5,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#007AFF',
  },
  selectedBarberButton: {
    backgroundColor: '#007AFF',
  },
  barberButtonText: {
    color: '#007AFF',
    fontSize: 16,
  },
  selectedBarberButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  slotButton: {
    flex: 1,
    margin: 5,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#007AFF',
    borderRadius: 8,
    alignItems: 'center',
  },
  selectedSlot: {
    backgroundColor: '#007AFF',
  },
  slotText: {
    color: '#007AFF',
    fontSize: 16,
  },
  selectedSlotText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  noSlotsText: {
    fontSize: 16,
    color: 'gray',
    textAlign: 'center',
    padding: 20,
  },
  bottomButtonContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 20,
    backgroundColor: '#F0F4F7',
    borderTopWidth: 1,
    borderTopColor: '#DDD',
  },
  confirmButton: {
    backgroundColor: '#34C759',
    padding: 15,
    borderRadius: 30,
    alignItems: 'center',
  },
  confirmButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
});

export default BookingScreen;
