import React, { useState, useMemo } from 'react';
import { StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { TextInput, Button, useTheme, Text } from 'react-native-paper';
import Toast from 'react-native-toast-message';
import { useAuth } from '../context/AuthContext';
import { serverBaseUrl } from '../config/api';

const AddUserScreen = ({ navigation }) => {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { token } = useAuth();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleAddUser = async () => {
    if (!firstName || !lastName || !phoneNumber) {
      Toast.show({
        type: 'error',
        text1: 'שגיאה',
        text2: 'יש למלא את כל השדות.',
      });
      return;
    }
    if (!/^(05)\d{8}$/.test(phoneNumber)) {
      Toast.show({
        type: 'error',
        text1: 'שגיאה',
        text2: 'מספר טלפון לא תקין.',
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch(`${serverBaseUrl}/api/admin/users`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          firstName,
          lastName,
          phoneNumber,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Failed to create user.');
      }

      Toast.show({
        type: 'success',
        text1: 'הצלחה',
        text2: `המשתמש ${firstName} ${lastName} נוצר בהצלחה!`,
      });
      navigation.goBack();
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'שגיאה ביצירת משתמש',
        text2: error.message,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['bottom', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <Text style={styles.title}>יצירת לקוח חדש</Text>
        <TextInput
          label="שם פרטי"
          value={firstName}
          onChangeText={setFirstName}
          style={styles.input}
          mode="outlined"
          autoCapitalize="words"
        />
        <TextInput
          label="שם משפחה"
          value={lastName}
          onChangeText={setLastName}
          style={styles.input}
          mode="outlined"
          autoCapitalize="words"
        />
        <TextInput
          label="מספר טלפון"
          value={phoneNumber}
          onChangeText={setPhoneNumber}
          style={styles.input}
          mode="outlined"
          keyboardType="phone-pad"
          maxLength={10}
        />
        <Button
          mode="contained"
          onPress={handleAddUser}
          loading={isSubmitting}
          disabled={isSubmitting}
          style={styles.button}
          labelStyle={styles.buttonLabel}
        >
          צור משתמש
        </Button>
      </ScrollView>
    </SafeAreaView>
  );
};

const createStyles = (colors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    scrollContainer: {
      padding: 20,
    },
    title: {
      fontSize: 26,
      fontFamily: 'Rubik-Bold',
      color: colors.text,
      textAlign: 'center',
      marginBottom: 30,
    },
    input: {
      marginBottom: 15,
      textAlign: 'right',
    },
    button: {
      marginTop: 20,
      paddingVertical: 8,
      borderRadius: 10,
    },
    buttonLabel: {
      fontSize: 16,
      fontFamily: 'Rubik-Bold',
    },
  });

export default AddUserScreen;
