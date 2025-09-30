// pages/EditUserScreen.js

import React, { useState, useMemo } from 'react';
import { View, StyleSheet, ScrollView, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  TextInput,
  Button,
  useTheme,
  Title,
  RadioButton,
  Text,
} from 'react-native-paper';
import { useRoute, useNavigation } from '@react-navigation/native';
import Toast from 'react-native-toast-message';
import { useAuth } from '../context/AuthContext';
import { serverBaseUrl } from '../config/api';

const EditUserScreen = () => {
  const { colors } = useTheme();
  const route = useRoute();
  const navigation = useNavigation();
  const { user: initialUser } = route.params;
  const { token } = useAuth();

  const [firstName, setFirstName] = useState(initialUser.firstName);
  const [lastName, setLastName] = useState(initialUser.lastName);
  const [phoneNumber, setPhoneNumber] = useState(initialUser.phoneNumber);
  const [cancellationCount, setCancellationCount] = useState(
    String(initialUser.cancellationCount || 0)
  );
  const [role, setRole] = useState(initialUser.role);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSaveChanges = async () => {
    setIsSubmitting(true);
    try {
      // API call to update user details
      const detailsResponse = await fetch(
        `${serverBaseUrl}/api/admin/users/${initialUser._id}`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            firstName,
            lastName,
            phoneNumber,
            cancellationCount: Number(cancellationCount),
          }),
        }
      );
      const detailsData = await detailsResponse.json();
      if (!detailsResponse.ok)
        throw new Error(detailsData.message || 'Failed to update details.');

      // API call to update role, only if it has changed
      if (role !== initialUser.role) {
        const roleResponse = await fetch(
          `${serverBaseUrl}/api/admin/users/${initialUser._id}/role`,
          {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ role }),
          }
        );
        const roleData = await roleResponse.json();
        if (!roleResponse.ok)
          throw new Error(roleData.message || 'Failed to update role.');
      }

      Toast.show({
        type: 'success',
        text1: 'הצלחה',
        text2: 'פרטי המשתמש עודכנו.',
      });
      navigation.pop(2); // Go back two screens to the main list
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

  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <Title style={styles.title}>עריכת פרטי לקוח</Title>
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
        <TextInput
          label="מספר טלפון"
          value={phoneNumber}
          onChangeText={setPhoneNumber}
          style={styles.input}
          mode="outlined"
          keyboardType="phone-pad"
          maxLength={10}
        />
        <TextInput
          label="ספירת ביטולים"
          value={cancellationCount}
          onChangeText={setCancellationCount}
          style={styles.input}
          mode="outlined"
          keyboardType="numeric"
        />

        <Title style={styles.roleTitle}>עריכת תפקיד</Title>
        <RadioButton.Group onValueChange={setRole} value={role}>
          <View style={styles.radioContainer}>
            <View style={styles.radioItem}>
              <Text style={styles.radioLabel}>לקוח</Text>
              <RadioButton value="client" />
            </View>
            <View style={styles.radioItem}>
              <Text style={styles.radioLabel}>ספר</Text>
              <RadioButton value="barber" />
            </View>
            <View style={styles.radioItem}>
              <Text style={styles.radioLabel}>מנהל</Text>
              <RadioButton value="admin" />
            </View>
          </View>
        </RadioButton.Group>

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
    title: { textAlign: 'center', color: colors.text },
    input: { marginBottom: 15, marginTop: 10, textAlign: 'right' },
    button: { marginTop: 20, paddingVertical: 5 },
    roleTitle: { textAlign: 'right', marginTop: 20, fontSize: 18 },
    radioContainer: {
      flexDirection: 'row-reverse',
      justifyContent: 'space-around',
      marginTop: 10,
    },
    radioItem: { flexDirection: 'row', alignItems: 'center' },
    radioLabel: { color: colors.text, fontSize: 16 },
  });

export default EditUserScreen;
