// pages/UserDetailsScreen.js

import React, { useState, useCallback, useMemo } from 'react';
import { View, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Text,
  useTheme,
  Card,
  Title,
  Button,
  List,
  Modal,
  Portal,
} from 'react-native-paper';
import { useFocusEffect, useRoute } from '@react-navigation/native';
import { format, addDays } from 'date-fns';
import { he } from 'date-fns/locale';
import Toast from 'react-native-toast-message';
import ScrollPicker from 'react-native-wheel-scrollview-picker';
import { useAuth } from '../context/AuthContext';
import { serverBaseUrl } from '../config/api';

const UserDetailsScreen = ({ navigation }) => {
  const { colors } = useTheme();
  const route = useRoute();
  const { userId } = route.params;
  const { token } = useAuth();

  const [userData, setUserData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isBlockModalVisible, setBlockModalVisible] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(6);
  const blockDaysOptions = useMemo(
    () => Array.from({ length: 90 }, (_, i) => i + 1),
    []
  );
  const pickerDataSource = useMemo(
    () => [...blockDaysOptions, null],
    [blockDaysOptions]
  );

  const fetchUserDetails = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await fetch(
        `${serverBaseUrl}/api/admin/users/${userId}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Failed to fetch user details');
      }
      setUserData(data.data);
    } catch (error) {
      Toast.show({ type: 'error', text1: 'שגיאה', text2: error.message });
    } finally {
      setIsLoading(false);
    }
  }, [userId, token]);

  useFocusEffect(
    useCallback(() => {
      if (userId && token) {
        fetchUserDetails();
      }
    }, [fetchUserDetails, userId, token])
  );

  const updateUserBlockStatus = async (block, untilDate) => {
    setBlockModalVisible(false);
    try {
      const response = await fetch(
        `${serverBaseUrl}/api/admin/users/${userId}/block`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ block, untilDate }),
        }
      );
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.message || 'Failed to update block status');

      Toast.show({ type: 'success', text1: 'הצלחה', text2: data.message });
      fetchUserDetails();
    } catch (error) {
      Toast.show({ type: 'error', text1: 'שגיאה', text2: error.message });
    }
  };

  const handleBlockUser = async () => {
    const selectedDayValue = blockDaysOptions[selectedIndex];
    const untilDate = addDays(new Date(), selectedDayValue);
    await updateUserBlockStatus(true, untilDate);
  };

  const handleUnblockUser = async () => {
    await updateUserBlockStatus(false, null);
  };

  const styles = createStyles(colors);

  if (isLoading) {
    return (
      <ActivityIndicator
        style={styles.loader}
        size="large"
        color={colors.primary}
      />
    );
  }

  if (!userData) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>לא נמצאו נתוני משתמש.</Text>
      </View>
    );
  }

  const { user, appointments } = userData;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView>
        <Card style={styles.card}>
          <Card.Content>
            <Title
              style={styles.userName}
            >{`${user.firstName} ${user.lastName}`}</Title>
            <Text variant="bodyMedium" style={styles.userInfo}>
              {user.phoneNumber}
            </Text>
            <Text variant="bodyMedium" style={styles.userInfo}>
              תפקיד: {user.role}
            </Text>
            {user.isBlocked && (
              <Text variant="bodyMedium" style={styles.blockedText}>
                חסום עד: {format(new Date(user.blockedUntil), 'dd/MM/yyyy')}
              </Text>
            )}
          </Card.Content>
        </Card>

        <Card style={styles.card}>
          <Card.Content style={styles.statsContainer}>
            <View style={styles.statBox}>
              <Title style={{ color: colors.text }}>
                {appointments.length}
              </Title>
              <Text variant="bodyMedium" style={{ color: colors.placeholder }}>
                תורים סה"כ
              </Text>
            </View>
            <View style={styles.statBox}>
              <Title style={{ color: colors.text }}>
                {user.cancellationCount || 0}
              </Title>
              <Text variant="bodyMedium" style={{ color: colors.placeholder }}>
                ביטולים
              </Text>
            </View>
          </Card.Content>
        </Card>

        <View style={styles.actionsContainer}>
          <Button
            mode="contained"
            icon="pencil"
            style={styles.actionButton}
            onPress={() => navigation.navigate('EditUser', { user: user })}
          >
            ערוך פרטים
          </Button>
          {user.isBlocked ? (
            <Button
              mode="contained"
              icon="lock-open"
              style={[styles.actionButton, { backgroundColor: colors.accent }]}
              onPress={handleUnblockUser}
            >
              שחרר חסימה
            </Button>
          ) : (
            <Button
              mode="contained"
              icon="lock"
              style={[
                styles.actionButton,
                { backgroundColor: colors.notification },
              ]}
              onPress={() => setBlockModalVisible(true)}
            >
              חסום לקוח
            </Button>
          )}
        </View>

        <Title style={styles.listTitle}>היסטוריית תורים</Title>
        {appointments.length > 0 ? (
          appointments.map((app) => (
            <List.Item
              key={app._id}
              title={app.service?.name || 'שירות לא ידוע'}
              description={`תאריך: ${format(
                new Date(app.startTime),
                'dd/MM/yy HH:mm'
              )} | סטטוס: ${app.status}`}
              left={(props) => (
                <List.Icon
                  {...props}
                  icon="calendar-check"
                  color={colors.text}
                />
              )}
              style={styles.listItem}
              titleStyle={{ color: colors.text, textAlign: 'right' }}
              descriptionStyle={{
                color: colors.placeholder,
                textAlign: 'right',
              }}
            />
          ))
        ) : (
          <Text style={styles.noAppointments}>אין היסטוריית תורים להצגה.</Text>
        )}
      </ScrollView>

      <Portal>
        <Modal
          visible={isBlockModalVisible}
          onDismiss={() => setBlockModalVisible(false)}
          contentContainerStyle={styles.modal}
        >
          <Title style={styles.modalTitle}>חסום משתמש</Title>
          <Text variant="bodyMedium" style={styles.modalSubtitle}>
            בחר למשך כמה ימים לחסום את המשתמש:
          </Text>
          <View style={{ height: 180, width: '100%' }}>
            <ScrollPicker
              dataSource={blockDaysOptions}
              selectedIndex={selectedIndex}
              onValueChange={(data, index) => {
                if (index === pickerDataSource.length - 1) {
                  setSelectedIndex(pickerDataSource.length - 2);
                } else {
                  setSelectedIndex(index);
                }
              }}
              wrapperHeight={180}
              itemHeight={60}
              highlightColor={colors.primary}
              highlightBorderWidth={2}
              wrapperBackground={colors.surface}
              renderItem={(data, index, isSelected) => (
                <Text
                  style={{
                    color: isSelected ? colors.text : colors.placeholder,
                    fontSize: isSelected ? 24 : 18,
                    fontWeight: isSelected ? 'bold' : 'normal',
                    textAlign: 'center',
                    lineHeight: 60,
                  }}
                >{`${data} ימים`}</Text>
              )}
            />
          </View>
          <View style={styles.modalActions}>
            <Button onPress={() => setBlockModalVisible(false)}>ביטול</Button>
            <Button
              mode="contained"
              buttonColor={colors.notification}
              onPress={handleBlockUser}
            >
              חסום
            </Button>
          </View>
        </Modal>
      </Portal>
    </SafeAreaView>
  );
};

const createStyles = (colors) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    card: {
      marginHorizontal: 15,
      marginTop: 15,
      backgroundColor: colors.surface,
    },
    userName: {
      fontSize: 24,
      fontWeight: 'bold',
      textAlign: 'center',
      color: colors.text,
    },
    userInfo: {
      fontSize: 16,
      textAlign: 'center',
      color: colors.placeholder,
      marginBottom: 4,
    },
    blockedText: {
      textAlign: 'center',
      color: colors.notification,
      fontWeight: 'bold',
      marginTop: 10,
    },
    statsContainer: { flexDirection: 'row', justifyContent: 'space-around' },
    statBox: { alignItems: 'center' },
    actionsContainer: {
      flexDirection: 'row-reverse',
      justifyContent: 'space-around',
      margin: 15,
    },
    actionButton: { flex: 1, marginHorizontal: 5 },
    listTitle: {
      paddingHorizontal: 15,
      marginTop: 10,
      marginBottom: 5,
      textAlign: 'right',
      color: colors.text,
      fontSize: 22,
    },
    listItem: {
      backgroundColor: colors.surface,
      marginHorizontal: 15,
      marginBottom: 5,
      borderRadius: 8,
    },
    noAppointments: {
      textAlign: 'center',
      marginTop: 20,
      color: colors.placeholder,
    },
    modal: {
      backgroundColor: colors.surface,
      padding: 20,
      margin: 20,
      borderRadius: 10,
    },
    modalTitle: { textAlign: 'center', marginBottom: 10 },
    modalSubtitle: {
      textAlign: 'center',
      marginBottom: 20,
      color: colors.placeholder,
    },
    modalActions: {
      flexDirection: 'row',
      justifyContent: 'space-around',
      marginTop: 20,
    },
  });

export default UserDetailsScreen;
