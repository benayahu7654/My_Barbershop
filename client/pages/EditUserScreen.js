// pages/EditUserScreen.js
import React, { useState, useMemo } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { TextInput, Button, useTheme, Title } from 'react-native-paper';
import { useRoute, useNavigation } from '@react-navigation/native';
import Toast from 'react-native-toast-message';
import { useAuth } from '../context/AuthContext';
import { serverBaseUrl } from '../config/api';

const EditUserScreen = () => {
  const { colors } = useTheme();
  const route = useRoute();
  const navigation = useNavigation();
  const { user } = route.params;
  const { token } = useAuth();

  const [firstName, setFirstName] = useState(user.firstName);
  const [lastName, setLastName] = useState(user.lastName);
  const [phoneNumber, setPhoneNumber] = useState(user.phoneNumber);
  const [cancellationCount, setCancellationCount] = useState(
    String(user.cancellationCount || 0)
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSaveChanges = async () => {
    setIsSubmitting(true);
    try {
      const response = await fetch(
        `${serverBaseUrl}/api/admin/users/${user._id}`,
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

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Failed to update user.');
      }

      Toast.show({
        type: 'success',
        text1: 'Success',
        text2: 'User details updated.',
      });
      // Go back two screens: from Edit back to Details, then from Details back to the main List.
      navigation.pop(2);
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'Update Error',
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
        <Title style={styles.title}>Edit Client Details</Title>
        <TextInput
          label="First Name"
          value={firstName}
          onChangeText={setFirstName}
          style={styles.input}
          mode="outlined"
        />
        <TextInput
          label="Last Name"
          value={lastName}
          onChangeText={setLastName}
          style={styles.input}
          mode="outlined"
        />
        <TextInput
          label="Phone Number"
          value={phoneNumber}
          onChangeText={setPhoneNumber}
          style={styles.input}
          mode="outlined"
          keyboardType="phone-pad"
          maxLength={10}
        />
        <TextInput
          label="Cancellation Count"
          value={cancellationCount}
          onChangeText={setCancellationCount}
          style={styles.input}
          mode="outlined"
          keyboardType="numeric"
        />
        <Button
          mode="contained"
          onPress={handleSaveChanges}
          loading={isSubmitting}
          disabled={isSubmitting}
          style={styles.button}
        >
          Save Changes
        </Button>
      </ScrollView>
    </SafeAreaView>
  );
};

const createStyles = (colors) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    scrollContainer: { padding: 20 },
    title: { textAlign: 'center', marginBottom: 20, color: colors.text },
    input: { marginBottom: 15, textAlign: 'right' },
    button: { marginTop: 10, paddingVertical: 5 },
  });

export default EditUserScreen;
