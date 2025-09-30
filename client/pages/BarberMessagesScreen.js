// pages/BarberMessagesScreen.js

import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, SafeAreaView } from 'react-native';
import { Text, useTheme, TextInput, Button, Title } from 'react-native-paper';
import Toast from 'react-native-toast-message';
import { useAuth } from '../context/AuthContext';
import { serverBaseUrl } from '../config/api';

const BarberMessagesScreen = ({ navigation }) => {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const { token } = useAuth();

  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSendMessage = async () => {
    if (!message.trim()) {
      Toast.show({
        type: 'error',
        text1: 'שגיאה',
        text2: 'לא ניתן לשלוח הודעה ריקה.',
      });
      return;
    }
    setIsSubmitting(true);
    try {
      const response = await fetch(`${serverBaseUrl}/api/barbers/me/message`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ message }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'שליחת ההודעה נכשלה');
      }
      Toast.show({
        type: 'success',
        text1: 'הצלחה',
        text2: 'ההודעה נשלחה למנהל.',
      });
      navigation.goBack();
    } catch (error) {
      Toast.show({ type: 'error', text1: 'שגיאה', text2: error.message });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Title style={styles.title}>שלח הודעה למנהל</Title>
        <TextInput
          label="תוכן ההודעה"
          value={message}
          onChangeText={setMessage}
          multiline
          numberOfLines={8}
          style={styles.input}
          mode="outlined"
        />
        <Button
          mode="contained"
          onPress={handleSendMessage}
          loading={isSubmitting}
          disabled={isSubmitting}
          style={styles.button}
        >
          שלח הודעה
        </Button>
      </ScrollView>
    </SafeAreaView>
  );
};

const createStyles = (colors) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    content: {
      padding: 20,
    },
    title: {
      fontSize: 24,
      fontWeight: 'bold',
      textAlign: 'right',
      marginBottom: 20,
    },
    input: {
      marginBottom: 20,
      textAlign: 'right',
      height: 200,
    },
    button: {
      paddingVertical: 8,
    },
  });

export default BarberMessagesScreen;
