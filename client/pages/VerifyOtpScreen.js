// client/pages/VerifyOtpScreen.js
import { serverBaseUrl } from '../config/api';

import { useAuth } from '../context/AuthContext';
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';

const VerifyOtpScreen = ({ route, navigation }) => {
  const { login } = useAuth();

  const [otpCode, setOtpCode] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [context, setContext] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState('');

  //useEffect function
  useEffect(() => {
    if (route.params?.phoneNumberToVerify) {
      setPhoneNumber(route.params.phoneNumberToVerify);
      console.log(
        'VerifyOtpScreen received phone:',
        route.params.phoneNumberToVerify
      );
    }
    if (route.params?.context) {
      setContext(route.params.context);
      console.log('VerifyOtpScreen received context:', route.params.context);
    }
  }, [route.params]);

  // handle function
  const handleVerifyOtp = async () => {
    if (isLoading) return;
    console.log(
      `Verifying OTP: ${otpCode} for phone: ${phoneNumber} in context: ${context}`
    );

    if (!otpCode || otpCode.length < 4) {
      setFeedbackMessage('אנא הזן קוד אימות תקין (לפחות 4 ספרות).');
      return;
    }

    setIsLoading(true);
    setFeedbackMessage('');

    try {
      //=============================================================================

      let requestBody = {
        phoneNumber: phoneNumber,
        otpCode: otpCode,
        context: context,
      };

      if (context === 'signUpVerification' && route.params?.signUpDetails) {
        requestBody = {
          ...requestBody,
          firstName: route.params.signUpDetails.firstName,
          lastName: route.params.signUpDetails.lastName,
          termsAccepted: route.params.signUpDetails.termsAccepted,
        };
      }

      console.log('Sending final verification request to server:', requestBody);

      // sending the request to endpoint to verify in the server
      const response = await fetch(`${serverBaseUrl}/api/auth/verify-otp`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      const data = await response.json();
      setIsLoading(false);

      if (response.ok && data.success) {
        console.log(
          'Server verification successful. User data:',
          data.user,
          'Token:',
          data.token
        );
        await login(data.user, data.token);

        navigation.replace('Home');
      } else {
        setFeedbackMessage(
          data.message || 'קוד האימות שהוזן שגוי או אירעה שגיאה.'
        );
        console.error('Server error for OTP verification:', data);
      }
    } catch (error) {
      setIsLoading(false);
      console.error('Network error or other issue verifying OTP:', error);
      setFeedbackMessage(
        'שגיאת רשת או בעיה אחרת באימות הקוד. אנא בדוק חיבור לאינטרנט.'
      );
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>הזן קוד אימות</Text>
      <Text style={styles.subtitle}>נשלח קוד אימות למספר: {phoneNumber}</Text>
      {feedbackMessage ? (
        <Text style={styles.feedbackError}>{feedbackMessage}</Text>
      ) : null}
      <TextInput
        style={styles.input}
        placeholder="הזן קוד OTP"
        value={otpCode}
        onChangeText={setOtpCode}
        keyboardType="numeric"
        maxLength={6}
        editable={!isLoading}
      />

      <Pressable
        style={({ pressed }) => [
          styles.submitButton,
          { opacity: pressed ? 0.8 : 1 },
          isLoading && styles.disabledButton,
        ]}
        onPress={handleVerifyOtp}
        disabled={isLoading}
      >
        {isLoading ? (
          <ActivityIndicator color="#FFFFFF" size="small" />
        ) : (
          <Text style={styles.submitButtonText}>אמת קוד והמשך</Text>
        )}
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
    backgroundColor: '#F0F4F7',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 10,
    color: '#333',
  },
  subtitle: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 25,
    color: 'gray',
  },
  input: {
    height: 50,
    borderColor: '#CCD1D9',
    borderWidth: 1,
    marginBottom: 25,
    paddingHorizontal: 15,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    fontSize: 18,
    textAlign: 'center',
  },
  submitButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 15,
    paddingHorizontal: 30,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
    minHeight: 52,
  },
  disabledButton: {
    backgroundColor: '#a9a9a9',
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  },
  feedbackError: {
    textAlign: 'center',
    color: '#D8000C',
    backgroundColor: '#FFD2D2',
    padding: 10,
    borderRadius: 5,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#D8000C',
  },
  loaderContainer: {
    alignItems: 'center',
    marginVertical: 20,
  },
  loaderText: {
    marginTop: 10,
    fontSize: 16,
    color: '#555',
  },
});

export default VerifyOtpScreen;
