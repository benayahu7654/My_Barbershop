// client/pages/LoginScreen.js
import { serverBaseUrl } from '../config/api';

import { useAuth } from '../context/AuthContext';
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Keyboard,
  SafeAreaView,
  ScrollView,
} from 'react-native';

//  Component Definition
const LoginScreen = ({ navigation }) => {
  const { login } = useAuth();
  // State Variable Definitions
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [isOtpInputVisible, setIsOtpInputVisible] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState('');

  // Helper Functions

  // Function to validate phone number
  const isValidPhoneNumber = (number) => {
    if (typeof number !== 'string' || !/^\d+$/.test(number)) {
      return false;
    }
    if (number.length !== 10) {
      return false;
    }
    if (number[0] !== '0') {
      return false;
    }
    if (number[1] !== '5') {
      return false;
    }
    return true;
  };

  // Function to validate OTP code format
  const isValidOtpCode = (code) => {
    return /^\d{4}$/.test(code);
  };

  // Event Handler Functions

  // Handles sending the OTP
  const handleSendOtp = async () => {
    Keyboard.dismiss();
    if (isLoading) return;

    if (!isValidPhoneNumber(phoneNumber)) {
      setFeedbackMessage(
        'מספר הטלפון אינו תקין. אנא הזן מספר בן 10 ספרות המתחיל ב-05.'
      );
      setIsOtpInputVisible(false);
      return;
    }

    setFeedbackMessage('');
    setIsLoading(true);

    try {
      //=====================================================================================

      console.log(`Sending OTP request to server for: ${phoneNumber}`);
      const response = await fetch(`${serverBaseUrl}/api/auth/request-otp`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ phoneNumber: phoneNumber }),
      });

      const data = await response.json();

      setIsLoading(false);

      if (response.ok && data.success) {
        setIsOtpInputVisible(true);
        setFeedbackMessage(
          data.message || `קוד אימות נשלח למספר: ${phoneNumber}. אנא המתן.`
        );
        console.log('Server response for OTP request:', data);
      } else {
        setFeedbackMessage(
          data.message || 'אירעה שגיאה בשליחת קוד האימות. נסה שוב.'
        );
        console.error('Server error for OTP request:', data);
      }
    } catch (error) {
      setIsLoading(false);
      console.error('Network error or other issue sending OTP request:', error);
      setFeedbackMessage(
        'שגיאת רשת או בעיה אחרת בשליחת הקוד. אנא בדוק חיבור לאינטרנט.'
      );
    }
  };

  // Handles verifying the OTP
  const handleVerifyOtp = async () => {
    Keyboard.dismiss();
    if (isLoading) return;

    console.log(
      'handleVerifyOtp Fired. OTP:',
      otpCode,
      'for Phone:',
      phoneNumber
    );
    if (!isValidOtpCode(otpCode)) {
      setFeedbackMessage('קוד אימות אינו תקין. אנא הזן 4 ספרות.');
      return;
    }

    setFeedbackMessage('');
    setIsLoading(true);

    try {
      //==============================================================================

      console.log(
        `Sending OTP verification request to server for: ${phoneNumber} with OTP: ${otpCode}`
      );
      const response = await fetch(`${serverBaseUrl}/api/auth/verify-otp`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          phoneNumber: phoneNumber,
          otpCode: otpCode,
          context: 'login',
        }),
      });

      const data = await response.json();
      setIsLoading(false);

      if (response.ok && data.success) {
        setFeedbackMessage(data.message || `התחברת בהצלחה עם ${phoneNumber}!`);
        console.log('Login successful from server. User data:', data.user);

        await login(data.user, data.token);

        setPhoneNumber('');
        setOtpCode('');
        setIsOtpInputVisible(false);

        navigation.replace('Home');
      } else {
        setFeedbackMessage(data.message || 'קוד האימות שגוי.');
        console.error('Server error for OTP verification', data);
      }
    } catch (error) {
      setIsLoading(false);
      console.error('Network error or other issue verifying OTP:', error);
      setFeedbackMessage(
        'שגיאת רשת או בעיה אחרת באימות הקוד. אנא בדוק חיבור לאינטרנט.'
      );
    }
  };

  // Handles navigation to the Sign Up screen (placeholder)
  const handleNavigateToSignUp = () => {
    Keyboard.dismiss();
    console.log('Navigate to Sign Up screen');

    if (navigation) {
      navigation.navigate('SignUp');
    } else {
      console.error('Navigation prop is undefined in LoginScreen');
      setFeedbackMessage('שגיאה בניווט, נסה שוב מאוחר יותר.');
    }
  };

  // JSX - UI Structure
  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.scrollViewContainer}>
        <View style={styles.container}>
          <Text style={styles.title}>התחברות באמצעות SMS </Text>

          {!isOtpInputVisible && !isLoading && (
            <View>
              <Text style={styles.label}>מספר פלאפון נייד (05X-XXXXXXX):</Text>
              <TextInput
                style={styles.input}
                placeholder="לדוגמה: 0501234567"
                value={phoneNumber}
                onChangeText={(text) => {
                  setPhoneNumber(text.replace(/[^0-9]/g, ''));
                  if (feedbackMessage) setFeedbackMessage('');
                }}
                keyboardType="numeric"
                editable={!isLoading}
                maxLength={10}
              />

              <Pressable
                style={({ pressed }) => [
                  styles.submitButton,
                  { opacity: pressed ? 0.8 : 1 },
                ]}
                onPress={handleSendOtp}
                disabled={isLoading}
              >
                {isLoading && !isOtpInputVisible ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text style={styles.submitButtonText}>קבל קוד אימות</Text>
                )}
              </Pressable>
            </View>
          )}

          {isOtpInputVisible && !isLoading && (
            <View style={styles.otpSection}>
              <Text style={styles.label}>
                הזן את הקוד שקיבלת (השרת מצפה ל-1234 כרגע):
              </Text>
              <TextInput
                style={styles.input}
                placeholder="קוד אימות (4 ספרות)"
                value={otpCode}
                onChangeText={(text) => {
                  setOtpCode(text.replace(/[^0-9]/g, ''));
                  if (feedbackMessage) setFeedbackMessage('');
                }}
                keyboardType="numeric"
                maxLength={4}
                editable={!isLoading}
              />

              <Pressable
                style={({ pressed }) => [
                  styles.submitButton,
                  { opacity: pressed ? 0.8 : 1 },
                ]}
                onPress={handleVerifyOtp}
                disabled={isLoading}
              >
                {isLoading && isOtpInputVisible ? (
                  <ActivityIndicator color="FFFFFF" size="small" />
                ) : (
                  <Text style={styles.submitButtonText}>אמת קוד והתחבר</Text>
                )}
              </Pressable>
            </View>
          )}

          {feedbackMessage ? (
            <Text
              style={[
                styles.feedback,
                feedbackMessage.includes('בהצלחה') ||
                feedbackMessage.includes('נשלח')
                  ? styles.feedbackSuccess
                  : styles.feedbackError,
              ]}
            >
              {feedbackMessage}
            </Text>
          ) : null}

          {!isLoading && (
            <TouchableOpacity
              onPress={handleNavigateToSignUp}
              style={styles.signUpButton}
            >
              <Text style={styles.signUpText}>
                עדיין אין לך חשבון? הירשם כאן
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}; // End of LoginScreen Component

// Styles
const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F0F4F7',
  },
  scrollViewContainer: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 25,
    // backgroundColor: '#F0F4F7',
  },
  title: {
    fontSize: 26,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 30,
    color: '#333',
  },
  label: {
    fontSize: 16,
    color: '#555',
    marginBottom: 8,
    textAlign: 'right',
  },
  input: {
    height: 50,
    borderColor: '#CCD1D9',
    borderWidth: 1,
    marginBottom: 20,
    paddingHorizontal: 15,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    fontSize: 16,
    textAlign: 'right',
  },
  otpSection: {
    marginTop: 15,
  },
  feedback: {
    textAlign: 'center',
    marginTop: 15,
    marginBottom: 15,
    fontSize: 15,
    padding: 10,
    borderRadius: 5,
  },
  feedbackSuccess: {
    color: '#155724',
    backgroundColor: '#D4EDDA',
    borderColor: '#C3E6CB',
    borderWidth: 1,
  },
  feedbackError: {
    color: '#721C24',
    backgroundColor: '#F8D7DA',
    borderColor: '#F5C6CB',
    borderWidth: 1,
  },
  signUpButton: {
    marginTop: 25,
    alignItems: 'center',
  },
  signUpText: {
    color: '#007AFF',
    fontSize: 16,
  },
  submitButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 12,
    paddingHorizontal: 30,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 10,
    elevation: 3,
    minHeight: 50,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

//  Export Statement
export default LoginScreen;
