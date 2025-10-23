// pages/MyAppointmentsScreen.js
import React, { useState, useCallback } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  Alert,
  RefreshControl,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Text,
  useTheme,
  SegmentedButtons,
  Card,
  Button,
  List,
} from 'react-native-paper';
import { useAuth } from '../context/AuthContext';
import { useFocusEffect } from '@react-navigation/native';
import { format } from 'date-fns';
import { he } from 'date-fns/locale';
import Toast from 'react-native-toast-message';
import { serverBaseUrl } from '../config/api';

const translateStatus = (status) => {
  switch (status) {
    case 'scheduled':
      return 'מתוזמן';
    case 'completed':
      return 'הושלם';
    case 'cancelled_by_user':
      return 'בוטל על ידך';
    case 'cancelled_by_barber':
      return 'בוטל ע"י הספר';
    default:
      return 'לא ידוע';
  }
};

const AppointmentCard = React.memo(
  ({ item, view, colors, onCancel, onContact, isCancelling, styles }) => {
    const twoHoursInMillis = 2 * 60 * 60 * 1000;
    const startTime = new Date(item.startTime);
    const now = new Date();

    const isTooSoonToCancel = startTime - now < twoHoursInMillis;
    const canCancel = item.status === 'scheduled';
    return (
      <Card style={styles.card}>
        <Card.Title
          title={item.service?.name || 'שירות לא זמין'}
          subtitle={`אצל: ${item.barber?.name || 'ספר לא ידוע'}`}
          titleStyle={styles.serviceName}
          subtitleStyle={styles.detailTextSubtitle}
        />
        <Card.Content>
          <View style={styles.infoRow}>
            <List.Icon
              icon="calendar"
              color={colors.placeholder}
              style={styles.icon}
            />
            <Text style={styles.detailText}>
              {format(startTime, 'EEEE, dd/MM/yyyy', { locale: he })}
            </Text>
          </View>
          <View style={styles.infoRow}>
            <List.Icon
              icon="clock-outline"
              color={colors.placeholder}
              style={styles.icon}
            />
            <Text style={styles.detailText}>{format(startTime, 'HH:mm')}</Text>
          </View>

          {view === 'past' && (
            <View style={styles.infoRow}>
              <List.Icon
                icon="information-outline"
                color={colors.placeholder}
                style={styles.icon}
              />
              <Text style={styles.detailText}>
                סטטוס: {translateStatus(item.status)}
              </Text>
            </View>
          )}
        </Card.Content>

        {view === 'upcoming' && canCancel && (
          <Card.Actions style={styles.cardActions}>
            {isTooSoonToCancel ? (
              <Button
                icon="phone-forward"
                onPress={() => onContact(item.barber)}
                textColor={colors.primary}
              >
                צור קשר לביטול
              </Button>
            ) : (
              <Button
                textColor={colors.notification}
                onPress={() => onCancel(item._id)}
                disabled={isCancelling}
                loading={isCancelling}
              >
                בטל תור
              </Button>
            )}
          </Card.Actions>
        )}
      </Card>
    );
  }
);

const MyAppointmentsScreen = () => {
  const { colors } = useTheme();
  const { token } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [view, setView] = useState('upcoming');

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [cancellingId, setCancellingId] = useState(null);

  const fetchAppointments = useCallback(
    async (isPullToRefresh = false) => {
      if (!token) {
        setIsLoading(false);
        return;
      }

      if (isPullToRefresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }

      const endpoint =
        view === 'upcoming'
          ? `${serverBaseUrl}/api/appointments/my-appointments`
          : `${serverBaseUrl}/api/appointments/my-appointments/past`;

      try {
        const response = await fetch(endpoint, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (!response.ok) {
          const contentType = response.headers.get('content-type');
          if (contentType && contentType.indexOf('application/json') !== -1) {
            const errorData = await response.json();
            throw new Error(
              errorData.message || 'לא ניתן לטעון את רשימת התורים'
            );
          } else {
            console.error('Received non-JSON response from server');
            throw new Error(`שגיאת שרת: ${response.status}`);
          }
        }

        const data = await response.json();
        if (data.success) {
          setAppointments(data.data);
        } else {
          throw new Error(data.message || 'לא ניתן לטעון את רשימת התורים');
        }
      } catch (err) {
        Toast.show({ type: 'error', text1: 'שגיאה', text2: err.message });
        setAppointments([]);
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [token, view]
  );

  const onRefresh = useCallback(() => {
    fetchAppointments(true);
  }, [fetchAppointments]);

  useFocusEffect(
    useCallback(() => {
      fetchAppointments(false);
    }, [fetchAppointments])
  );

  const handleCancelAppointment = async (appointmentId) => {
    setCancellingId(appointmentId);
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
        fetchAppointments(false);
      } else {
        throw new Error(data.message || 'ביטול התור נכשל');
      }
    } catch (err) {
      Toast.show({ type: 'error', text1: 'שגיאה', text2: err.message });
    } finally {
      setCancellingId(null);
    }
  };

  const confirmCancellation = (appointmentId) => {
    if (cancellingId) return;

    Alert.alert('אישור ביטול תור', 'האם אתה בטוח שברצונך לבטל את התור?', [
      { text: 'השאר', style: 'cancel' },
      {
        text: 'כן, בטל',
        onPress: () => handleCancelAppointment(appointmentId),
        style: 'destructive',
      },
    ]);
  };

  const styles = createStyles(colors);

  const handleContactBarber = (barber) => {
    const phoneNumber = barber?.userAccount?.phoneNumber;
    if (phoneNumber) {
      Alert.alert(
        'לא ניתן לבטל באפליקציה',
        `נותרו פחות משעתיים לתור שלך.\nלצורך ביטול, אנא צור קשר ישירות עם ${barber.name}.`,
        [
          {
            text: `חייג אל ${barber.name}`,
            onPress: () => Linking.openURL(`tel:${phoneNumber}`),
            style: 'default',
          },
          {
            text: 'סגור',
            style: 'cancel',
          },
        ]
      );
    } else {
      Alert.alert(
        'לא ניתן לבטל באפליקציה',
        `נותרו פחות משעתיים לתור שלך.\nלצורך ביטול, אנא צור קשר ישירות עם המספרה.`
      );
    }
  };

  const renderAppointmentItem = ({ item }) => (
    <AppointmentCard
      item={item}
      view={view}
      colors={colors}
      onCancel={confirmCancellation}
      onContact={handleContactBarber}
      isCancelling={cancellingId === item._id}
      styles={styles}
    />
  );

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
          // 2. הוספת RefreshControl
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={onRefresh}
              colors={[colors.primary]}
              tintColor={colors.primary}
            />
          }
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
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    header: {
      padding: 16,
    },
    segmentedButtons: {},
    loader: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
    },
    listContainer: {
      paddingHorizontal: 16,
      paddingBottom: 16,
    },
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
    detailTextSubtitle: {
      fontSize: 16,
      color: colors.placeholder,
      textAlign: 'right',
    },
    detailText: {
      fontSize: 16,
      color: colors.placeholder,
      textAlign: 'right',
    },
    infoRow: {
      flexDirection: 'row-reverse',
      alignItems: 'center',
      marginTop: 5,
    },
    icon: {
      marginLeft: 0,
      marginRight: -8,
    },
    cardActions: {
      justifyContent: 'flex-start',
      paddingHorizontal: 16,
      paddingBottom: 8,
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
