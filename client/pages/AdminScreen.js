// client/pages/AdminScreen.js
import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  FlatList,
  ActivityIndicator,
  Pressable,
  Modal,
  Alert,
  Switch,
  TextInput,
  ScrollView,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { useFocusEffect } from '@react-navigation/native';
import { serverBaseUrl } from '../config/api';
import { Calendar } from 'react-native-calendars';

const Checkbox = ({ label, value, onValueChange }) => (
  <Pressable style={styles.checkboxBase} onPress={onValueChange}>
    {value && <View style={styles.checkboxChecked} />}
    <Text style={styles.checkboxLabel}>{label}</Text>
  </Pressable>
);

const AdminScreen = ({ navigation }) => {
  const { token, user } = useAuth();
  const [barbers, setBarbers] = useState([]);
  const [users, setUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  //state to mange modals
  const [isLinkUserModalVisible, setIsLinkUserModalVisible] = useState(false);
  const [isHoursModalVisible, setIsHoursModalVisible] = useState(false);
  const [isAddBarberModalVisible, setIsAddBarberModalVisible] = useState(false);
  const [isUserDetailsModalVisible, setIsUserDetailsModalVisible] =
    useState(false);
  const [isSettingsModalVisible, setIsSettingsModalVisible] = useState(false);
  const [isBlockTimeModalVisible, setIsBlockTimeModalVisible] = useState(false);
  const [isDailyViewModalVisible, setIsDailyViewModalVisible] = useState(false);

  // state for selected items and forms
  const [selectedBarber, setSelectedBarber] = useState(null);
  const [selectedUser, setSelectedUser] = useState(null);
  const [selectedDate, setSelectedDate] = useState(null);

  const [editableWorkingHours, setEditableWorkingHours] = useState([]);
  const [newBarberName, setNewBarberName] = useState('');
  const [editableSettings, setEditableSettings] = useState({
    bookingAdvanceDays: '14',
    slotInterval: '15',
  });
  const [allAppointments, setAllAppointments] = useState([]);
  const [dailyAppointments, setDailyAppointments] = useState([]);
  const [blockDetails, setBlockDetails] = useState({
    title: '',
    startTime: '12:00',
    endTime: '13:00',
  });

  const [isEditBarberModalVisible, setIsEditBarberModalVisible] =
    useState(false);
  const [allServices, setAllServices] = useState([]);
  const [editableBarberDetails, setEditableBarberDetails] = useState({
    name: '',
    profileImageUrl: '',
    services: [],
  });

  // const fetchData = async (date = new Date()) => {
  //   if (!token) return;
  //   setIsLoading(true);
  //   try {
  //     const headers = {
  //       'Content-Type': 'application/json',
  //       Authorization: `Bearer ${token}`,
  //     };

  //     console.log('--- מתחיל שליפת מידע לאדמין ---');

  //     // שלב 1: שליפת ספרים
  //     console.log('1. שולף ספרים...');
  //     const barbersRes = await fetch(`${serverBaseUrl}/api/barbers`, {
  //       headers,
  //     });
  //     if (!barbersRes.ok) {
  //       // אם יש שגיאה כאן, נדע מיד
  //       throw new Error(`שגיאה בשליפת ספרים. סטטוס: ${barbersRes.status}`);
  //     }
  //     const barbersData = await barbersRes.json();
  //     console.log('✓ ספרים נשלפו בהצלחה.');
  //     if (barbersData.success) setBarbers(barbersData.data);

  //     // שלב 2: שליפת משתמשים
  //     console.log('2. שולף משתמשים...');
  //     const usersRes = await fetch(`${serverBaseUrl}/api/admin/users`, {
  //       headers,
  //     });
  //     if (!usersRes.ok) {
  //       throw new Error(`שגיאה בשליפת משתמשים. סטטוס: ${usersRes.status}`);
  //     }
  //     const usersData = await usersRes.json();
  //     console.log('✓ משתמשים נשלפו בהצלחה.');
  //     if (usersData.success) setUsers(usersData.data);

  //     // שלב 3: שליפת תורים
  //     console.log('3. שולף תורים...');
  //     const year = date.getFullYear();
  //     const month = date.getMonth() + 1;
  //     const appointmentsRes = await fetch(
  //       `${serverBaseUrl}/api/admin/appointments?year=${year}&month=${month}`,
  //       { headers }
  //     );
  //     if (!appointmentsRes.ok) {
  //       throw new Error(`שגיאה בשליפת תורים. סטטוס: ${appointmentsRes.status}`);
  //     }
  //     const appointmentsData = await appointmentsRes.json();
  //     console.log('✓ תורים נשלפו בהצלחה.');
  //     if (appointmentsData.success) setAllAppointments(appointmentsData.data);

  //     console.log('--- שליפת מידע לאדמין הושלמה בהצלחה ---');
  //   } catch (error) {
  //     // שגיאת ה-JSON Parse תופיע כאן, אבל עכשיו נדע בדיוק מאיפה היא הגיעה
  //     console.error('Failed to fetch admin data:', error);
  //     Alert.alert('שגיאה', `נכשל בטעינת המידע: ${error.message}`);
  //   } finally {
  //     setIsLoading(false);
  //   }
  // };

  const fetchData = async (date = new Date()) => {
    if (!token) return;
    setIsLoading(true);
    try {
      const year = date.getFullYear();
      const month = date.getMonth() + 1;

      const [barberRes, usersRes, appointmentsRes, servicesRes] =
        await Promise.all([
          fetch(`${serverBaseUrl}/api/barbers`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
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
        ]);

      const barbersData = await barberRes.json();
      const usersData = await usersRes.json();
      const appointmentsData = await appointmentsRes.json();
      const servicesData = await servicesRes.json();

      if (barbersData.success) setBarbers(barbersData.data);
      if (usersData.success) setUsers(usersData.data);
      if (appointmentsData.success) setAllAppointments(appointmentsData.data);
      if (servicesData.success) setAllServices(servicesData.data);
    } catch (error) {
      console.error('Failed to fetch admin data:', error);
      Alert.alert('שגיאה.', 'נכשל בטעינת המידע');
    } finally {
      setIsLoading(false);
    }
  };

  useFocusEffect(
    React.useCallback(() => {
      fetchData();
    }, [token])
  );

  const markedDates = useMemo(() => {
    return allAppointments.reduce((acc, app) => {
      const dateString = new Date(app.startTime).toISOString().split('T')[0];
      const dot = {
        key: app._id,
        color: app.type === 'block' ? 'red' : 'blue',
      };
      if (acc[dateString]) {
        acc[dateString].dots.push(dot);
      } else {
        acc[dateString] = { dots: [dot], marked: true };
      }
      return acc;
    }, {});
  }, [allAppointments]);

  const confirmAdminCancellation = (appointmentId) => {
    Alert.alert('אישור ביטול', 'האם אתה בטוח שברצונך לבטל את התור של הלקוח ?', [
      { text: 'חזור', style: 'cancel' },
      {
        text: 'כן, בטל',
        onPress: () => handleAdminCancelAppointment(appointmentId),
        style: 'destructive',
      },
    ]);
  };

  // function to handle modal
  const handleLinkUser = async (userId) => {
    if (!selectedBarber) return;

    try {
      const response = await fetch(
        `${serverBaseUrl}/api/admin/barbers/${selectedBarber._id}/link-user`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ userId }),
        }
      );

      const data = await response.json();
      if (response.ok && data.success) {
        Alert.alert('המשתמש שויך לספר בהצלחה', 'הצלחה!');
        setIsLinkUserModalVisible(false);
        fetchData();
      } else {
        throw new Error(data.message || 'Failed to link user.');
      }
    } catch (error) {
      console.error('Error linking user:', error);
      Alert.alert('שגיאה', error.message);
    }
  };

  const handleSaveChanges = async () => {
    if (!selectedBarber) return;
    try {
      const response = await fetch(
        `${serverBaseUrl}/api/admin/barbers/${selectedBarber._id}/working-hours`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ workingHours: editableWorkingHours }),
        }
      );
      const data = await response.json();
      if (response.ok && data.success) {
        Alert.alert('שעות העבודה עודכנו בהצלחה', 'הצלחה!');
        setIsHoursModalVisible(false);
        fetchData();
      } else {
        throw new Error(data.message || 'Failed to update hours.');
      }
    } catch (error) {
      Alert.alert('שגיאה', error.message);
    }
  };

  const handleAddBarber = async () => {
    if (!newBarberName.trim()) {
      Alert.alert('יש להזין שם לספר', 'שגיאה.');
      return;
    }
    try {
      const response = await fetch(`${serverBaseUrl}/api/admin/barbers`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ name: newBarberName }),
      });
      const data = await response.json();
      if (response.status === 201 && data.success) {
        Alert.alert('הספר נוסף בהצלחה', 'הצלחה!');
        setIsAddBarberModalVisible(false);
        setNewBarberName('');
        fetchData();
      } else {
        throw new Error(data.message || 'Failed to add barber.');
      }
    } catch (error) {
      Alert.alert('שגיאה', error.message);
    }
  };

  const handleSaveSettings = async () => {
    if (!selectedBarber) {
      Alert.alert('לא נבחר ספר לעריכה', 'שגיאה.');
      return;
    }

    const advanceDays = parseInt(editableSettings.bookingAdvanceDays, 10);
    const interval = parseInt(editableSettings.slotInterval, 10);

    if (isNaN(advanceDays) || advanceDays <= 0) {
      Alert.alert(
        'מספר הימים לקביעה קדימה חייב להיות מספר גדול מאפס',
        'ערך לא חוקי.'
      );
      return;
    }

    if (isNaN(interval) || ![15, 30, 60].includes(interval)) {
      Alert.alert(
        'קפיצות הזמן חייבות להיות אחד מהערכים: 15, 30, או 60',
        'ערך לא חוקי.'
      );
      return;
    }

    try {
      const response = await fetch(
        `${serverBaseUrl}/api/admin/barbers/${selectedBarber._id}/settings`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            bookingAdvanceDays: advanceDays,
            slotInterval: interval,
          }),
        }
      );

      const data = await response.json();

      if (response.ok && data.success) {
        Alert.alert('הצלחה!', 'ההגדרות נשמרו בהצלחה.');
        setIsSettingsModalVisible(false);
        fetchData();
      } else {
        throw new Error(data.message || 'נכשל בעדכון ההגדרות.');
      }
    } catch (error) {
      console.error('Error saving barber settings:', error);
      Alert.alert('שגיאה', error.message);
    }
  };

  const handleHourChange = (dayIndex, field, value) => {
    const updatedHours = [...editableWorkingHours];
    updatedHours[dayIndex][field] = value;
    setEditableWorkingHours(updatedHours);
  };

  const handleBlockTime = async () => {
    if (
      !selectedBarber ||
      !selectedDate ||
      !blockDetails.startTime ||
      !blockDetails.endTime
    ) {
      Alert.alert('יש לבחור ספר ולמלא שעת התחלה וסיום', 'שגיאה.');
      return;
    }

    const fullStartTime = new Date(
      `${selectedDate}T${blockDetails.startTime}:00`
    );
    const fullEndTime = new Date(`${selectedDate}T${blockDetails.endTime}:00`);

    if (fullEndTime <= fullStartTime) {
      Alert.alert('שעת הסיום חייבת להיות אחרי שעת ההתחלה', 'שגיאה.');
      return;
    }

    try {
      const response = await fetch(`${serverBaseUrl}/api/admin/appointments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          barberId: selectedBarber._id,
          startTime: fullStartTime.toISOString(),
          endTime: fullEndTime.toISOString(),
          title: blockDetails.title,
        }),
      });

      const data = await response.json();
      if (response.status === 201) {
        Alert.alert('הזמן נחסם ביומן', '!הצלחה.');
        setIsBlockTimeModalVisible(false);
        setBlockDetails({ title: '', startTime: '12:00', endTime: '13:00' });
        fetchData();
      } else {
        throw new Error(data.message);
      }
    } catch (error) {
      Alert.alert('שגיאה בחסימת זמן', error.message);
    }
  };

  const handleAdminCancelAppointment = async (appointmentId) => {
    try {
      const response = await fetch(
        `${serverBaseUrl}/api/admin/appointments/${appointmentId}/cancel`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
        }
      );
      const data = await response.json();
      if (response.ok && data.success) {
        Alert.alert('התור בוטל', 'הצלחה.');

        setIsDailyViewModalVisible(false);
        fetchData();
      } else {
        throw new Error(data.message);
      }
    } catch (error) {
      Alert.alert('שגיאה בביטול התור.', error.message);
    }
  };

  const handleServiceSelection = (serviceId) => {
    const currentServices = editableBarberDetails.services;
    const isSelected = currentServices.includes(serviceId);
    let newServices;
    if (isSelected) {
      newServices = currentServices.filter((id) => id !== serviceId);
    } else {
      newServices = [...currentServices, serviceId];
    }
    setEditableBarberDetails((prev) => ({ ...prev, services: newServices }));
  };

  const handleUpdateBarberDetails = async () => {
    if (!selectedBarber) {
      return Alert.alert('שגיאה', 'לא נבחר ספר לעריכה');
    }
    try {
      const response = await fetch(
        `${serverBaseUrl}/api/admin/barbers/${selectedBarber._id}/details`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(editableBarberDetails),
        }
      );

      const data = await response.json();
      if (response.ok && data.success) {
        Alert.alert('הצלחה!', 'פרטי הספר עודכנו בהצלחה');
        setIsEditBarberModalVisible(false);
        fetchData();
      } else {
        throw new Error(data.message || 'Failed to update barber details.');
      }
    } catch (error) {
      Alert.alert('שגיאה', error.message);
    }
  };

  const handleChangeUserRole = async (userToUpdate, newRole) => {
    Alert.alert(
      'אישור שינוי תפקיד',
      `האם אתה בטוח שברצונך לשנות את התפקיד של ${
        userToUpdate.firstName || userToUpdate.phoneNumber
      } ל- '${newRole}'?`,
      [
        { text: 'בטל', style: 'cancel' },
        {
          text: 'אשר',
          onPress: async () => {
            try {
              const response = await fetch(
                `${serverBaseUrl}/api/admin/users/${userToUpdate._id}/role`,
                {
                  method: 'PUT',
                  headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                  },
                  body: JSON.stringify({ role: newRole }),
                }
              );
              const data = await response.json();
              if (response.ok && data.success) {
                Alert.alert('הצלחה', 'התפקיד עודכן בהצלחה');
                setIsUserDetailsModalVisible(false);
                fetchData();
              } else {
                throw new Error(data.message || 'Failed to update role.');
              }
            } catch (error) {
              Alert.alert('שגיאה', error.message);
            }
          },
        },
      ]
    );
  };

  // function to open modal
  const openLinkUserModal = (barber) => {
    setSelectedBarber(barber);
    setIsLinkUserModalVisible(true);
  };

  const openHoursModal = (barber) => {
    setSelectedBarber(barber);
    setEditableWorkingHours(JSON.parse(JSON.stringify(barber.workingHours)));
    setIsHoursModalVisible(true);
  };

  const openUserDetailsModal = (user) => {
    setSelectedUser(user);
    setIsUserDetailsModalVisible(true);
  };

  const openSettingsModal = (barber) => {
    setSelectedBarber(barber);
    setEditableSettings({
      bookingAdvanceDays: barber.bookingAdvanceDays.toString(),
      slotInterval: barber.slotInterval.toString(),
    });
    setIsSettingsModalVisible(true);
  };

  const openBlockTimeModal = (day) => {
    setSelectedDate(day.dateString);
    setIsBlockTimeModalVisible(true);
  };

  const openDailyViewModal = (day) => {
    const dayAppointments = allAppointments
      .filter(
        (app) =>
          new Date(app.startTime).toISOString().split('T')[0] === day.dateString
      )
      .sort((a, b) => new Date(a.startTime) - new Date(b.startTime));

    setDailyAppointments(dayAppointments);
    setSelectedDate(day.dateString);
    setIsDailyViewModalVisible(true);
  };

  const openEditBarberModal = (barber) => {
    setSelectedBarber(barber);
    setEditableBarberDetails({
      name: barber.name,
      profileImageUrl: barber.profileImageUrl || '',
      services: barber.services.map((s) => (typeof s === 'object' ? s._id : s)),
    });
    setIsEditBarberModalVisible(true);
  };

  // Renderers function
  const renderBarberItem = ({ item }) => (
    <View style={styles.itemContainer}>
      <Text style={styles.itemName}>{item.name}</Text>
      <Text style={styles.itemSubText}>
        משויך ל: {item.userAccount ? item.userAccount.phoneNumber : 'לא'}
      </Text>
      <Pressable
        style={styles.button}
        onPress={() => openEditBarberModal(item)}
      >
        <Text style={styles.buttonText}>ערוך פרופיל</Text>
      </Pressable>
      <Pressable style={styles.button} onPress={() => openLinkUserModal(item)}>
        <Text style={styles.buttonText}>שייך משתמש</Text>
      </Pressable>
      <Pressable
        style={[styles.button, { backgroundColor: '#34C759' }]}
        onPress={() => openHoursModal(item)}
      >
        <Text style={styles.buttonText}>נהל שעות</Text>
      </Pressable>
      <Pressable
        style={[styles.button, { backgroundColor: '#5E5CE6' }]}
        onPress={() => openSettingsModal(item)}
      >
        <Text style={styles.buttonText}>הגדרות</Text>
      </Pressable>
    </View>
  );

  const renderDailyAppointmentItem = ({ item }) => {
    const time = new Date(item.startTime).toLocaleTimeString('he-IL', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });

    const title =
      item.type === 'block'
        ? item.title || 'זמן חסום'
        : item.service?.name || 'שירות לא זמין';

    const subtext =
      item.type === 'block'
        ? `ספר: ${item.barber?.name}`
        : `לקוח: ${item.user?.firstName || item.user?.phoneNumber} | ספר: ${
            item.barber?.name
          }`;

    const itemStyle = item.type === 'block' ? styles.blockedTimeItem : {};
    const textStyle = item.type === 'block' ? styles.blockedTimeText : {};

    return (
      <View style={[styles.dailyAppointmentItem, itemStyle]}>
        <View style={{ flex: 1, alignItems: 'flex-end' }}>
          <Text style={[styles.dailyItemText, textStyle]}>
            <Text style={{ fontWeight: 'bold' }}>{time}</Text> - {title}
          </Text>
          <Text style={styles.dailyItemSubText}>{subtext}</Text>
        </View>

        {item.type === 'booking' && item.status === 'scheduled' && (
          <Pressable
            style={styles.dailyCancelButton}
            onPress={() => confirmAdminCancellation(item._id)}
          >
            <Text style={styles.cancelButtonText}>בטל</Text>
          </Pressable>
        )}
      </View>
    );
  };

  const renderAdminContent = () => (
    <>
      <Text style={styles.title}>פאנל ניהול</Text>

      <Pressable
        style={styles.mainAdminButton}
        onPress={() => navigation.navigate('ManageServices')}
      >
        <Text style={styles.buttonText}>ניהול שירותים</Text>
      </Pressable>

      <View style={styles.listSection}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>ספרים</Text>
          <Pressable
            style={styles.addButton}
            onPress={() => setIsAddBarberModalVisible(true)}
          >
            <Text style={styles.addButtonText}>+ הוסף ספר</Text>
          </Pressable>
        </View>
        <FlatList
          data={barbers}
          renderItem={renderBarberItem}
          keyExtractor={(item) => item._id}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingRight: 10 }}
        />
      </View>

      <View style={styles.listSection}>
        <Text style={styles.sectionTitle}>יומן תורים</Text>
        <Calendar
          markedDates={markedDates}
          markingType={'multi-dot'}
          onDayPress={openDailyViewModal}
          onMonthChange={(month) => fetchData(new Date(month.dateString))}
        />
      </View>

      <View style={styles.listSection}>
        <Text style={styles.sectionTitle}>משתמשים</Text>
        {users.map((item) => (
          <Pressable key={item._id} onPress={() => openUserDetailsModal(item)}>
            <View style={styles.itemContainer}>
              <Text style={styles.itemName}>
                {item.firstName || item.phoneNumber}
              </Text>
              <Text style={styles.itemSubText}>תפקיד: {item.role}</Text>
            </View>
          </Pressable>
        ))}
      </View>
    </>
  );

  if (isLoading) {
    return (
      <View style={styles.centerContent}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  const weekDays = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];

  return (
    <SafeAreaView style={styles.safeArea}>
      <FlatList
        ListHeaderComponent={renderAdminContent}
        data={[]}
        keyExtractor={(item, index) => index.toString()}
        renderItem={null}
        showsVerticalScrollIndicator={false}
      />
      <Modal
        animationType="slide"
        transparent={true}
        visible={isLinkUserModalVisible}
        onRequestClose={() => setIsLinkUserModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>
              שייך משתמש לספר: {selectedBarber?.name}
            </Text>
            <FlatList
              data={users}
              keyExtractor={(item) => item._id}
              renderItem={({ item }) => (
                <Pressable
                  style={styles.modalItem}
                  onPress={() => handleLinkUser(item._id)}
                >
                  <Text>
                    {item.firstName || item.phoneNumber}({item.role})
                  </Text>
                </Pressable>
              )}
            />
            <Pressable
              style={[styles.button, styles.closeButton]}
              onPress={() => setIsLinkUserModalVisible(false)}
            >
              <Text style={styles.buttonText}>סגור</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <Modal
        animationType="slide"
        transparent={true}
        visible={isHoursModalVisible}
        onRequestClose={() => setIsHoursModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>
              ניהול שעות עבור {selectedBarber?.name}
            </Text>
            <ScrollView>
              {editableWorkingHours.map((day, index) => (
                <View key={day.dayOfWeek} style={styles.dayRow}>
                  <Text style={styles.dayName}>{weekDays[day.dayOfWeek]}</Text>
                  <View style={styles.dayInputs}>
                    <Switch
                      value={day.isWorking}
                      onValueChange={(value) =>
                        handleHourChange(index, 'isWorking', value)
                      }
                    />
                    {day.isWorking && (
                      <>
                        <TextInput
                          style={styles.timeInput}
                          value={day.startTime}
                          onChangeText={(text) =>
                            handleHourChange(index, 'startTime', text)
                          }
                          placeholder="HH:MM"
                        />
                        <Text>-</Text>
                        <TextInput
                          style={styles.timeInput}
                          value={day.endTime}
                          onChangeText={(text) =>
                            handleHourChange(index, 'endTime', text)
                          }
                          placeholder="HH:MM"
                        />
                      </>
                    )}
                  </View>
                </View>
              ))}
            </ScrollView>
            <Pressable
              style={[styles.button, { backgroundColor: '#34C759' }]}
              onPress={handleSaveChanges}
            >
              <Text style={styles.buttonText}>שמור שינויים</Text>
            </Pressable>
            <Pressable
              style={[styles.button, styles.closeButton]}
              onPress={() => setIsHoursModalVisible(false)}
            >
              <Text style={styles.buttonText}>בטל</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <Modal
        animationType="slide"
        transparent={true}
        visible={isAddBarberModalVisible}
        onRequestClose={() => setIsAddBarberModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>הוספת ספר חדש</Text>
            <TextInput
              style={styles.input}
              placeholder="שם הספר"
              value={newBarberName}
              onChangeText={setNewBarberName}
            />
            <Pressable
              style={[styles.button, { backgroundColor: '#34C759' }]}
              onPress={handleAddBarber}
            >
              <Text style={styles.buttonText}>שמור</Text>
            </Pressable>
            <Pressable
              style={[styles.button, styles.closeButton]}
              onPress={() => setIsAddBarberModalVisible(false)}
            >
              <Text style={styles.buttonText}>בטל</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <Modal
        animationType="slide"
        transparent={true}
        visible={isSettingsModalVisible}
        onRequestClose={() => setIsSettingsModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>
              הגדרות עבור {selectedBarber?.name}
            </Text>

            <ScrollView>
              <Text style={styles.label}>כמה ימים קדימה ניתן לקבוע?</Text>
              <TextInput
                style={styles.input}
                keyboardType="numeric"
                value={editableSettings.bookingAdvanceDays}
                onChangeText={(text) =>
                  setEditableSettings((prev) => ({
                    ...prev,
                    bookingAdvanceDays: text.replace(/[^0-9]/g, ''),
                  }))
                }
              />

              <Text style={styles.label}>קפיצות זמן בין תורים (דקות)</Text>
              <View style={styles.pickerContainer}>
                {['15', '30', '60'].map((interval) => (
                  <Pressable
                    key={interval}
                    style={[
                      styles.pickerButton,
                      editableSettings.slotInterval === interval &&
                        styles.pickerButtonSelected,
                    ]}
                    onPress={() =>
                      setEditableSettings((prev) => ({
                        ...prev,
                        slotInterval: interval,
                      }))
                    }
                  >
                    <Text
                      style={[
                        styles.pickerButtonText,
                        editableSettings.slotInterval === interval &&
                          styles.pickerButtonTextSelected,
                      ]}
                    >
                      {interval}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </ScrollView>

            <Pressable
              style={[styles.button, { backgroundColor: '#34C759' }]}
              onPress={handleSaveSettings}
            >
              <Text style={styles.buttonText}>שמור שינויים</Text>
            </Pressable>
            <Pressable
              style={[styles.button, styles.closeButton]}
              onPress={() => setIsSettingsModalVisible(false)}
            >
              <Text style={styles.buttonText}>בטל</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <Modal visible={isBlockTimeModalVisible} transparent={true}>
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>
              חסימת זמן עבור {selectedBarber?.name}
            </Text>
            <Text>בתאריך: {selectedDate}</Text>

            <Text style={styles.label}>בחר ספר:</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {barbers.map((barber) => (
                <Pressable
                  key={barber._id}
                  style={[
                    styles.pickerButton,
                    selectedBarber?._id === barber._id &&
                      styles.pickerButtonSelected,
                  ]}
                  onPress={() => setSelectedBarber(barber)}
                >
                  <Text
                    style={[
                      styles.pickerButtonText,
                      selectedBarber?._id === barber._id &&
                        styles.pickerButtonTextSelected,
                    ]}
                  >
                    {barber.name}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

            <Text style={styles.label}>סיבה: (אופציונלי)</Text>
            <TextInput
              style={styles.input}
              value={blockDetails.title}
              onChangeText={(text) =>
                setBlockDetails((prev) => ({ ...prev, title: text }))
              }
            />

            <View style={styles.timeRow}>
              <TextInput
                style={styles.timeInput}
                value={blockDetails.startTime}
                onChangeText={(text) =>
                  setBlockDetails((prev) => ({ ...prev, startTime: text }))
                }
                placeholder="HH:MM"
              />
              <Text>עד</Text>
              <TextInput
                style={styles.timeInput}
                value={blockDetails.endTime}
                onChangeText={(text) =>
                  setBlockDetails((prev) => ({ ...prev, endTime: text }))
                }
                placeholder="HH:MM"
              />
            </View>

            <Pressable
              style={[styles.button, { backgroundColor: '#34C759' }]}
              onPress={handleBlockTime}
            >
              <Text style={styles.buttonText}>אישור וחסימה</Text>
            </Pressable>
            <Pressable
              style={[styles.button, styles.closeButton]}
              onPress={() => setIsBlockTimeModalVisible(false)}
            >
              <Text style={styles.buttonText}>ביטול</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <Modal visible={isDailyViewModalVisible} transparent={true}>
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>תורים ליום {selectedDate}</Text>
            <Pressable
              style={[
                styles.button,
                { marginBottom: 15, backgroundColor: '#FF9500' },
              ]}
              onPress={() => {
                setIsDailyViewModalVisible(false);
                setIsBlockTimeModalVisible(true);
              }}
            >
              <Text style={styles.buttonText}>+ קבע הפסקה / חסום זמן</Text>
            </Pressable>

            <FlatList
              data={dailyAppointments}
              renderItem={renderDailyAppointmentItem}
              keyExtractor={(item) => item._id}
              ListEmptyComponent={
                <Text style={{ textAlign: 'center' }}>
                  אין תורים מתוכננים ליום זה.
                </Text>
              }
            />

            <Pressable
              style={[styles.button, styles.closeButton]}
              onPress={() => setIsDailyViewModalVisible(false)}
            >
              <Text style={styles.buttonText}>סגור</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <Modal visible={isEditBarberModalVisible} transparent={true}>
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>עריכת פרופיל</Text>
            <ScrollView>
              <Text style={styles.label}>שם הספר</Text>
              <TextInput
                style={styles.input}
                value={editableBarberDetails.name}
                onChangeText={(text) =>
                  setEditableBarberDetails((p) => ({ ...p, name: text }))
                }
              />

              <Text style={styles.label}>קישור לתמונת פרופיל</Text>
              <TextInput
                style={styles.input}
                value={editableBarberDetails.profileImageUrl}
                onChangeText={(text) =>
                  setEditableBarberDetails((p) => ({
                    ...p,
                    profileImageUrl: text,
                  }))
                }
              />

              <Text style={styles.label}>שירותים שהספר מבצע</Text>
              {allServices.map((service) => (
                <Checkbox
                  key={service._id}
                  label={`${service.name} (${service.price}₪)`}
                  value={editableBarberDetails.services.includes(service._id)}
                  onValueChange={() => handleServiceSelection(service._id)}
                />
              ))}
            </ScrollView>
            <Pressable
              style={[styles.button, styles.saveButton]}
              onPress={handleUpdateBarberDetails}
            >
              <Text style={styles.buttonText}>שמור שינויים</Text>
            </Pressable>
            <Pressable
              style={[styles.button, styles.cancelButton]}
              onPress={() => setIsEditBarberModalVisible(false)}
            >
              <Text style={styles.buttonText}>בטל</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <Modal
        animationType="slide"
        transparent={true}
        visible={isUserDetailsModalVisible}
        onRequestClose={() => setIsUserDetailsModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>פרטי משתמש</Text>
            {selectedUser && (
              <>
                <Text style={styles.detailText}>
                  שם פרטי: {selectedUser.firstName}
                </Text>
                <Text style={styles.detailText}>
                  שם משפחה: {selectedUser.lastName}
                </Text>
                <Text style={styles.detailText}>
                  טלפון: {selectedUser.phoneNumber}
                </Text>
                <Text style={styles.detailText}>
                  תפקיד: {selectedUser.role}
                </Text>
                <Text style={styles.detailText}>
                  ביטולים: {selectedUser.cancellationCount}
                </Text>
                <Text style={styles.label}>שנה תפקיד</Text>
                <View style={styles.pickerContainer}>
                  {['client', 'barber', 'admin'].map((role) => (
                    <Pressable
                      key={role}
                      style={[
                        styles.pickerButton,
                        selectedUser.role === role &&
                          styles.pickerButtonSelected,
                      ]}
                      onPress={() => handleChangeUserRole(selectedUser, role)}
                    >
                      <Text
                        style={[
                          styles.pickerButtonText,
                          selectedUser.role === role &&
                            styles.pickerButtonTextSelected,
                        ]}
                      >
                        {role}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </>
            )}
            <Pressable
              style={[styles.button, styles.closeButton]}
              onPress={() => setIsUserDetailsModalVisible(false)}
            >
              <Text style={styles.buttonText}>סגור</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F0F4F7' },
  centerContent: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
    marginVertical: 20,
  },
  listSection: {
    marginBottom: 20,
    paddingHorizontal: 10,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: '600',
    marginBottom: 10,
    textAlign: 'right',
    paddingHorizontal: 10,
  },
  itemContainer: {
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 15,
    marginHorizontal: 5,
    marginBottom: 10,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 5,
    minWidth: 150,
  },
  itemName: {
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'right',
  },
  itemSubText: {
    fontSize: 14,
    color: 'gray',
    textAlign: 'right',
    marginTop: 4,
  },
  button: {
    backgroundColor: '#007AFF',
    borderRadius: 20,
    paddingVertical: 8,
    marginTop: 10,
  },
  buttonText: {
    color: 'white',
    textAlign: 'center',
    fontWeight: 'bold',
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 20,
    width: '90%',
    maxHeight: '80%',
    elevation: 5,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 15,
    textAlign: 'center',
  },
  modalItem: {
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  closeButton: {
    backgroundColor: '#CC3333',
    marginTop: 15,
  },
  dayRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  dayName: {
    fontSize: 16,
    fontWeight: '500',
  },
  dayInputs: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
  },
  timeInput: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 5,
    padding: 8,
    width: 70,
    textAlign: 'center',
    marginHorizontal: 5,
  },
  sectionHeader: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  addButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 15,
  },
  addButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: 'bold',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    padding: 12,
    width: '100%',
    marginTop: 10,
    marginBottom: 20,
    textAlign: 'right',
    fontSize: 16,
  },
  detailText: {
    fontSize: 18,
    textAlign: 'right',
    marginBottom: 10,
  },
  label: {
    fontSize: 16,
    fontWeight: '500',
    textAlign: 'right',
    marginTop: 15,
    marginBottom: 5,
  },
  pickerContainer: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-around',
    marginBottom: 20,
  },
  pickerButton: {
    flex: 1,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#007AFF',
    borderRadius: 8,
    alignItems: 'center',
    marginHorizontal: 5,
  },
  pickerButtonSelected: {
    backgroundColor: '#007AFF',
  },
  pickerButtonText: {
    color: '#007AFF',
    fontSize: 16,
  },
  pickerButtonTextSelected: {
    color: 'white',
    fontWeight: 'bold',
  },
  timeRow: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-around',
    alignItems: 'center',
    marginVertical: 10,
  },
  dailyAppointmentItem: {
    padding: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dailyItemText: { fontSize: 16, textAlign: 'right' },
  dailyItemSubText: { fontSize: 12, color: 'gray', textAlign: 'right' },
  dailyCancelButton: {
    backgroundColor: '#FF3B30',
    paddingVertical: 8,
    paddingHorizontal: 15,
    borderRadius: 20,
    marginLeft: 10,
  },
  cancelButtonText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  blockedTimeItem: {
    backgroundColor: '#f0f0f0',
  },
  blockedTimeText: {
    color: '#888',
    fontStyle: 'italic',
  },
  mainAdminButton: {
    backgroundColor: '#007AFF',
    padding: 15,
    borderRadius: 10,
    margin: 10,
    alignItems: 'center',
  },
  checkboxBase: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  checkboxLabel: { fontSize: 16, flex: 1, marginRight: 10 },
  checkboxChecked: {
    width: 24,
    height: 24,
    borderRadius: 4,
    backgroundColor: '#007AFF',
    borderWidth: 2,
    borderColor: 'white',
  },
});

export default AdminScreen;
