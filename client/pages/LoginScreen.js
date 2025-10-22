import React, { useState } from 'react';
import { View, StyleSheet, Keyboard, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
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

const LoginScreen = ({ navigation }) => {
  const { login } = useAuth();
  const { colors } = useTheme();

  const [phoneNumber, setPhoneNumber] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [isOtpInputVisible, setIsOtpInputVisible] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [feedback, setFeedback] = useState({ message: '', type: '' });

  const handleSendOtp = async () => {
    Keyboard.dismiss();
    if (!/^(05)\d{8}$/.test(phoneNumber)) {
      setFeedback({ message: 'מספר הטלפון אינו תקין.', type: 'error' });
      return;
    }

    setFeedback({ message: '', type: '' });
    setIsLoading(true);

    try {
      const response = await fetch(`${serverBaseUrl}/api/auth/request-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phoneNumber }),
      });
      const data = await response.json();

      if (response.ok && data.success) {
        setIsOtpInputVisible(true);
        setFeedback({ message: 'קוד אימות נשלח אליך ב-SMS.', type: 'info' });
      } else {
        setFeedback({
          message: data.message || 'שגיאה בשליחת הקוד.',
          type: 'error',
        });
      }
    } catch (error) {
      setFeedback({ message: 'שגיאת רשת, אנא נסה שוב.', type: 'error' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    Keyboard.dismiss();
    if (!/^\d{4}$/.test(otpCode)) {
      setFeedback({ message: 'קוד האימות חייב להכיל 4 ספרות.', type: 'error' });
      return;
    }

    setFeedback({ message: '', type: '' });
    setIsLoading(true);

    try {
      const response = await fetch(`${serverBaseUrl}/api/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phoneNumber, otpCode, context: 'login' }),
      });
      const data = await response.json();

      if (response.ok && data.success) {
        await login(data.user, data.token);
        navigation.replace('LoggedInDrawer');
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

  const styles = createStyles(colors);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Title style={styles.title}>התחברות</Title>
        <Paragraph style={styles.subtitle}>
          הזן את מספר הטלפון שלך כדי לקבל קוד אימות ב-SMS
        </Paragraph>

        {!isOtpInputVisible ? (
          <View style={styles.formContainer}>
            <TextInput
              label="מספר טלפון"
              value={phoneNumber}
              onChangeText={setPhoneNumber}
              style={styles.input}
              mode="outlined"
              keyboardType="numeric"
              maxLength={10}
              disabled={isLoading}
            />
            <Button
              mode="contained"
              onPress={handleSendOtp}
              loading={isLoading}
              disabled={isLoading}
              style={styles.button}
              labelStyle={styles.buttonLabel}
            >
              קבל קוד
            </Button>
          </View>
        ) : (
          <View style={styles.formContainer}>
            <TextInput
              label="קוד אימות"
              value={otpCode}
              onChangeText={setOtpCode}
              style={styles.input}
              mode="outlined"
              keyboardType="numeric"
              maxLength={4}
              disabled={isLoading}
            />
            <Button
              mode="contained"
              onPress={handleVerifyOtp}
              loading={isLoading}
              disabled={isLoading}
              style={styles.button}
              labelStyle={styles.buttonLabel}
            >
              התחבר
            </Button>
          </View>
        )}

        <HelperText
          type={feedback.type}
          visible={!!feedback.message}
          style={styles.helperText}
        >
          {feedback.message}
        </HelperText>

        <Button
          onPress={() => navigation.navigate('SignUp')}
          disabled={isLoading}
          textColor={colors.primary}
        >
          אין לך חשבון? הירשם כאן
        </Button>
      </ScrollView>
    </SafeAreaView>
  );
};

const createStyles = (colors) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    content: { flexGrow: 1, justifyContent: 'center', padding: 20 },
    title: {
      fontSize: 32,
      fontWeight: 'bold',
      textAlign: 'center',
      marginBottom: 10,
      color: colors.text,
    },
    subtitle: {
      fontSize: 16,
      textAlign: 'center',
      color: colors.placeholder,
      marginBottom: 40,
    },
    formContainer: { width: '100%' },
    input: { marginBottom: 20, textAlign: 'right' },
    button: { paddingVertical: 8 },
    buttonLabel: { fontSize: 16 },
    helperText: {
      textAlign: 'center',
      fontSize: 14,
      marginTop: 10,
      marginBottom: 20,
    },
  });

export default LoginScreen;
