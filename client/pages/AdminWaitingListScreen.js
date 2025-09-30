// pages/AdminWaitingListScreen.js

import React, { useState, useCallback } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  SafeAreaView,
} from 'react-native';
import {
  Text,
  useTheme,
  Card,
  Title,
  Paragraph,
  List,
} from 'react-native-paper';
import { useFocusEffect } from '@react-navigation/native';
import { format } from 'date-fns';
import { he } from 'date-fns/locale';
import Toast from 'react-native-toast-message';
import { useAuth } from '../context/AuthContext';
import { serverBaseUrl } from '../config/api';

const AdminWaitingListScreen = () => {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const { token } = useAuth();

  const [waitingLists, setWaitingLists] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      const fetchLists = async () => {
        setIsLoading(true);
        try {
          const response = await fetch(
            `${serverBaseUrl}/api/admin/waiting-lists`,
            {
              headers: { Authorization: `Bearer ${token}` },
            }
          );
          const data = await response.json();
          if (data.success) {
            // Group lists by date
            const grouped = data.data.reduce((acc, list) => {
              const dateStr = format(new Date(list.date), 'yyyy-MM-dd');
              if (!acc[dateStr]) {
                acc[dateStr] = [];
              }
              acc[dateStr].push(list);
              return acc;
            }, {});
            setWaitingLists(Object.entries(grouped));
          } else {
            throw new Error(data.message || 'לא ניתן לטעון את רשימות ההמתנה');
          }
        } catch (error) {
          Toast.show({ type: 'error', text1: 'שגיאה', text2: error.message });
        } finally {
          setIsLoading(false);
        }
      };
      if (token) {
        fetchLists();
      }
    }, [token])
  );

  const renderListGroup = ({ item: [date, lists] }) => (
    <View style={styles.dateGroup}>
      <Title style={styles.dateTitle}>
        {format(new Date(date), 'EEEE, dd/MM/yyyy', { locale: he })}
      </Title>
      {lists.map((list) => (
        <Card key={list._id} style={styles.card}>
          <Card.Content>
            {list.type === 'day' ? (
              <Title style={styles.cardTitle}>
                המתנה ליום שלם - {list.barber?.name}
              </Title>
            ) : (
              <Title style={styles.cardTitle}>
                המתנה לשירות: {list.service?.name}
              </Title>
            )}
            <Paragraph style={styles.userCount}>
              סה"כ ממתינים: {list.users.length}
            </Paragraph>
            {list.users.map((user) => (
              <List.Item
                key={user._id}
                title={`${user.firstName} ${user.lastName}`}
                description={user.phoneNumber}
                left={() => <List.Icon icon="account" />}
                titleStyle={{ textAlign: 'right' }}
                descriptionStyle={{ textAlign: 'right' }}
              />
            ))}
          </Card.Content>
        </Card>
      ))}
    </View>
  );

  if (isLoading) {
    return (
      <ActivityIndicator
        style={styles.loader}
        size="large"
        color={colors.primary}
      />
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <Title style={styles.mainTitle}>כל רשימות ההמתנה</Title>
      {waitingLists.length > 0 ? (
        <FlatList
          data={waitingLists}
          renderItem={renderListGroup}
          keyExtractor={([date]) => date}
          contentContainerStyle={styles.listContainer}
        />
      ) : (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>אין רשימות המתנה פעילות כרגע.</Text>
        </View>
      )}
    </SafeAreaView>
  );
};

const createStyles = (colors) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    mainTitle: {
      textAlign: 'right',
      paddingHorizontal: 20,
      paddingTop: 10,
      fontSize: 26,
    },
    listContainer: { padding: 10 },
    dateGroup: { marginBottom: 20 },
    dateTitle: {
      fontSize: 20,
      fontWeight: 'bold',
      textAlign: 'right',
      marginBottom: 10,
      paddingRight: 10,
    },
    card: { backgroundColor: colors.surface, marginBottom: 10 },
    cardTitle: { fontSize: 18, textAlign: 'right' },
    userCount: {
      textAlign: 'right',
      color: colors.placeholder,
      marginBottom: 10,
    },
    emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    emptyText: { color: colors.placeholder, fontSize: 18 },
  });

export default AdminWaitingListScreen;
