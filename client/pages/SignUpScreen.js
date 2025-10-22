import React, { useState } from 'react';
import { View, StyleSheet, Keyboard, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  TextInput,
  Button,
  Title,
  useTheme,
  HelperText,
  Checkbox,
  Text,
} from 'react-native-paper';
import { serverBaseUrl } from '../config/api';

const SignUpScreen = ({ navigation }) => {
  const { colors } = useTheme();
  const styles = createStyles(colors);

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [feedback, setFeedback] = useState({ message: '', type: 'error' });

  const validateForm = () => {
    if (!firstName.trim() || !lastName.trim() || !phoneNumber.trim()) {
      setFeedback({ message: 'יש למלא את כל השדות.', type: 'error' });
      return false;
    }
    if (!/^(05)\d{8}$/.test(phoneNumber)) {
      setFeedback({ message: 'מספר הטלפון אינו תקין.', type: 'error' });
      return false;
    }
    if (!termsAccepted) {
      setFeedback({ message: 'חובה לאשר את תנאי השימוש.', type: 'error' });
      return false;
    }
    setFeedback({ message: '', type: '' });
    return true;
  };

  const handleSignUp = async () => {
    Keyboard.dismiss();
    if (!validateForm()) return;

    setIsLoading(true);
    try {
      const response = await fetch(`${serverBaseUrl}/api/auth/request-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phoneNumber }),
      });
      const data = await response.json();

      if (response.ok && data.success) {
        navigation.navigate('VerifyOtpScreen', {
          phoneNumberToVerify: phoneNumber,
          context: 'signUpVerification',
          signUpDetails: { firstName, lastName, termsAccepted },
        });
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

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Title style={styles.title}>יצירת חשבון חדש</Title>
        <TextInput
          label="שם פרטי"
          value={firstName}
          onChangeText={setFirstName}
          style={styles.input}
          mode="outlined"
          disabled={isLoading}
        />
        <TextInput
          label="שם משפחה"
          value={lastName}
          onChangeText={setLastName}
          style={styles.input}
          mode="outlined"
          disabled={isLoading}
        />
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

        <View style={styles.termsContainer}>
          <Checkbox.Android
            status={termsAccepted ? 'checked' : 'unchecked'}
            onPress={() => setTermsAccepted(!termsAccepted)}
            color={colors.primary}
          />
          <Text style={styles.termsText}>
            קראתי ואני מסכים ל
            <Text
              style={styles.linkText}
              onPress={() => navigation.navigate('Terms')}
            >
              תנאי השימוש
            </Text>
          </Text>
        </View>

        <HelperText
          type={feedback.type}
          visible={!!feedback.message}
          style={styles.helperText}
        >
          {feedback.message}
        </HelperText>

        <Button
          mode="contained"
          onPress={handleSignUp}
          loading={isLoading}
          disabled={isLoading}
          style={styles.button}
          labelStyle={styles.buttonLabel}
        >
          המשך לאימות
        </Button>
        <Button
          onPress={() => navigation.goBack()}
          disabled={isLoading}
          textColor={colors.primary}
          style={{ marginTop: 10 }}
        >
          יש לך כבר חשבון? התחבר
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
      marginBottom: 40,
      color: colors.text,
    },
    input: { marginBottom: 15, textAlign: 'right' },
    termsContainer: {
      flexDirection: 'row-reverse',
      alignItems: 'center',
      marginVertical: 10,
    },
    termsText: {
      color: colors.text,
      flexShrink: 1,
      fontSize: 14,
      textAlign: 'right',
    },
    linkText: { color: colors.primary, textDecorationLine: 'underline' },
    helperText: { textAlign: 'center', fontSize: 14 },
    button: { paddingVertical: 8, marginTop: 20 },
    buttonLabel: { fontSize: 16 },
  });

export default SignUpScreen;
