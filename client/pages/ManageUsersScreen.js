// pages/ManageUsersScreen.js
import React, { useState, useEffect, useCallback } from 'react';
import { View, StyleSheet, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Searchbar,
  List,
  Avatar,
  ActivityIndicator,
  FAB,
  useTheme,
} from 'react-native-paper';
import { useFocusEffect } from '@react-navigation/native';
import Toast from 'react-native-toast-message';
import { useAuth } from '../context/AuthContext';
import { serverBaseUrl } from '../config/api';

const ManageUsersScreen = ({ navigation }) => {
  const { token } = useAuth();
  const { colors } = useTheme();
  const [searchQuery, setSearchQuery] = useState('');
  const [allUsers, setAllUsers] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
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
          Toast.show({ type: 'error', text1: 'Error', text2: error.message });
        } finally {
          setIsLoading(false);
        }
      };

      if (token) {
        fetchUsers();
      }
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

  const renderUserItem = ({ item }) => (
    <List.Item
      title={`${item.firstName || ''} ${item.lastName || 'N/A'}`}
      description={`Phone: ${item.phoneNumber} | Role: ${item.role}`}
      left={(props) => (
        <Avatar.Text
          {...props}
          size={40}
          label={(item.firstName?.[0] || 'U').toUpperCase()}
        />
      )}
      onPress={() => navigation.navigate('UserDetails', { userId: item._id })}
      titleStyle={{ textAlign: 'right', color: colors.text }}
      descriptionStyle={{ textAlign: 'right', color: colors.placeholder }}
    />
  );

  const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    searchbar: {
      margin: 16,
      backgroundColor: colors.surface,
      textAlign: 'right',
    },
    fab: {
      position: 'absolute',
      margin: 16,
      right: 0,
      bottom: 0,
      backgroundColor: colors.primary,
    },
  });

  return (
    <SafeAreaView style={styles.container}>
      <Searchbar
        placeholder="Search by name or phone..."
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
      <FAB
        style={styles.fab}
        icon="plus"
        label="Add Client"
        onPress={() => navigation.navigate('AddUser')}
      />
    </SafeAreaView>
  );
};

export default ManageUsersScreen;
