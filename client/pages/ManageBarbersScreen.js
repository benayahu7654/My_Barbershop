import React, { useState, useCallback, useMemo } from 'react';
import { View, StyleSheet, FlatList, SafeAreaView, Alert } from 'react-native';
import {
  List,
  Avatar,
  Button,
  Portal,
  Modal,
  Title,
  TextInput,
  Switch,
  Text,
  useTheme,
  ActivityIndicator,
  Searchbar,
  FAB,
} from 'react-native-paper';
import { useFocusEffect } from '@react-navigation/native';
import Toast from 'react-native-toast-message';
import { useAuth } from '../context/AuthContext';
import { serverBaseUrl } from '../config/api';

const ManageBarbersScreen = ({ navigation }) => {
  const { token } = useAuth();
  const { colors } = useTheme();
  const styles = createStyles(colors);

  const [barbers, setBarbers] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // State for modals
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [newBarberName, setNewBarberName] = useState('');
  const [linkUserModalVisible, setLinkUserModalVisible] = useState(false);
  const [selectedBarber, setSelectedBarber] = useState(null);
  const [userSearchQuery, setUserSearchQuery] = useState('');

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [barbersRes, usersRes] = await Promise.all([
        fetch(`${serverBaseUrl}/api/admin/barbers`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${serverBaseUrl}/api/admin/users`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      const barbersData = await barbersRes.json();
      if (barbersData.success) setBarbers(barbersData.data);

      const usersData = await usersRes.json();
      if (usersData.success) setAllUsers(usersData.data);
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'שגיאה',
        text2: 'לא ניתן לטעון נתונים',
      });
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  useFocusEffect(fetchData);

  const handleAddBarber = async () => {
    if (!newBarberName.trim()) return;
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
        text2: 'ספר חירום נוסף בהצלחה.',
      });
      setAddModalVisible(false);
      fetchData();
    } catch (error) {
      Toast.show({ type: 'error', text1: 'שגיאה', text2: error.message });
    }
  };

  const handleToggleActive = async (barberId, currentStatus) => {
    setBarbers((prev) =>
      prev.map((b) =>
        b._id === barberId ? { ...b, isActive: !currentStatus } : b
      )
    ); // Optimistic update
    try {
      await fetch(
        `${serverBaseUrl}/api/admin/barbers/${barberId}/toggle-status`,
        {
          method: 'PUT',
          headers: { Authorization: `Bearer ${token}` },
        }
      );
    } catch (error) {
      Toast.show({ type: 'error', text1: 'שגיאה', text2: error.message });
      fetchData(); // Revert on error
    }
  };

  const handleDeleteBarber = async (barberId) => {
    Alert.alert('מחיקת ספר', 'האם אתה בטוח? פעולה זו אינה הפיכה.', [
      { text: 'ביטול', style: 'cancel' },
      {
        text: 'מחק',
        style: 'destructive',
        onPress: async () => {
          try {
            const response = await fetch(
              `${serverBaseUrl}/api/admin/barbers/${barberId}`,
              {
                method: 'DELETE',
                headers: { Authorization: `Bearer ${token}` },
              }
            );
            if (!response.ok) throw new Error('Failed to delete barber');
            Toast.show({
              type: 'success',
              text1: 'הצלחה',
              text2: 'הספר נמחק.',
            });
            fetchData();
          } catch (error) {
            Toast.show({ type: 'error', text1: 'שגיאה', text2: error.message });
          }
        },
      },
    ]);
  };

  const handleLinkUser = async (userId) => {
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
      if (!response.ok) throw new Error(data.message);
      Toast.show({
        type: 'success',
        text1: 'הצלחה',
        text2: 'החשבון קושר בהצלחה.',
      });
      setLinkUserModalVisible(false);
      fetchData();
    } catch (error) {
      Toast.show({ type: 'error', text1: 'שגיאה', text2: error.message });
    }
  };

  const openLinkUserModal = (barber) => {
    setSelectedBarber(barber);
    setLinkUserModalVisible(true);
  };

  const filteredUsersForLinking = useMemo(() => {
    const linkedUserIds = barbers
      .map((b) => b.userAccount?._id)
      .filter(Boolean);
    const potentialUsers = allUsers.filter(
      (u) => !linkedUserIds.includes(u._id) && u.role === 'client'
    );
    if (!userSearchQuery) return potentialUsers;
    return potentialUsers.filter(
      (u) =>
        u.firstName?.toLowerCase().includes(userSearchQuery.toLowerCase()) ||
        u.lastName?.toLowerCase().includes(userSearchQuery.toLowerCase()) ||
        u.phoneNumber?.includes(userSearchQuery)
    );
  }, [allUsers, barbers, userSearchQuery]);

  const renderItem = ({ item }) => (
    <Card style={styles.card}>
      <List.Item
        title={item.name}
        description={
          item.userAccount
            ? `מקושר: ${item.userAccount.firstName} ${item.userAccount.lastName}`
            : 'ספר חירום (לא מקושר)'
        }
        titleStyle={[styles.itemTitle, !item.isActive && styles.inactiveText]}
        descriptionStyle={[
          styles.itemDescription,
          !item.isActive && styles.inactiveText,
        ]}
        left={() => (
          <Avatar.Image
            size={50}
            source={{
              uri:
                item.profileImageUrl ||
                `https://ui-avatars.com/api/?name=${item.name.replace(
                  ' ',
                  '+'
                )}`,
            }}
          />
        )}
      />
      <Card.Actions style={styles.cardActions}>
        <View style={styles.switchContainer}>
          <Text
            style={[styles.switchLabel, !item.isActive && styles.inactiveText]}
          >
            פעיל
          </Text>
          <Switch
            value={item.isActive}
            onValueChange={() => handleToggleActive(item._id, item.isActive)}
          />
        </View>
        {!item.userAccount && (
          <Button onPress={() => openLinkUserModal(item)}>קשר למשתמש</Button>
        )}
        <IconButton
          icon="delete"
          iconColor={colors.notification}
          onPress={() => handleDeleteBarber(item._id)}
        />
      </Card.Actions>
    </Card>
  );

  if (isLoading)
    return (
      <ActivityIndicator
        style={{ flex: 1, justifyContent: 'center' }}
        size="large"
      />
    );

  return (
    <SafeAreaView style={styles.container}>
      <Title style={styles.title}>ניהול ספרים</Title>
      <FlatList
        data={barbers}
        keyExtractor={(item) => item._id}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <Text style={styles.emptyText}>
            אין ספרים להצגה. לחץ על '+' להוספת ספר חירום.
          </Text>
        }
      />
      <FAB
        style={styles.fab}
        icon="plus"
        label="הוסף ספר חירום"
        onPress={() => setAddModalVisible(true)}
      />

      <Portal>
        {/* Add Barber Modal */}
        <Modal
          visible={addModalVisible}
          onDismiss={() => setAddModalVisible(false)}
          contentContainerStyle={styles.modal}
        >
          <Title style={styles.modalTitle}>הוספת ספר חירום</Title>
          <TextInput
            label="שם הספר"
            value={newBarberName}
            onChangeText={setNewBarberName}
            style={styles.input}
          />
          <Button
            mode="contained"
            onPress={handleAddBarber}
            style={{ marginTop: 10 }}
          >
            שמור והוסף
          </Button>
        </Modal>

        {/* Link User Modal */}
        <Modal
          visible={linkUserModalVisible}
          onDismiss={() => setLinkUserModalVisible(false)}
          contentContainerStyle={styles.modal}
        >
          <Title style={styles.modalTitle}>
            קשר את '{selectedBarber?.name}' לחשבון
          </Title>
          <Searchbar
            placeholder="חפש לקוח..."
            onChangeText={setUserSearchQuery}
            value={userSearchQuery}
          />
          <FlatList
            data={filteredUsersForLinking}
            keyExtractor={(item) => item._id}
            style={{ maxHeight: 300, marginTop: 10 }}
            renderItem={({ item }) => (
              <List.Item
                title={`${item.firstName} ${item.lastName}`}
                description={item.phoneNumber}
                onPress={() => handleLinkUser(item._id)}
                titleStyle={{ textAlign: 'right' }}
                descriptionStyle={{ textAlign: 'right' }}
              />
            )}
            ListEmptyComponent={
              <Text style={{ textAlign: 'center', padding: 20 }}>
                לא נמצאו לקוחות מתאימים.
              </Text>
            }
          />
        </Modal>
      </Portal>
    </SafeAreaView>
  );
};

const createStyles = (colors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    title: {
      textAlign: 'center',
      marginVertical: 20,
      fontSize: 24,
      color: colors.text,
    },
    list: {
      paddingHorizontal: 10,
      paddingBottom: 80,
    },
    card: {
      marginVertical: 8,
      backgroundColor: colors.surface,
    },
    cardActions: {
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: 8,
    },
    itemTitle: {
      textAlign: 'right',
      color: colors.text,
      fontWeight: 'bold',
    },
    itemDescription: {
      textAlign: 'right',
      color: colors.placeholder,
      fontSize: 12,
    },
    inactiveText: {
      color: '#777',
      textDecorationLine: 'line-through',
    },
    switchContainer: {
      flexDirection: 'row-reverse',
      alignItems: 'center',
    },
    switchLabel: {
      color: colors.text,
      marginLeft: 8,
    },
    fab: {
      position: 'absolute',
      margin: 16,
      right: 0,
      bottom: 0,
    },
    modal: {
      backgroundColor: colors.surface,
      padding: 20,
      margin: 20,
      borderRadius: 8,
    },
    modalTitle: {
      textAlign: 'center',
      marginBottom: 15,
      color: colors.text,
    },
    input: {
      backgroundColor: colors.background,
      textAlign: 'right',
    },
    emptyText: {
      color: colors.placeholder,
      textAlign: 'center',
      marginTop: 50,
      fontSize: 16,
    },
  });

export default ManageBarbersScreen;
