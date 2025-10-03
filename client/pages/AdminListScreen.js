import React, { useState, useCallback } from 'react';
import { FlatList, ActivityIndicator, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text, useTheme, List, Title, Avatar } from 'react-native-paper';
import { useFocusEffect } from '@react-navigation/native';
import Toast from 'react-native-toast-message';
import { useAuth } from '../context/AuthContext';
import { serverBaseUrl } from '../config/api';

const AdminListScreen = () => {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const { token } = useAuth();

  const [admins, setAdmins] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      const fetchAdmins = async () => {
        setIsLoading(true);
        try {
          const response = await fetch(`${serverBaseUrl}/api/admin/admins`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          const data = await response.json();
          if (data.success) {
            setAdmins(data.data);
          } else {
            throw new Error(data.message || 'לא ניתן לטעון את רשימת המנהלים');
          }
        } catch (error) {
          Toast.show({ type: 'error', text1: 'שגיאה', text2: error.message });
        } finally {
          setIsLoading(false);
        }
      };

      if (token) {
        fetchAdmins();
      }
    }, [token])
  );

  const renderAdminItem = ({ item }) => (
    <List.Item
      title={`${item.firstName} ${item.lastName}`}
      description={item.phoneNumber}
      left={() => (
        <Avatar.Text
          size={40}
          label={(item.firstName?.[0] || 'A').toUpperCase()}
        />
      )}
      titleStyle={{ textAlign: 'right', fontFamily: 'Rubik-Medium' }}
      descriptionStyle={{ textAlign: 'right', color: colors.placeholder }}
      style={styles.listItem}
    />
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
      <Title style={styles.title}>רשימת מנהלים</Title>
      {admins.length > 0 ? (
        <FlatList
          data={admins}
          renderItem={renderAdminItem}
          keyExtractor={(item) => item._id}
        />
      ) : (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>אין מנהלים נוספים במערכת.</Text>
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
    title: {
      textAlign: 'center',
      fontSize: 26,
      marginVertical: 20,
      fontFamily: 'Rubik-Bold',
    },
    listItem: {
      backgroundColor: colors.surface,
      marginHorizontal: 15,
      marginVertical: 5,
      borderRadius: 12,
    },
    emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    emptyText: { color: colors.placeholder, fontSize: 16 },
  });

export default AdminListScreen;
