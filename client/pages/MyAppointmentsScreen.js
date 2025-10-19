// pages/MyAppointmentsScreen.js
import React, { useState, useCallback } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  SafeAreaView,
  Alert,
} from 'react-native';
import {
  Text,
  useTheme,
  SegmentedButtons,
  Card,
  Button,
  Paragraph,
  Title,
} from 'react-native-paper';
import { useAuth } from '../context/AuthContext';
import { useFocusEffect } from '@react-navigation/native';
import { format } from 'date-fns';
import { he } from 'date-fns/locale';
import Toast from 'react-native-toast-message';
import { serverBaseUrl } from '../config/api';

const MyAppointmentsScreen = () => {
  const { colors } = useTheme();
  const { token } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [view, setView] = useState('upcoming'); // 'upcoming' or 'past'

  useFocusEffect(
    useCallback(() => {
      const fetchAppointments = async () => {
        if (!token) {
          setIsLoading(false);
          return;
        }
        setIsLoading(true);

        const endpoint =
          view === 'upcoming'
            ? `${serverBaseUrl}/api/appointments/my-appointments`
            : `${serverBaseUrl}/api/appointments/my-appointments/past`;

        try {
          const response = await fetch(endpoint, {
            headers: { Authorization: `Bearer ${token}` },
          });
          const data = await response.json();
          if (response.ok && data.success) {
            setAppointments(data.data);
          } else {
            throw new Error(data.message || 'לא ניתן לטעון את רשימת התורים');
          }
        } catch (err) {
          Toast.show({ type: 'error', text1: 'שגיאה', text2: err.message });
        } finally {
          setIsLoading(false);
        }
      };

      // And call it immediately
      fetchAppointments();
    }, [token, view]) // The dependencies remain the same
  );

  const handleCancelAppointment = async (appointmentId) => {
    try {
      const response = await fetch(
        `${serverBaseUrl}/api/appointments/${appointmentId}/cancel`,
        {
          method: 'PUT',
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const data = await response.json();
      if (response.ok) {
        Toast.show({
          type: 'success',
          text1: 'הצלחה',
          text2: 'התור בוטל בהצלחה.',
        });
        setAppointments((prev) =>
          prev.filter((app) => app._id !== appointmentId)
        );
      } else {
        throw new Error(data.message);
      }
    } catch (err) {
      Toast.show({ type: 'error', text1: 'שגיאה', text2: err.message });
    }
  };

  const confirmCancellation = (appointmentId) => {
    Alert.alert('אישור ביטול תור', 'האם אתה בטוח שברצונך לבטל את התור?', [
      { text: 'השאר', style: 'cancel' },
      {
        text: 'כן, בטל',
        onPress: () => handleCancelAppointment(appointmentId),
        style: 'destructive',
      },
    ]);
  };

  const renderAppointmentItem = ({ item }) => (
    <Card style={styles.card}>
      <Card.Content>
        <Title style={styles.serviceName}>
          {item.service?.name || 'שירות לא זמין'}
        </Title>
        <Paragraph style={styles.detailText}>
          אצל: {item.barber?.name || 'ספר לא ידוע'}
        </Paragraph>
        <Paragraph style={styles.detailText}>
          בתאריך:{' '}
          {format(new Date(item.startTime), 'EEEE, dd/MM/yyyy', { locale: he })}
        </Paragraph>
        <Paragraph style={styles.detailText}>
          בשעה: {format(new Date(item.startTime), 'HH:mm')}
        </Paragraph>
      </Card.Content>
      {view === 'upcoming' && (
        <Card.Actions>
          <Button
            color={colors.notification}
            onPress={() => confirmCancellation(item._id)}
          >
            בטל תור
          </Button>
        </Card.Actions>
      )}
    </Card>
  );

  const styles = createStyles(colors);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <SegmentedButtons
          value={view}
          onValueChange={setView}
          buttons={[
            { value: 'upcoming', label: 'תורים עתידיים' },
            { value: 'past', label: 'היסטוריית תורים' },
          ]}
          style={styles.segmentedButtons}
        />
      </View>

      {isLoading ? (
        <ActivityIndicator
          style={styles.loader}
          size="large"
          color={colors.primary}
        />
      ) : (
        <FlatList
          data={appointments}
          renderItem={renderAppointmentItem}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.listContainer}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>
                {view === 'upcoming'
                  ? 'אין לך תורים עתידיים כרגע.'
                  : 'אין היסטוריית תורים בחודש האחרון.'}
              </Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
};

const createStyles = (colors) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: { padding: 16 },
    segmentedButtons: {
      // Style if needed
    },
    loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    listContainer: { paddingHorizontal: 16, paddingBottom: 16 },
    card: {
      marginBottom: 12,
      backgroundColor: colors.surface,
    },
    serviceName: {
      fontSize: 18,
      fontWeight: 'bold',
      textAlign: 'right',
      color: colors.text,
    },
    detailText: {
      fontSize: 16,
      color: colors.placeholder,
      marginTop: 5,
      textAlign: 'right',
    },
    emptyContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      marginTop: 50,
    },
    emptyText: {
      fontSize: 18,
      color: colors.placeholder,
    },
  });

export default MyAppointmentsScreen;
