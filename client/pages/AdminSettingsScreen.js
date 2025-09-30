// pages/AdminSettingsScreen.js

import React, { useState, useCallback } from 'react';
import {
  View,
  StyleSheet,
  SafeAreaView,
  ActivityIndicator,
} from 'react-native';
import { Text, useTheme, TextInput, Button, Title } from 'react-native-paper';
import { useFocusEffect } from '@react-navigation/native';
import Toast from 'react-native-toast-message';
import { useAuth } from '../context/AuthContext';
import { serverBaseUrl } from '../config/api';

const AdminSettingsScreen = () => {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const { token } = useAuth();

  const [message, setMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useFocusEffect(
    useCallback(() => {
      const fetchSettings = async () => {
        setIsLoading(true);
        try {
          const response = await fetch(
            `${serverBaseUrl}/api/settings/homeScreenMessage`,
            {
              headers: { Authorization: `Bearer ${token}` },
            }
          );
          const data = await response.json();
          if (data.success) {
            setMessage(data.data.value || '');
          } else {
            throw new Error('לא ניתן לטעון את ההודעה הקיימת');
          }
        } catch (error) {
          Toast.show({ type: 'error', text1: 'שגיאה', text2: error.message });
        } finally {
          setIsLoading(false);
        }
      };
      if (token) {
        fetchSettings();
      }
    }, [token])
  );

  const handleSaveChanges = async () => {
    setIsSubmitting(true);
    try {
      const response = await fetch(
        `${serverBaseUrl}/api/admin/settings/homeScreenMessage`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ value: message }),
        }
      );
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'שמירת ההודעה נכשלה');
      }
      Toast.show({
        type: 'success',
        text1: 'הצלחה',
        text2: 'ההודעה עודכנה בהצלחה.',
      });
    } catch (error) {
      Toast.show({ type: 'error', text1: 'שגיאה', text2: error.message });
    } finally {
      setIsSubmitting(false);
    }
  };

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
      <View style={styles.content}>
        <Title style={styles.title}>עריכת הודעת מסך הבית</Title>
        <TextInput
          label="תוכן ההודעה"
          value={message}
          onChangeText={setMessage}
          multiline
          numberOfLines={4}
          style={styles.input}
          mode="outlined"
        />
        <Button
          mode="contained"
          onPress={handleSaveChanges}
          loading={isSubmitting}
          disabled={isSubmitting}
          style={styles.button}
        >
          שמור שינויים
        </Button>
      </View>
    </SafeAreaView>
  );
};

const createStyles = (colors) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    content: { padding: 20 },
    title: {
      fontSize: 24,
      fontWeight: 'bold',
      textAlign: 'right',
      marginBottom: 20,
    },
    input: {
      marginBottom: 20,
      textAlign: 'right',
      height: 120,
    },
    button: {
      paddingVertical: 8,
    },
  });

export default AdminSettingsScreen;
