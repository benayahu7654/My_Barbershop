import React, { useState, useCallback, useMemo } from 'react';
import { View, StyleSheet, ScrollView, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Card,
  Title,
  Paragraph,
  Button,
  FAB,
  Portal,
  Modal,
  TextInput,
  ActivityIndicator,
  Text,
  useTheme,
} from 'react-native-paper';
import { Calendar } from 'react-native-calendars';
import { useFocusEffect } from '@react-navigation/native';
import {
  format,
  startOfWeek,
  endOfWeek,
  isWithinInterval,
  isSameDay,
  startOfMonth,
} from 'date-fns';
import DatePicker from 'react-native-date-picker';
import Toast from 'react-native-toast-message';
import { useAuth } from '../context/AuthContext';
import { serverBaseUrl } from '../config/api';

const AdminScreen = ({ navigation }) => {
  const { colors } = useTheme();
  const { token } = useAuth();
  const styles = useMemo(() => dynamicStyles(colors), [colors]);

  // --- State Management ---
  const [stats, setStats] = useState({
    today: 0,
    week: 0,
    income: '0',
    clients: 0,
  });
  const [appointments, setAppointments] = useState([]);
  const [barbers, setBarbers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // ניהול תאריכים
  const [currentMonth, setCurrentMonth] = useState(startOfMonth(new Date()));
  const [selectedDate, setSelectedDate] = useState(new Date());

  // *** שינוי 1: הוספת מפתח רענון ***
  const [refreshKey, setRefreshKey] = useState(0);

  // Block Time Modal State
  const [blockModalVisible, setBlockModalVisible] = useState(false);
  const [blockDate, setBlockDate] = useState(new Date());
  const [startTime, setStartTime] = useState(new Date());
  const [endTime, setEndTime] = useState(new Date());
  const [isStartTimePickerOpen, setStartTimePickerOpen] = useState(false);
  const [isEndTimePickerOpen, setEndTimePickerOpen] = useState(false);
  const [blockReason, setBlockReason] = useState('');
  const [selectedBarberForBlock, setSelectedBarberForBlock] = useState(null);

  // --- Data Fetching Logic ---
  useFocusEffect(
    useCallback(() => {
      const loadData = async () => {
        if (!token) return;
        setIsLoading(true);
        try {
          const year = currentMonth.getFullYear();
          const month = currentMonth.getMonth() + 1;

          const [usersRes, appointmentsRes, servicesRes, barbersRes] =
            await Promise.all([
              fetch(`${serverBaseUrl}/api/admin/users`, {
                headers: { Authorization: `Bearer ${token}` },
              }),
              fetch(
                `${serverBaseUrl}/api/admin/appointments?year=${year}&month=${month}`,
                { headers: { Authorization: `Bearer ${token}` } }
              ),
              fetch(`${serverBaseUrl}/api/admin/services`, {
                headers: { Authorization: `Bearer ${token}` },
              }),
              fetch(`${serverBaseUrl}/api/barbers`, {
                headers: { Authorization: `Bearer ${token}` },
              }),
            ]);

          if (
            !usersRes.ok ||
            !appointmentsRes.ok ||
            !servicesRes.ok ||
            !barbersRes.ok
          ) {
            throw new Error('Network response was not ok.');
          }

          const usersData = await usersRes.json();
          const appointmentsData = await appointmentsRes.json();
          const servicesData = await servicesRes.json();
          const barbersData = await barbersRes.json();

          if (barbersData.success) setBarbers(barbersData.data);

          if (
            usersData.success &&
            appointmentsData.success &&
            servicesData.success
          ) {
            const allAppointments = appointmentsData.data;
            setAppointments(allAppointments);

            // חישוב סטטיסטיקות
            const today = new Date();
            const startOfCurrentWeek = startOfWeek(today, { weekStartsOn: 0 });
            const endOfCurrentWeek = endOfWeek(today, { weekStartsOn: 0 });

            const todayAppointments = allAppointments.filter(
              (app) =>
                isSameDay(new Date(app.startTime), today) &&
                app.type === 'booking'
            ).length;

            const weekAppointments = allAppointments.filter(
              (app) =>
                isWithinInterval(new Date(app.startTime), {
                  start: startOfCurrentWeek,
                  end: endOfCurrentWeek,
                }) && app.type === 'booking'
            ).length;

            const monthlyIncome = allAppointments.reduce((sum, app) => {
              if (
                app.service &&
                app.status === 'scheduled' &&
                app.type === 'booking'
              ) {
                const serviceId = app.service._id || app.service;
                const serviceDetails = servicesData.data.find(
                  (s) => s._id === serviceId
                );
                return sum + (serviceDetails?.price || 0);
              }
              return sum;
            }, 0);

            setStats({
              today: todayAppointments,
              week: weekAppointments,
              income: monthlyIncome.toLocaleString('he-IL', {
                style: 'currency',
                currency: 'ILS',
              }),
              clients: usersData.count,
            });
          } else {
            throw new Error(
              'Failed to fetch all necessary data (API returned failure).'
            );
          }
        } catch (error) {
          console.error(error);
          Toast.show({
            type: 'error',
            text1: 'שגיאה',
            text2: 'לא ניתן היה לטעון את המידע.',
          });
        } finally {
          setIsLoading(false);
        }
      };

      loadData();
      // *** שינוי 2: הוספת מפתח הרענון לרשימת התלויות ***
    }, [token, currentMonth, refreshKey])
  );

  // --- Calendar & List Logic ---

  const appointmentsForSelectedDay = useMemo(() => {
    return appointments
      .filter((app) => isSameDay(new Date(app.startTime), selectedDate))
      .sort((a, b) => new Date(a.startTime) - new Date(b.startTime))
      .map((app) => ({
        id: app._id,
        name:
          app.type === 'block'
            ? app.title || 'זמן חסום'
            : `${app.service?.name || 'N/A'} - ${app.user?.firstName || ''} ${
                app.user?.lastName || ''
              }`,
        time: `${format(new Date(app.startTime), 'HH:mm')} - ${format(
          new Date(app.endTime),
          'HH:mm'
        )}`,
        barber: barbers.find((b) => b._id === app.barber)?.name || 'N/A',
        blocked: app.type === 'block',
      }));
  }, [appointments, selectedDate, barbers]);

  const markedDates = useMemo(() => {
    const marks = {};
    appointments.forEach((app) => {
      const dateString = format(new Date(app.startTime), 'yyyy-MM-dd');
      if (!marks[dateString]) {
        marks[dateString] = { marked: true, dotColor: colors.accent };
      }
    });

    const selectedDateString = format(selectedDate, 'yyyy-MM-dd');
    marks[selectedDateString] = {
      ...marks[selectedDateString],
      selected: true,
      selectedColor: colors.primary,
    };
    return marks;
  }, [appointments, selectedDate, colors]);

  const handleDayPress = useCallback((day) => {
    const newDate = new Date(day.timestamp);
    setSelectedDate(newDate);
    setBlockDate(newDate);
  }, []);

  const handleMonthChange = useCallback(
    (month) => {
      const newMonth = startOfMonth(new Date(month.timestamp));
      if (newMonth.getTime() !== currentMonth.getTime()) {
        setCurrentMonth(newMonth);
      }
    },
    [currentMonth]
  );

  // --- Block Time Logic ---
  const handleBlockTimeSubmit = async () => {
    if (!selectedBarberForBlock) {
      Toast.show({ type: 'error', text1: 'שגיאה', text2: 'יש לבחור ספר.' });
      return;
    }

    const fullStartTime = new Date(blockDate);
    fullStartTime.setHours(startTime.getHours(), startTime.getMinutes(), 0, 0);

    const fullEndTime = new Date(blockDate);
    fullEndTime.setHours(endTime.getHours(), endTime.getMinutes(), 0, 0);

    if (fullEndTime <= fullStartTime) {
      Toast.show({
        type: 'error',
        text1: 'שגיאה',
        text2: 'שעת הסיום חייבת להיות אחרי שעת ההתחלה.',
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch(`${serverBaseUrl}/api/admin/appointments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          barberId: selectedBarberForBlock._id,
          startTime: fullStartTime.toISOString(),
          endTime: fullEndTime.toISOString(),
          title: blockReason || 'זמן חסום',
          type: 'block',
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Error blocking time');

      Toast.show({
        type: 'success',
        text1: 'הצלחה',
        text2: 'הזמן נחסם ביומן.',
      });
      setBlockModalVisible(false);
      setBlockReason('');

      // *** שינוי 3: רענון הנתונים בדרך הנכונה ***
      setRefreshKey((prevKey) => prevKey + 1);
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'שגיאה בחסימת זמן',
        text2: error.message,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // --- Render Functions ---

  const renderAppointmentItem = useCallback(
    ({ item }) => (
      <View
        style={[
          styles.itemContainer,
          item.blocked && styles.itemContainerBlocked,
        ]}
      >
        <Text style={styles.itemText}>{item.name}</Text>
        <Text style={styles.itemSubText}>
          {item.time} | ספר: {item.barber}
        </Text>
      </View>
    ),
    [styles]
  );

  const ListHeaderComponent = useMemo(
    () => (
      <View>
        {/* --- סטטיסטיקות וכפתורים --- */}
        <View style={styles.statsRow}>
          <Card style={styles.statCard}>
            <Card.Content>
              <Title style={styles.statValue}>{stats.today}</Title>
              <Paragraph style={styles.statLabel}>תורים להיום</Paragraph>
            </Card.Content>
          </Card>
          <Card style={styles.statCard}>
            <Card.Content>
              <Title style={styles.statValue}>{stats.week}</Title>
              <Paragraph style={styles.statLabel}>תורים לשבוע</Paragraph>
            </Card.Content>
          </Card>
        </View>
        <View style={styles.statsRow}>
          <Card style={styles.statCard}>
            <Card.Content>
              <Title style={styles.statValue}>{stats.income}</Title>
              <Paragraph style={styles.statLabel}>הכנסה (חודש)</Paragraph>
            </Card.Content>
          </Card>
          <Card style={styles.statCard}>
            <Card.Content>
              <Title style={styles.statValue}>{stats.clients}</Title>
              <Paragraph style={styles.statLabel}>סך הלקוחות</Paragraph>
            </Card.Content>
          </Card>
        </View>

        <View style={styles.navButtonContainer}>
          <Button
            icon="account-group"
            mode="contained"
            onPress={() => navigation.navigate('ManageUsers')}
            style={styles.navButton}
          >
            לקוחות
          </Button>
          <Button
            icon="content-cut"
            mode="contained"
            onPress={() => navigation.navigate('ManageBarbers')}
            style={styles.navButton}
          >
            ספרים
          </Button>
          <Button
            icon="toolbox"
            mode="contained"
            onPress={() => navigation.navigate('ManageServices')}
            style={styles.navButton}
          >
            שירותים
          </Button>
        </View>
        <Button
          icon="plus-circle"
          mode="outlined"
          onPress={() => navigation.navigate('AdminBooking')}
          style={styles.bookButton}
        >
          קבע תור חדש ללקוח
        </Button>
        <Button
          icon="calendar-remove"
          mode="contained"
          onPress={() => navigation.navigate('ManageClosures')}
          style={styles.navButton}
        >
          ימי חופשה
        </Button>
        <Button
          icon="email-multiple"
          mode="contained"
          onPress={() => navigation.navigate('AdminMessages')}
          style={styles.navButton}
        >
          הודעות
        </Button>
        <Button
          icon="clipboard-list-outline"
          mode="contained"
          onPress={() => navigation.navigate('AdminWaitingList')}
          style={styles.navButton}
        >
          רשימות המתנה
        </Button>
        <Button
          icon="cog"
          mode="contained"
          onPress={() => navigation.navigate('AdminSettings')}
          style={styles.navButton}
        >
          הגדרות
        </Button>

        {/* --- יומן --- */}
        <Calendar
          current={format(currentMonth, 'yyyy-MM-dd')}
          onDayPress={handleDayPress}
          onMonthChange={handleMonthChange}
          markedDates={markedDates}
          theme={{
            backgroundColor: colors.background,
            calendarBackground: colors.surface,
            textSectionTitleColor: '#b6c1cd',
            todayTextColor: colors.accent,
            dayTextColor: colors.text,
            textDisabledColor: '#555',
            arrowColor: colors.primary,
            monthTextColor: colors.text,
          }}
          style={styles.calendarStyle}
        />

        {/* --- כותרת לרשימת התורים --- */}
        <Text style={styles.listTitle}>
          תורים ליום {format(selectedDate, 'dd/MM/yyyy')}:
        </Text>
      </View>
    ),
    [
      styles,
      stats,
      markedDates,
      currentMonth,
      selectedDate,
      colors,
      handleDayPress,
      handleMonthChange,
      navigation,
    ]
  );

  if (isLoading && appointments.length === 0) {
    return (
      <SafeAreaView style={styles.container}>
        <ActivityIndicator
          size="large"
          color={colors.primary}
          style={{ marginTop: 50 }}
        />
      </SafeAreaView>
    );
  }

  // --- Main JSX ---
  return (
    <SafeAreaView style={styles.container}>
      <FlatList
        data={appointmentsForSelectedDay}
        renderItem={renderAppointmentItem}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={ListHeaderComponent}
        ListEmptyComponent={() => (
          <View style={styles.emptyDateContainer}>
            <Text style={styles.emptyDateText}>אין תורים ביום זה</Text>
          </View>
        )}
        // *** שינוי 4: שימוש במפתח הרענון ושיפור הריווח ***
        onRefresh={() => setRefreshKey((prevKey) => prevKey + 1)}
        refreshing={isLoading}
        contentContainerStyle={{ paddingBottom: 100 }} // ריווח משופר בתחתית
      />

      <FAB
        style={styles.fab}
        icon="clock-alert-outline"
        label="חסימת זמן"
        onPress={() => {
          setBlockDate(selectedDate);
          setBlockModalVisible(true);
        }}
      />

      {/* --- Modal and DatePickers --- */}
      <Portal>
        <Modal
          visible={blockModalVisible}
          onDismiss={() => setBlockModalVisible(false)}
          contentContainerStyle={styles.modalContainer}
        >
          <Title style={styles.modalTitle}>חסימת זמן ביומן</Title>
          <ScrollView>
            <TextInput
              label="תאריך"
              value={format(blockDate, 'dd/MM/yyyy')}
              editable={false}
              style={styles.modalInput}
            />
            <Button
              onPress={() => setStartTimePickerOpen(true)}
              style={styles.timeButton}
            >
              שעת התחלה: {format(startTime, 'HH:mm')}
            </Button>
            <Button
              onPress={() => setEndTimePickerOpen(true)}
              style={styles.timeButton}
            >
              שעת סיום: {format(endTime, 'HH:mm')}
            </Button>
            <TextInput
              label="סיבה (אופציונלי)"
              value={blockReason}
              onChangeText={setBlockReason}
              style={styles.modalInput}
            />
            <Paragraph style={styles.pickerLabel}>בחר ספר לחסימה:</Paragraph>
            <View style={styles.barberPicker}>
              {barbers.map((barber) => (
                <Button
                  key={barber._id}
                  mode={
                    selectedBarberForBlock?._id === barber._id
                      ? 'contained'
                      : 'outlined'
                  }
                  onPress={() => setSelectedBarberForBlock(barber)}
                  style={styles.barberChip}
                >
                  {barber.name}
                </Button>
              ))}
            </View>
          </ScrollView>
          <Button
            mode="contained"
            onPress={handleBlockTimeSubmit}
            style={{ marginTop: 20 }}
            loading={isSubmitting}
            disabled={isSubmitting}
          >
            חסום זמן
          </Button>
        </Modal>
      </Portal>

      <DatePicker
        modal
        open={isStartTimePickerOpen}
        date={startTime}
        mode="time"
        locale="he"
        title="בחר שעת התחלה"
        confirmText="אישור"
        cancelText="ביטול"
        onConfirm={(date) => {
          setStartTimePickerOpen(false);
          setStartTime(date);
        }}
        onCancel={() => setStartTimePickerOpen(false)}
      />
      <DatePicker
        modal
        open={isEndTimePickerOpen}
        date={endTime}
        mode="time"
        locale="he"
        title="בחר שעת סיום"
        confirmText="אישור"
        cancelText="ביטול"
        onConfirm={(date) => {
          setEndTimePickerOpen(false);
          setEndTime(date);
        }}
        onCancel={() => setEndTimePickerOpen(false)}
      />
    </SafeAreaView>
  );
};

// --- StyleSheet ---
const dynamicStyles = (colors) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    statsRow: {
      flexDirection: 'row',
      justifyContent: 'space-around',
      paddingHorizontal: 8,
      marginTop: 16,
    },
    statCard: {
      flex: 1,
      marginHorizontal: 8,
      backgroundColor: colors.surface,
      alignItems: 'center',
    },
    statValue: { color: colors.primary, fontSize: 20, textAlign: 'center' },
    statLabel: {
      color: colors.placeholder || 'rgba(255, 255, 255, 0.7)',
      textAlign: 'center',
      marginTop: -5,
      fontSize: 12,
    },
    navButtonContainer: {
      flexDirection: 'row',
      justifyContent: 'space-around',
      padding: 16,
    },
    navButton: { flex: 1, marginHorizontal: 8 },
    bookButton: {
      marginHorizontal: 24,
      marginBottom: 16,
      borderColor: colors.primary,
    },
    calendarStyle: {
      borderBottomWidth: 1,
      borderBottomColor: colors.background,
      marginBottom: 0,
    },
    listTitle: {
      fontSize: 18,
      fontWeight: 'bold',
      color: colors.text,
      paddingVertical: 12,
      textAlign: 'center',
      backgroundColor: colors.surface,
      borderTopWidth: 1,
      borderColor: colors.background,
    },
    itemContainer: {
      backgroundColor: colors.surface,
      borderRadius: 5,
      padding: 15,
      marginHorizontal: 10,
      marginTop: 10,
      elevation: 3,
    },
    itemContainerBlocked: {
      backgroundColor: '#4a2a2a',
    },
    itemText: {
      color: colors.text,
      fontWeight: 'bold',
      fontSize: 16,
      textAlign: 'right',
    },
    itemSubText: {
      color: colors.placeholder || 'rgba(255, 255, 255, 0.7)',
      fontSize: 14,
      marginTop: 4,
      textAlign: 'right',
    },
    emptyDateContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      paddingTop: 40,
    },
    emptyDateText: {
      color: colors.placeholder || 'rgba(255, 255, 255, 0.7)',
      fontSize: 16,
    },
    fab: {
      position: 'absolute',
      margin: 16,
      right: 0,
      bottom: 0,
      backgroundColor: colors.accent,
    },
    modalContainer: {
      backgroundColor: colors.surface,
      padding: 20,
      margin: 20,
      borderRadius: 8,
      maxHeight: '80%',
    },
    modalTitle: { marginBottom: 15, textAlign: 'center', color: colors.text },
    modalInput: {
      backgroundColor: colors.background,
      marginBottom: 10,
      textAlign: 'right',
    },
    timeButton: {
      marginVertical: 5,
    },
    pickerLabel: {
      textAlign: 'center',
      marginTop: 10,
      marginBottom: 5,
      color: colors.text,
    },
    barberPicker: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'center',
    },
    barberChip: { margin: 4 },
  });

export default AdminScreen;
