import React, { useState, useCallback } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  ScrollView,
  SafeAreaView,
} from 'react-native';
import {
  List,
  Avatar,
  Button,
  Portal,
  Modal,
  Title,
  TextInput,
  Checkbox,
  Text,
  ActivityIndicator,
  Switch,
} from 'react-native-paper';
import { useFocusEffect } from '@react-navigation/native';
import Toast from 'react-native-toast-message';
import DatePicker from 'react-native-date-picker';
import { useAuth } from '../context/AuthContext';
import { serverBaseUrl } from '../config/api';

// --- Colors (Hardcoded for simplicity) ---
const colors = {
  primary: '#BB86FC',
  background: '#121212',
  surface: '#1E1E1E',
  text: '#FFFFFF',
  placeholder: 'rgba(255, 255, 255, 0.7)',
};

const ManageBarbersScreen = ({ navigation }) => {
  const { token } = useAuth();
  const [barbers, setBarbers] = useState([]);
  const [allServices, setAllServices] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // Modals visibility
  const [isEditModalVisible, setEditModalVisible] = useState(false);
  const [isHoursModalVisible, setHoursModalVisible] = useState(false);
  const [isSettingsModalVisible, setSettingsModalVisible] = useState(false);
  const [isAddModalVisible, setAddModalVisible] = useState(false);

  // Data for modals
  const [selectedBarber, setSelectedBarber] = useState(null);
  const [newBarberName, setNewBarberName] = useState('');
  const [editableDetails, setEditableDetails] = useState({
    name: '',
    profileImageUrl: '',
    services: [],
  });
  const [editableHours, setEditableHours] = useState([]);
  const [editableSettings, setEditableSettings] = useState({
    bookingAdvanceDays: '14',
    slotInterval: '15',
  });

  // Time Picker State
  const [isTimePickerVisible, setTimePickerVisible] = useState(false);
  const [currentTimeEditing, setCurrentTimeEditing] = useState({
    dayIndex: 0,
    type: 'startTime',
  });

  const weekDays = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [barbersRes, servicesRes] = await Promise.all([
        fetch(`${serverBaseUrl}/api/barbers`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${serverBaseUrl}/api/admin/services`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);
      const barbersData = await barbersRes.json();
      const servicesData = await servicesRes.json();
      if (barbersData.success) setBarbers(barbersData.data);
      if (servicesData.success) setAllServices(servicesData.data);
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'שגיאה',
        text2: 'לא ניתן לטעון נתונים',
      });
    } finally {
      setIsLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      if (token) fetchData();
    }, [token])
  );

  // --- Modal Opening Logic ---
  const openAddModal = () => {
    setNewBarberName('');
    setAddModalVisible(true);
  };

  const openEditModal = (barber) => {
    setSelectedBarber(barber);
    setEditableDetails({
      name: barber.name,
      profileImageUrl: barber.profileImageUrl || '',
      services: barber.services.map((s) => (typeof s === 'object' ? s._id : s)),
    });
    setEditModalVisible(true);
  };

  const openHoursModal = () => {
    setEditableHours(JSON.parse(JSON.stringify(selectedBarber.workingHours)));
    setEditModalVisible(false);
    setHoursModalVisible(true);
  };

  const openSettingsModal = () => {
    setEditableSettings({
      bookingAdvanceDays: selectedBarber.bookingAdvanceDays.toString(),
      slotInterval: selectedBarber.slotInterval.toString(),
    });
    setEditModalVisible(false);
    setSettingsModalVisible(true);
  };

  // --- API Handlers ---
  const handleAddBarber = async () => {
    if (!newBarberName.trim())
      return Toast.show({
        type: 'error',
        text1: 'שגיאה',
        text2: 'שם הספר הוא שדה חובה.',
      });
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
      if (!response.ok) throw new Error(data.message);
      Toast.show({
        type: 'success',
        text1: 'הצלחה',
        text2: 'הספר נוסף בהצלחה.',
      });
      setAddModalVisible(false);
      fetchData();
    } catch (error) {
      Toast.show({ type: 'error', text1: 'שגיאה', text2: error.message });
    }
  };

  const handleUpdateDetails = async () => {
    try {
      const response = await fetch(
        `${serverBaseUrl}/api/admin/barbers/${selectedBarber._id}/details`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(editableDetails),
        }
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data.message);
      Toast.show({
        type: 'success',
        text1: 'הצלחה',
        text2: 'פרטי הספר עודכנו.',
      });
      setEditModalVisible(false);
      fetchData();
    } catch (error) {
      Toast.show({ type: 'error', text1: 'שגיאה', text2: error.message });
    }
  };

  const handleUpdateHours = async () => {
    try {
      const response = await fetch(
        `${serverBaseUrl}/api/admin/barbers/${selectedBarber._id}/working-hours`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ workingHours: editableHours }),
        }
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data.message);
      Toast.show({
        type: 'success',
        text1: 'הצלחה',
        text2: 'שעות העבודה עודכנו.',
      });
      setHoursModalVisible(false);
      fetchData();
    } catch (error) {
      Toast.show({ type: 'error', text1: 'שגיאה', text2: error.message });
    }
  };

  const handleUpdateSettings = async () => {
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
            bookingAdvanceDays: parseInt(editableSettings.bookingAdvanceDays),
            slotInterval: parseInt(editableSettings.slotInterval),
          }),
        }
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data.message);
      Toast.show({ type: 'success', text1: 'הצלחה', text2: 'ההגדרות עודכנו.' });
      setSettingsModalVisible(false);
      fetchData();
    } catch (error) {
      Toast.show({ type: 'error', text1: 'שגיאה', text2: error.message });
    }
  };

  // --- UI Helpers ---
  const handleServiceSelection = (serviceId) => {
    const newServices = editableDetails.services.includes(serviceId)
      ? editableDetails.services.filter((id) => id !== serviceId)
      : [...editableDetails.services, serviceId];
    setEditableDetails((prev) => ({ ...prev, services: newServices }));
  };

  const openTimePicker = (dayIndex, type) => {
    setCurrentTimeEditing({ dayIndex, type });
    setTimePickerVisible(true);
  };

  const onTimeConfirm = (date) => {
    setTimePickerVisible(false);
    const timeString = `${date.getHours().toString().padStart(2, '0')}:${date
      .getMinutes()
      .toString()
      .padStart(2, '0')}`;
    const updatedHours = [...editableHours];
    updatedHours[currentTimeEditing.dayIndex][currentTimeEditing.type] =
      timeString;
    setEditableHours(updatedHours);
  };

  if (isLoading)
    return (
      <ActivityIndicator
        style={{ flex: 1, justifyContent: 'center' }}
        size="large"
      />
    );

  return (
    <SafeAreaView style={styles.container}>
      <Button
        icon="plus"
        mode="contained"
        style={styles.addButton}
        onPress={openAddModal}
      >
        הוסף ספר חדש
      </Button>
      <Button
        icon="briefcase-edit-outline"
        mode="outlined"
        style={styles.manageServicesButton}
        onPress={() => navigation.navigate('ManageServices')}
      >
        ניהול כללי של שירותים
      </Button>
      <FlatList
        data={barbers}
        keyExtractor={(item) => item._id}
        renderItem={({ item }) => (
          <List.Item
            title={item.name}
            left={(props) => (
              <Avatar.Image
                {...props}
                source={{
                  uri:
                    item.profileImageUrl || 'https://via.placeholder.com/100',
                }}
              />
            )}
            onPress={() => openEditModal(item)}
            right={(props) => <List.Icon {...props} icon="chevron-left" />}
            titleStyle={{ textAlign: 'right', color: colors.text }}
            descriptionStyle={{ textAlign: 'right', color: colors.placeholder }}
          />
        )}
      />

      {/* --- Modals --- */}
      {selectedBarber && (
        <Portal>
          {/* Edit Details & Services Modal */}
          <Modal
            visible={isEditModalVisible}
            onDismiss={() => setEditModalVisible(false)}
            contentContainerStyle={styles.modalContainer}
          >
            <ScrollView>
              <Title style={{ color: colors.text }}>
                עריכת פרופיל: {selectedBarber.name}
              </Title>
              <TextInput
                label="שם"
                value={editableDetails.name}
                onChangeText={(t) =>
                  setEditableDetails((p) => ({ ...p, name: t }))
                }
                style={styles.input}
              />
              <TextInput
                label="קישור לתמונה"
                value={editableDetails.profileImageUrl}
                onChangeText={(t) =>
                  setEditableDetails((p) => ({ ...p, profileImageUrl: t }))
                }
                style={styles.input}
              />
              <Text style={styles.subtitle}>שירותים משוייכים</Text>
              {allServices.map((s) => (
                <Checkbox.Item
                  key={s._id}
                  label={`${s.name} (${s.price}₪)`}
                  status={
                    editableDetails.services.includes(s._id)
                      ? 'checked'
                      : 'unchecked'
                  }
                  onPress={() => handleServiceSelection(s._id)}
                  position="leading"
                  labelStyle={{
                    textAlign: 'right',
                    width: '100%',
                    color: colors.text,
                  }}
                />
              ))}
              <Button
                style={styles.modalButton}
                icon="clock-edit-outline"
                mode="outlined"
                onPress={openHoursModal}
              >
                ניהול שעות עבודה
              </Button>
              <Button
                style={styles.modalButton}
                icon="cog"
                mode="outlined"
                onPress={openSettingsModal}
              >
                הגדרות נוספות
              </Button>
              <Button
                style={styles.modalButton}
                mode="contained"
                onPress={handleUpdateDetails}
              >
                שמור וסגור
              </Button>
            </ScrollView>
          </Modal>
          {/* Working Hours Modal */}
          <Modal
            visible={isHoursModalVisible}
            onDismiss={() => setHoursModalVisible(false)}
            contentContainerStyle={styles.modalContainer}
          >
            <Title style={{ color: colors.text }}>
              ניהול שעות: {selectedBarber.name}
            </Title>
            <FlatList
              data={editableHours}
              keyExtractor={(item) => item.dayOfWeek.toString()}
              renderItem={({ item, index }) => (
                <View style={styles.dayRow}>
                  <Switch
                    value={item.isWorking}
                    onValueChange={(v) =>
                      setEditableHours((p) =>
                        p.map((d, i) =>
                          i === index ? { ...d, isWorking: v } : d
                        )
                      )
                    }
                  />
                  <Text style={styles.dayName}>{weekDays[item.dayOfWeek]}</Text>
                  <Button
                    disabled={!item.isWorking}
                    onPress={() => openTimePicker(index, 'startTime')}
                  >
                    {item.startTime}
                  </Button>
                  <Text style={{ color: colors.text }}>-</Text>
                  <Button
                    disabled={!item.isWorking}
                    onPress={() => openTimePicker(index, 'endTime')}
                  >
                    {item.endTime}
                  </Button>
                </View>
              )}
            />
            <Button
              style={styles.modalButton}
              mode="contained"
              onPress={handleUpdateHours}
            >
              שמור וסגור
            </Button>
          </Modal>
          {/* Settings Modal */}
          <Modal
            visible={isSettingsModalVisible}
            onDismiss={() => setSettingsModalVisible(false)}
            contentContainerStyle={styles.modalContainer}
          >
            <Title style={{ color: colors.text }}>
              הגדרות: {selectedBarber.name}
            </Title>
            <TextInput
              label="ימים לקביעה קדימה"
              value={editableSettings.bookingAdvanceDays}
              keyboardType="numeric"
              onChangeText={(t) =>
                setEditableSettings((p) => ({ ...p, bookingAdvanceDays: t }))
              }
              style={styles.input}
            />
            <TextInput
              label="קפיצת זמן בין תורים (דקות)"
              value={editableSettings.slotInterval}
              keyboardType="numeric"
              onChangeText={(t) =>
                setEditableSettings((p) => ({ ...p, slotInterval: t }))
              }
              style={styles.input}
            />
            <Button
              style={styles.modalButton}
              mode="contained"
              onPress={handleUpdateSettings}
            >
              שמור וסגור
            </Button>
          </Modal>
        </Portal>
      )}

      {/* Add Barber Modal */}
      <Portal>
        <Modal
          visible={isAddModalVisible}
          onDismiss={() => setAddModalVisible(false)}
          contentContainerStyle={styles.modalContainer}
        >
          <Title style={{ color: colors.text }}>הוספת ספר חדש</Title>
          <TextInput
            label="שם הספר"
            value={newBarberName}
            onChangeText={setNewBarberName}
            style={styles.input}
          />
          <Button
            style={styles.modalButton}
            mode="contained"
            onPress={handleAddBarber}
          >
            שמור והוסף
          </Button>
        </Modal>
      </Portal>

      <DatePicker
        modal
        open={isTimePickerVisible}
        date={new Date()}
        mode="time"
        locale="he"
        title="בחר שעה"
        confirmText="אישור"
        cancelText="ביטול"
        onConfirm={onTimeConfirm}
        onCancel={() => setTimePickerVisible(false)}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  addButton: { marginHorizontal: 16, marginTop: 16 },
  manageServicesButton: { marginHorizontal: 16, marginTop: 8, marginBottom: 8 },
  modalContainer: {
    backgroundColor: colors.surface,
    padding: 20,
    margin: 20,
    borderRadius: 8,
    maxHeight: '85%',
  },
  input: {
    backgroundColor: colors.background,
    marginBottom: 10,
    textAlign: 'right',
  },
  subtitle: {
    fontSize: 16,
    marginTop: 15,
    marginBottom: 5,
    textAlign: 'right',
    color: colors.text,
  },
  modalButton: { marginTop: 15 },
  dayRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 5,
    borderBottomWidth: 1,
    borderBottomColor: '#444',
  },
  dayName: { flex: 1, textAlign: 'right', fontSize: 16, color: colors.text },
});

export default ManageBarbersScreen;
