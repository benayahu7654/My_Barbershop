import React, { useState, useCallback } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Text,
  useTheme,
  Card,
  Title,
  List,
  IconButton,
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

  const handleRemoveUser = (listId, userId, userName) => {
    Alert.alert(
      'הסרת משתמש',
      `האם אתה בטוח שברצונך להסיר את ${userName} מרשימת ההמתנה?`,
      [
        { text: 'ביטול', style: 'cancel' },
        {
          text: 'כן, הסר',
          style: 'destructive',
          onPress: async () => {
            try {
              const response = await fetch(
                `${serverBaseUrl}/api/waiting-list/${listId}/users/${userId}`,
                {
                  method: 'PUT',
                  headers: { Authorization: `Bearer ${token}` },
                }
              );
              const data = await response.json();
              if (!response.ok) throw new Error(data.message);

              Toast.show({
                type: 'success',
                text1: 'הצלחה',
                text2: 'המשתמש הוסר מהרשימה.',
              });

              setWaitingLists((prev) =>
                prev.map(([date, lists]) => {
                  const updatedLists = lists.map((list) => {
                    if (list._id === listId) {
                      return {
                        ...list,
                        users: list.users.filter((u) => u._id !== userId),
                      };
                    }
                    return list;
                  });
                  return [date, updatedLists];
                })
              );
            } catch (error) {
              Toast.show({
                type: 'error',
                text1: 'שגיאה',
                text2: error.message,
              });
            }
          },
        },
      ]
    );
  };

  const renderListGroup = ({ item: [date, lists] }) => (
    <View style={styles.dateGroup}>
      <Title style={styles.dateTitle}>
        {format(new Date(date), 'EEEE, dd/MM/yyyy', { locale: he })}
      </Title>
      {lists.map((list) => (
        <Card key={list._id} style={styles.card}>
          <Card.Content>
            <Title style={styles.cardTitle}>
              {list.type === 'day'
                ? `המתנה ליום שלם - ${list.barber?.name}`
                : `המתנה לשירות: ${list.service?.name}`}
            </Title>
            <Text style={styles.userCount}>
              סה"כ ממתינים: {list.users.length}
            </Text>
            {list.users.map((user) => (
              <List.Item
                key={user._id}
                title={`${user.firstName} ${user.lastName}`}
                description={user.phoneNumber}
                left={() => <List.Icon icon="account" />}
                right={() => (
                  <IconButton
                    icon="delete"
                    iconColor={colors.notification}
                    size={20}
                    onPress={() =>
                      handleRemoveUser(
                        list._id,
                        user._id,
                        `${user.firstName} ${user.lastName}`
                      )
                    }
                  />
                )}
                titleStyle={{ textAlign: 'right', fontFamily: 'Rubik-Medium' }}
                descriptionStyle={{
                  textAlign: 'right',
                  color: colors.placeholder,
                }}
              />
            ))}
          </Card.Content>
        </Card>
      ))}
    </View>
  );

  if (isLoading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['bottom', 'left', 'right']}>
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
    loader: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: colors.background,
    },
    mainTitle: {
      textAlign: 'right',
      paddingHorizontal: 20,
      paddingTop: 10,
      fontSize: 26,
      fontFamily: 'Rubik-Bold',
    },
    listContainer: { padding: 10 },
    dateGroup: { marginBottom: 20 },
    dateTitle: {
      fontSize: 20,
      fontFamily: 'Rubik-Bold',
      textAlign: 'right',
      marginBottom: 10,
      paddingRight: 10,
    },
    card: {
      backgroundColor: colors.surface,
      marginBottom: 10,
      borderRadius: 12,
    },
    cardTitle: { fontSize: 18, textAlign: 'right', fontFamily: 'Rubik-Medium' },
    userCount: {
      textAlign: 'right',
      color: colors.placeholder,
      marginBottom: 10,
    },
    emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    emptyText: { color: colors.placeholder, fontSize: 18 },
  });

export default AdminWaitingListScreen;
