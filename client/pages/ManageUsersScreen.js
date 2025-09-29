import React, { useState, useEffect, useCallback } from 'react';
import { View, StyleSheet, FlatList, SafeAreaView } from 'react-native';
import {
  Searchbar,
  List,
  Avatar,
  Portal,
  Modal,
  Title,
  RadioButton,
  Text,
  Button,
  ActivityIndicator,
} from 'react-native-paper';
import { useFocusEffect } from '@react-navigation/native';
import Toast from 'react-native-toast-message';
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

const ManageUsersScreen = () => {
  const { token } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [allUsers, setAllUsers] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // Modal State
  const [isModalVisible, setModalVisible] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [userRole, setUserRole] = useState('client');

  const fetchUsers = async () => {
    setIsLoading(true);
    try {
      const response = await fetch(`${serverBaseUrl}/api/admin/users`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (data.success) {
        setAllUsers(data.data);
        setFilteredUsers(data.data);
      } else {
        throw new Error('Failed to fetch users');
      }
    } catch (error) {
      Toast.show({ type: 'error', text1: 'שגיאה', text2: error.message });
    } finally {
      setIsLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      if (token) fetchUsers();
    }, [token])
  );

  useEffect(() => {
    const filtered = allUsers.filter(
      (user) =>
        (user.firstName?.toLowerCase() || '').includes(
          searchQuery.toLowerCase()
        ) ||
        (user.lastName?.toLowerCase() || '').includes(
          searchQuery.toLowerCase()
        ) ||
        user.phoneNumber.includes(searchQuery)
    );
    setFilteredUsers(filtered);
  }, [searchQuery, allUsers]);

  const openModal = (user) => {
    setSelectedUser(user);
    setUserRole(user.role);
    setModalVisible(true);
  };

  const handleSaveChanges = async () => {
    if (!selectedUser) return;
    try {
      const response = await fetch(
        `${serverBaseUrl}/api/admin/users/${selectedUser._id}/role`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ role: userRole }),
        }
      );
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.message || 'Failed to update role');

      Toast.show({
        type: 'success',
        text1: 'הצלחה',
        text2: 'תפקיד המשתמש עודכן.',
      });
      setModalVisible(false);
      fetchUsers(); // Refresh the list
    } catch (error) {
      Toast.show({ type: 'error', text1: 'שגיאה', text2: error.message });
    }
  };

  const renderUserItem = ({ item }) => (
    <List.Item
      title={`${item.firstName || ''} ${item.lastName || 'N/A'}`}
      description={`טלפון: ${item.phoneNumber} | תפקיד: ${item.role}`}
      left={(props) => (
        <Avatar.Text
          {...props}
          size={40}
          label={(item.firstName?.[0] || 'U').toUpperCase()}
        />
      )}
      onPress={() => openModal(item)}
      titleStyle={{ textAlign: 'right', color: colors.text }}
      descriptionStyle={{ textAlign: 'right', color: colors.placeholder }}
    />
  );

  return (
    <SafeAreaView style={styles.container}>
      <Searchbar
        placeholder="חיפוש לפי שם או טלפון..."
        onChangeText={setSearchQuery}
        value={searchQuery}
        style={styles.searchbar}
        textAlign="right"
      />
      {isLoading ? (
        <ActivityIndicator style={{ marginTop: 20 }} size="large" />
      ) : (
        <FlatList
          data={filteredUsers}
          keyExtractor={(item) => item._id}
          renderItem={renderUserItem}
        />
      )}

      {selectedUser && (
        <Portal>
          <Modal
            visible={isModalVisible}
            onDismiss={() => setModalVisible(false)}
            contentContainerStyle={styles.modalContainer}
          >
            <Title style={styles.modalTitle}>עריכת תפקיד</Title>
            <Text style={styles.userName}>{`${selectedUser.firstName || ''} ${
              selectedUser.lastName || ''
            }`}</Text>
            <Text style={styles.userPhone}>{selectedUser.phoneNumber}</Text>

            <RadioButton.Group
              onValueChange={(newValue) => setUserRole(newValue)}
              value={userRole}
            >
              <View style={styles.radioContainer}>
                <View style={styles.radioItem}>
                  <Text style={{ color: colors.text }}>לקוח</Text>
                  <RadioButton value="client" />
                </View>
                <View style={styles.radioItem}>
                  <Text style={{ color: colors.text }}>ספר</Text>
                  <RadioButton value="barber" />
                </View>
                <View style={styles.radioItem}>
                  <Text style={{ color: colors.text }}>מנהל</Text>
                  <RadioButton value="admin" />
                </View>
              </View>
            </RadioButton.Group>

            <View style={styles.buttonContainer}>
              <Button
                onPress={() => setModalVisible(false)}
                style={styles.modalButton}
              >
                ביטול
              </Button>
              <Button
                mode="contained"
                onPress={handleSaveChanges}
                style={styles.modalButton}
              >
                שמור שינויים
              </Button>
            </View>
          </Modal>
        </Portal>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  searchbar: { margin: 16, backgroundColor: colors.surface },
  modalContainer: {
    backgroundColor: colors.surface,
    padding: 20,
    margin: 20,
    borderRadius: 8,
  },
  modalTitle: { textAlign: 'center', marginBottom: 10, color: colors.text },
  userName: {
    textAlign: 'center',
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.text,
  },
  userPhone: { textAlign: 'center', color: 'grey', marginBottom: 20 },
  radioContainer: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-around',
    marginVertical: 10,
  },
  radioItem: { flexDirection: 'row', alignItems: 'center' },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    marginTop: 20,
  },
  modalButton: { flex: 1, marginHorizontal: 8 },
});

export default ManageUsersScreen;
