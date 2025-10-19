import React, { useEffect, useState, useMemo } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  useTheme,
  Title,
  Text,
  TextInput,
  Button,
  Switch,
  List,
  Checkbox,
} from 'react-native-paper';
import { useRoute, useNavigation } from '@react-navigation/native';
import Toast from 'react-native-toast-message';
import { useAuth } from '../context/AuthContext';
import { serverBaseUrl } from '../config/api';

const dayNames = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];

const EditBarberScreen = () => {
  const { colors } = useTheme();
  const route = useRoute();
  const navigation = useNavigation();
  const { barber: initialBarber } = route.params;
  const { token } = useAuth();

  const [name, setName] = useState(initialBarber.name);
  const [workingHours, setWorkingHours] = useState(
    initialBarber.workingHours.sort((a, b) => a.dayOfWeek - b.dayOfWeek)
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [allServices, setAllServices] = useState([]);
  const [selectedServices, setSelectedServices] = useState(
    initialBarber.services || []
  );

  useEffect(() => {
    const fetchAllServices = async () => {
      try {
        const response = await fetch(`${serverBaseUrl}/api/admin/services`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await response.json();
        if (data.success) {
          setAllServices(data.data);
        }
      } catch (error) {
        Toast.show({
          type: 'error',
          text1: 'שגיאה',
          text2: 'טעינת רשימת השירותים נכשלה',
        });
      }
    };
    fetchAllServices();
  }, [token]);

  const styles = useMemo(() => createStyles(colors), [colors]);

  const handleWorkingHoursChange = (dayIndex, field, value) => {
    const updatedHours = [...workingHours];
    updatedHours[dayIndex][field] = value;
    setWorkingHours(updatedHours);
  };

  const handleServiceToggle = (serviceId) => {
    if (selectedServices.includes(serviceId)) {
      setSelectedServices((prev) => prev.filter((id) => id !== serviceId));
    } else {
      setSelectedServices((prev) => [...prev, serviceId]);
    }
  };

  const handleSaveChanges = async () => {
    setIsSubmitting(true);
    try {
      // API call to update general details (like name)
      const detailsPromise = fetch(
        `${serverBaseUrl}/api/admin/barbers/${initialBarber._id}/details`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ name, services: selectedServices }),
        }
      );

      // API call to update working hours
      const hoursPromise = fetch(
        `${serverBaseUrl}/api/admin/barbers/${initialBarber._id}/working-hours`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ workingHours }),
        }
      );

      const [detailsRes, hoursRes] = await Promise.all([
        detailsPromise,
        hoursPromise,
      ]);

      if (!detailsRes.ok || !hoursRes.ok) {
        throw new Error('אחד או יותר מהעדכונים נכשל.');
      }

      Toast.show({
        type: 'success',
        text1: 'הצלחה',
        text2: 'פרטי הספר עודכנו.',
      });
      navigation.goBack();
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'שגיאה בעדכון',
        text2: error.message,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['bottom', 'left', 'right']}>
      <ScrollView>
        <Title style={styles.title}>עריכת פרטי ספר</Title>

        <View style={styles.section}>
          <TextInput
            label="שם הספר"
            value={name}
            onChangeText={setName}
            mode="outlined"
            style={styles.input}
          />
        </View>

        <Title style={styles.sectionTitle}>עריכת שירותים</Title>
        <View style={styles.section}>
          {allServices.map((service) => (
            <List.Item
              key={service._id}
              title={service.name}
              style={styles.serviceItem}
              right={() => (
                <Checkbox.Android
                  status={
                    selectedServices.includes(service._id)
                      ? 'checked'
                      : 'unchecked'
                  }
                  onPress={() => handleServiceToggle(service._id)}
                />
              )}
            />
          ))}
        </View>

        <Title style={styles.sectionTitle}>שעות עבודה</Title>
        <View style={styles.section}>
          {workingHours.map((day, index) => (
            <List.Accordion
              key={day.dayOfWeek}
              title={`יום ${dayNames[day.dayOfWeek]}`}
              left={(props) => (
                <List.Icon
                  {...props}
                  icon={day.isWorking ? 'calendar-check' : 'calendar-blank'}
                />
              )}
              style={styles.accordion}
            >
              <View style={styles.dayEditor}>
                <View style={styles.switchContainer}>
                  <Text>עובד ביום זה?</Text>
                  <Switch
                    value={day.isWorking}
                    onValueChange={(val) =>
                      handleWorkingHoursChange(index, 'isWorking', val)
                    }
                  />
                </View>
                {day.isWorking && (
                  <View style={styles.timeContainer}>
                    <TextInput
                      label="שעת התחלה"
                      value={day.startTime}
                      onChangeText={(val) =>
                        handleWorkingHoursChange(index, 'startTime', val)
                      }
                      style={styles.timeInput}
                    />
                    <TextInput
                      label="שעת סיום"
                      value={day.endTime}
                      onChangeText={(val) =>
                        handleWorkingHoursChange(index, 'endTime', val)
                      }
                      style={styles.timeInput}
                    />
                  </View>
                )}
              </View>
            </List.Accordion>
          ))}
        </View>

        <Button
          mode="contained"
          onPress={handleSaveChanges}
          loading={isSubmitting}
          disabled={isSubmitting}
          style={styles.saveButton}
        >
          שמור שינויים
        </Button>
      </ScrollView>
    </SafeAreaView>
  );
};

const createStyles = (colors) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    title: {
      fontFamily: 'Rubik-Bold',
      fontSize: 24,
      textAlign: 'center',
      marginVertical: 20,
    },
    section: { marginHorizontal: 15, marginBottom: 20 },
    sectionTitle: {
      fontFamily: 'Rubik-Bold',
      fontSize: 20,
      textAlign: 'right',
      marginHorizontal: 15,
      marginBottom: 10,
    },
    input: {
      textAlign: 'right',
    },
    accordion: {
      backgroundColor: colors.surface,
      borderRadius: 8,
      marginBottom: 2,
    },
    dayEditor: {
      padding: 15,
      backgroundColor: '#2a2a2a',
    },
    switchContainer: {
      flexDirection: 'row-reverse',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    timeContainer: {
      flexDirection: 'row-reverse',
      justifyContent: 'space-around',
      marginTop: 15,
    },
    timeInput: {
      width: '48%',
      textAlign: 'center',
    },
    saveButton: {
      margin: 20,
      paddingVertical: 8,
    },
    serviceItem: {
      backgroundColor: colors.surface,
      borderRadius: 8,
      marginBottom: 5,
      paddingHorizontal: 10,
      textAlign: 'right',
    },
  });

export default EditBarberScreen;
