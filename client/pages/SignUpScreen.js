// client/pages/SignUpScreen.js
import { serverBaseUrl } from '../config/api';

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  Keyboard,
  ScrollView,
  SafeAreaView,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';

// Component Definition

const SignUpScreen = ({ navigation }) => {
  // State Variable Definitions
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState('');

  // Helper Functions (Validation)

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

  const validateForm = () => {
    if (!firstName.trim()) {
      setFeedbackMessage('שדה שם פרטי הוא חובה.');
      return false;
    }
    if (!lastName.trim()) {
      setFeedbackMessage('שדה שם משפחה הוא חובה.');
      return false;
    }
    if (!isValidPhoneNumber(phoneNumber)) {
      setFeedbackMessage(
        'מספר הטלפון שהוזן אינו תקין (נדרשות 10 ספרות, מתחיל ב-05).'
      );
      return false;
    }
    if (!termsAccepted) {
      setFeedbackMessage('חובה לאשר את תנאי השימוש כדי להמשיך.');
      return false;
    }
    setFeedbackMessage('');
    return true;
  };

  // Event Handler Functions

  const handleSignUp = async () => {
    Keyboard.dismiss();
    if (isLoading) return;

    if (!validateForm()) {
      return;
    }

    setIsLoading(true);
    setFeedbackMessage('');
    console.log(
      'Sign Up form validated successfully. Requesting OTP from server...'
    );

    try {
      //=========================================================================

      const response = await fetch(`${serverBaseUrl}/api/auth/request-otp`, {
        method: 'POST',
        headers: {
          'content-Type': 'application/json',
        },
        body: JSON.stringify({ phoneNumber: phoneNumber }),
      });

      const data = await response.json();
      setIsLoading(false);

      if (response.ok && data.success) {
        setFeedbackMessage(
          data.message ||
            `קוד אימות נשלח למספר ${phoneNumber}. אנא המתן לאימות.`
        );
        console.log(
          'Server sent OTP successfully. Navigating to OTP verification screen.',
          data
        );

        if (navigation) {
          navigation.navigate('VerifyOtpScreen', {
            phoneNumberToVerify: phoneNumber,
            context: 'signUpVerification',
            signUpDetails: {
              firstName,
              lastName,
              termsAccepted,
            },
          });
        }
      } else {
        setFeedbackMessage(
          data.message || 'אירעה שגיאה בשליחת קוד האימות. נסה שוב.'
        );
        console.error('Server error during OTP request for sign-up:', data);
      }
    } catch (error) {
      setIsLoading(false);
      console.error('Network error during OTP request for sign-up:', data);
      setFeedbackMessage('שגיאת רשת. אנא בדוק חיבור לאינטרנט ונסה שוב.');
    }
  };

  const handleNavigateToTerms = () => {
    if (navigation) {
      navigation.navigate('Terms');
    } else {
      console.log('Navigation object not available');
    }
  };

  // UI Structure
  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.scrollViewContainer}>
        <View style={styles.container}>
          <Text style={styles.title}> הרשמה </Text>
          {feedbackMessage ? (
            <Text style={[styles.feedback]}>{feedbackMessage}</Text>
          ) : null}

          <Text style={styles.label}>שם פרטי:</Text>
          <TextInput
            style={styles.input}
            placeholder="הקלד/י שם פרטי"
            value={firstName}
            onChangeText={setFirstName}
            editable={!isLoading}
          />

          <Text style={styles.label}>שם משפחה:</Text>
          <TextInput
            style={styles.input}
            placeholder="הקלד/י שם משפחה"
            value={lastName}
            onChangeText={setLastName}
            editable={!isLoading}
          />

          <Text style={styles.label}>מספר טלפון נייד:</Text>
          <TextInput
            style={styles.input}
            placeholder="לדוגמה: 0501234567"
            value={phoneNumber}
            onChangeText={(text) => setPhoneNumber(text.replace(/[^0-9]/g, ''))}
            keyboardType="numeric"
            editable={!isLoading}
            maxLength={10}
          />

          <View style={styles.termsContainer}>
            <TouchableOpacity
              style={styles.radioButton}
              onPress={() => setTermsAccepted(!termsAccepted)}
              disabled={isLoading}
            >
              {termsAccepted && <View style={styles.radioButtonIcon} />}
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleNavigateToTerms}
              disabled={isLoading}
            >
              <Text style={styles.termsText}>
                אני מאשר שקראתי והסכמתי ל
                <Text style={styles.linkText}>תנאי השימוש.</Text>
              </Text>
            </TouchableOpacity>
          </View>

          <Pressable
            style={({ pressed }) => [
              styles.submitButton,
              { opacity: pressed ? 0.7 : 1 },
            ]}
            onPress={handleSignUp}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <Text style={styles.submitButtonText}>הרשמה</Text>
            )}
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

// Styles
const styles = StyleSheet.create({
  input: {
    height: 50,
    borderColor: '#CCD1D9',
    borderWidth: 1,
    marginBottom: 15,
    paddingHorizontal: 15,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    fontSize: 16,
    textAlign: 'right',
  },
  termsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 20,
  },
  radioButton: {
    height: 24,
    width: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#007AFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioButtonIcon: {
    height: 12,
    width: 12,
    borderRadius: 6,
    backgroundColor: '#007AFF',
  },
  termsText: {
    marginLeft: 10,
    fontSize: 14,
    flexShrink: 1,
    color: '#333',
    textAlign: 'right',
  },
  linkText: {
    color: '#007AFF',
    textDecorationLine: 'underline',
  },
  safeArea: {
    flex: 1,
    backgroundColor: '#F0F4F7',
  },
  scrollViewContainer: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  container: {
    justifyContent: 'center',
    padding: 25,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 35,
    color: '#333',
  },
  label: {
    fontSize: 16,
    color: '#333',
    marginBottom: 8,
    textAlign: 'right',
  },
  submitButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 15,
    paddingHorizontal: 30,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
    elevation: 3,
    minHeight: 52,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  },
  feedback: {
    textAlign: 'center',
    marginVertical: 15,
    fontSize: 15,
    padding: 10,
    borderRadius: 5,
    // כאן תוכל להוסיף סגנונות הצלחה/שגיאה כמו שעשינו ב-LoginScreen
  },
});

export default SignUpScreen;
