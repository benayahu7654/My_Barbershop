import React, { useState, useCallback } from 'react';
import { View, StyleSheet, FlatList, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text, useTheme, List, Title } from 'react-native-paper';
import { useFocusEffect } from '@react-navigation/native';
import { format } from 'date-fns';
import Toast from 'react-native-toast-message';
import { useAuth } from '../context/AuthContext';
import { serverBaseUrl } from '../config/api';

const AdminMessagesScreen = () => {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const { token } = useAuth();

  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      const fetchMessages = async () => {
        setIsLoading(true);
        try {
          const response = await fetch(`${serverBaseUrl}/api/admin/messages`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          const data = await response.json();
          if (data.success) {
            setMessages(data.data);
          } else {
            throw new Error(data.message || 'לא ניתן לטעון הודעות');
          }
        } catch (error) {
          Toast.show({ type: 'error', text1: 'שגיאה', text2: error.message });
        } finally {
          setIsLoading(false);
        }
      };

      if (token) {
        fetchMessages();
      }
    }, [token])
  );

  const renderMessageItem = ({ item }) => (
    <List.Item
      title={item.from_barber?.name || 'ספר לא ידוע'}
      description={item.message}
      right={() => (
        <Text style={styles.dateText}>
          {format(new Date(item.createdAt), 'dd/MM/yy HH:mm')}
        </Text>
      )}
      style={styles.listItem}
      titleStyle={{
        color: colors.text,
        textAlign: 'right',
        fontFamily: 'Rubik-Bold',
      }}
      descriptionStyle={{
        color: colors.placeholder,
        textAlign: 'right',
        marginTop: 4,
      }}
      descriptionNumberOfLines={10}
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
      <Title style={styles.title}>תיבת הודעות</Title>
      {messages.length > 0 ? (
        <FlatList
          data={messages}
          renderItem={renderMessageItem}
          keyExtractor={(item) => item._id}
        />
      ) : (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>אין הודעות חדשות.</Text>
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
      textAlign: 'right',
      paddingHorizontal: 20,
      paddingTop: 10,
      fontSize: 26,
      fontFamily: 'Rubik-Bold',
    },
    listItem: {
      backgroundColor: colors.surface,
      marginHorizontal: 15,
      marginBottom: 8,
      borderRadius: 12,
      paddingVertical: 10,
    },
    dateText: {
      color: colors.placeholder,
      fontSize: 12,
      alignSelf: 'flex-start',
      marginTop: 8,
      marginRight: 10,
    },
    emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    emptyText: { color: colors.placeholder, fontSize: 18 },
  });

export default AdminMessagesScreen;
