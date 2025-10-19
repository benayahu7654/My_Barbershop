// client/pages/EditMyProfileScreen.js
import React, { useState, useMemo } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { TextInput, Button, useTheme, Title } from 'react-native-paper';
import Toast from 'react-native-toast-message';
import { useAuth } from '../context/AuthContext';
import { serverBaseUrl } from '../config/api';

const EditMyProfileScreen = ({ navigation }) => {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { user, token, login } = useAuth();

  const [firstName, setFirstName] = useState(user?.firstName || '');
  const [lastName, setLastName] = useState(user?.lastName || '');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSaveChanges = async () => {
    if (!firstName.trim() || !lastName.trim()) {
      Toast.show({
        type: 'error',
        text1: 'שגיאה',
        text2: 'יש למלא את כל השדות.',
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch(`${serverBaseUrl}/api/users/me`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ firstName, lastName }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'העדכון נכשל');
      }

      const updatedUser = {
        ...user,
        firstName: data.data.firstName,
        lastName: data.data.lastName,
      };
      await login(updatedUser, token);

      Toast.show({
        type: 'success',
        text1: 'הצלחה',
        text2: 'הפרטים עודכנו בהצלחה!',
      });
      navigation.goBack();
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'שגיאה בעדכון',
        text2: error.message,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['bottom', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <Title style={styles.title}>עריכת הפרופיל שלי</Title>
        <TextInput
          label="שם פרטי"
          value={firstName}
          onChangeText={setFirstName}
          style={styles.input}
          mode="outlined"
        />
        <TextInput
          label="שם משפחה"
          value={lastName}
          onChangeText={setLastName}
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
      </ScrollView>
    </SafeAreaView>
  );
};

const createStyles = (colors) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    scrollContainer: { padding: 20 },
    title: {
      textAlign: 'center',
      color: colors.text,
      marginBottom: 20,
      fontFamily: 'Rubik-Bold',
      fontSize: 24,
    },
    input: { marginBottom: 15, textAlign: 'right' },
    button: { marginTop: 20, paddingVertical: 5 },
  });

export default EditMyProfileScreen;
