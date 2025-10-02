// pages/AdminSettingsScreen.js

import React, { useState, useCallback } from 'react';
import {
  View,
  StyleSheet,
  SafeAreaView,
  ActivityIndicator,
  ScrollView,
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
  const [whatsappLink, setWhatsappLink] = useState('');
  const [navigationLink, setNavigationLink] = useState('');

  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useFocusEffect(
    useCallback(() => {
      const fetchSettings = async () => {
        setIsLoading(true);
        try {
          const keys = ['homeScreenMessage', 'whatsappLink', 'navigationLink'];
          const requests = keys.map((key) =>
            fetch(`${serverBaseUrl}/api/settings/${key}`, {
              headers: { Authorization: `Bearer ${token}` },
            }).then((res) => res.json())
          );

          const [messageData, whatsappData, navigationData] = await Promise.all(
            requests
          );

          if (messageData.success) setMessage(messageData.data.value || '');
          if (whatsappData.success)
            setWhatsappLink(whatsappData.data.value || '');
          if (navigationData.success)
            setNavigationLink(navigationData.data.value || '');
        } catch (error) {
          Toast.show({
            type: 'error',
            text1: 'שגיאה',
            text2: 'לא ניתן לטעון את ההגדרות',
          });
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
      const settingsToUpdate = [
        { key: 'homeScreenMessage', value: message },
        { key: 'whatsappLink', value: whatsappLink },
        { key: 'navigationLink', value: navigationLink },
      ];

      const updateRequests = settingsToUpdate.map((setting) =>
        fetch(`${serverBaseUrl}/api/admin/settings/${setting.key}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ value: setting.value }),
        })
      );

      await Promise.all(updateRequests);

      Toast.show({
        type: 'success',
        text1: 'הצלחה',
        text2: 'ההגדרות עודכנו בהצלחה.',
      });
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'שגיאה',
        text2: 'שמירת ההגדרות נכשלה',
      });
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
      <ScrollView contentContainerStyle={styles.content}>
        <Title style={styles.title}>הגדרות כלליות</Title>

        <TextInput
          label="הודעת מסך הבית"
          value={message}
          onChangeText={setMessage}
          multiline
          numberOfLines={4}
          style={styles.input}
          mode="outlined"
        />
        <TextInput
          label="קישור וואטסאפ (צור קשר)"
          value={whatsappLink}
          onChangeText={setWhatsappLink}
          style={styles.input}
          mode="outlined"
          keyboardType="url"
        />
        <TextInput
          label="קישור ניווט (Google Maps/Waze)"
          value={navigationLink}
          onChangeText={setNavigationLink}
          style={styles.input}
          mode="outlined"
          keyboardType="url"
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
      </ScrollView>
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
    },
    button: {
      paddingVertical: 8,
    },
  });

export default AdminSettingsScreen;
