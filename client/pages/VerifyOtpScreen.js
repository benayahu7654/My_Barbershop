// pages/VerifyOtpScreen.js
import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Keyboard, SafeAreaView } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { serverBaseUrl } from '../config/api';
import {
  TextInput,
  Button,
  Title,
  Paragraph,
  useTheme,
  HelperText,
} from 'react-native-paper';

const VerifyOtpScreen = ({ route, navigation }) => {
  const { login } = useAuth();
  const { colors } = useTheme();
  const styles = createStyles(colors);

  const [otpCode, setOtpCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [feedback, setFeedback] = useState({ message: '', type: 'error' });

  // Extract params from navigation
  const { phoneNumberToVerify, context, signUpDetails } = route.params || {};

  const handleVerifyOtp = async () => {
    Keyboard.dismiss();
    if (!/^\d{4}$/.test(otpCode)) {
      setFeedback({ message: 'קוד האימות חייב להכיל 4 ספרות.', type: 'error' });
      return;
    }

    setIsLoading(true);
    setFeedback({ message: '', type: '' });

    try {
      let requestBody = {
        phoneNumber: phoneNumberToVerify,
        otpCode: otpCode,
        context: context,
        ...signUpDetails,
      };

      const response = await fetch(`${serverBaseUrl}/api/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
      });
      const data = await response.json();

      if (response.ok && data.success) {
        await login(data.user, data.token);
        navigation.replace('Home');
      } else {
        setFeedback({
          message: data.message || 'קוד האימות שגוי.',
          type: 'error',
        });
      }
    } catch (error) {
      setFeedback({ message: 'שגיאת רשת, אנא נסה שוב.', type: 'error' });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Title style={styles.title}>אימות קוד</Title>
        <Paragraph style={styles.subtitle}>
          הזן את 4 הספרות שנשלחו למספר: {phoneNumberToVerify}
        </Paragraph>

        <TextInput
          label="קוד אימות"
          value={otpCode}
          onChangeText={setOtpCode}
          style={styles.input}
          mode="outlined"
          keyboardType="numeric"
          maxLength={4}
          disabled={isLoading}
          autoFocus={true} // Automatically focus on the input
        />

        <HelperText
          type={feedback.type}
          visible={!!feedback.message}
          style={styles.helperText}
        >
          {feedback.message}
        </HelperText>

        <Button
          mode="contained"
          onPress={handleVerifyOtp}
          loading={isLoading}
          disabled={isLoading}
          style={styles.button}
          labelStyle={styles.buttonLabel}
        >
          אמת והמשך
        </Button>
      </View>
    </SafeAreaView>
  );
};

const createStyles = (colors) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    content: { flex: 1, justifyContent: 'center', padding: 20 },
    title: {
      fontSize: 32,
      fontWeight: 'bold',
      textAlign: 'center',
      marginBottom: 10,
    },
    subtitle: {
      fontSize: 16,
      textAlign: 'center',
      color: colors.placeholder,
      marginBottom: 40,
    },
    input: { marginBottom: 20, textAlign: 'center' }, // Centered text for OTP
    button: { paddingVertical: 8 },
    buttonLabel: { fontSize: 16 },
    helperText: { textAlign: 'center', fontSize: 14, marginBottom: 20 },
  });

export default VerifyOtpScreen;
