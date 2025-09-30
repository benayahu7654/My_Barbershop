// pages/UserDetailsScreen.js

import React, { useState, useCallback } from 'react';
import { View, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Text,
  useTheme,
  Card,
  Title,
  Paragraph,
  Button,
  List,
} from 'react-native-paper';
import { useFocusEffect, useRoute } from '@react-navigation/native';
import { format } from 'date-fns';
import Toast from 'react-native-toast-message';
import { useAuth } from '../context/AuthContext';
import { serverBaseUrl } from '../config/api';

const UserDetailsScreen = ({ navigation }) => {
  const { colors } = useTheme();
  const route = useRoute();
  const { userId } = route.params;
  const { token } = useAuth();

  const [userData, setUserData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      // Define the async function inside the effect
      const fetchUserDetails = async () => {
        setIsLoading(true);
        try {
          const response = await fetch(
            `${serverBaseUrl}/api/admin/users/${userId}`,
            {
              headers: { Authorization: `Bearer ${token}` },
            }
          );
          const data = await response.json();
          if (data.success) {
            setUserData(data.data);
          } else {
            throw new Error('Failed to fetch user details');
          }
        } catch (error) {
          Toast.show({ type: 'error', text1: 'Error', text2: error.message });
        } finally {
          setIsLoading(false);
        }
      };

      // Call the async function
      if (userId && token) {
        fetchUserDetails();
      }
    }, [userId, token])
  );

  const styles = createStyles(colors);

  if (isLoading) {
    return (
      <ActivityIndicator
        style={styles.loader}
        size="large"
        color={colors.primary}
      />
    );
  }

  if (!userData) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>User data not found.</Text>
      </View>
    );
  }

  const { user, appointments } = userData;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView>
        <Card style={styles.card}>
          <Card.Content>
            <Title
              style={styles.userName}
            >{`${user.firstName} ${user.lastName}`}</Title>
            <Paragraph style={styles.userInfo}>{user.phoneNumber}</Paragraph>
            <Paragraph style={styles.userInfo}>Role: {user.role}</Paragraph>
          </Card.Content>
        </Card>

        <Card style={styles.card}>
          <Card.Content style={styles.statsContainer}>
            <View style={styles.statBox}>
              <Title style={{ color: colors.text }}>
                {appointments.length}
              </Title>
              <Paragraph style={{ color: colors.placeholder }}>
                Total Appointments
              </Paragraph>
            </View>
            <View style={styles.statBox}>
              <Title style={{ color: colors.text }}>
                {user.cancellationCount || 0}
              </Title>
              <Paragraph style={{ color: colors.placeholder }}>
                Cancellations
              </Paragraph>
            </View>
          </Card.Content>
        </Card>

        <Button
          mode="contained"
          icon="pencil"
          style={styles.editButton}
          onPress={() => navigation.navigate('EditUser', { user: user })}
        >
          Edit Client Details
        </Button>

        <Title style={styles.listTitle}>Appointment History</Title>
        {appointments.length > 0 ? (
          appointments.map((app) => (
            <List.Item
              key={app._id}
              title={app.service?.name || 'Unknown Service'}
              description={`Date: ${format(
                new Date(app.startTime),
                'dd/MM/yy HH:mm'
              )} | Status: ${app.status}`}
              left={(props) => (
                <List.Icon
                  {...props}
                  icon="calendar-check"
                  color={colors.text}
                />
              )}
              style={styles.listItem}
              titleStyle={{ color: colors.text, textAlign: 'right' }}
              descriptionStyle={{
                color: colors.placeholder,
                textAlign: 'right',
              }}
            />
          ))
        ) : (
          <Text style={styles.noAppointments}>
            No appointment history to show.
          </Text>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const createStyles = (colors) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    card: { margin: 15, backgroundColor: colors.surface },
    userName: {
      fontSize: 24,
      fontWeight: 'bold',
      textAlign: 'center',
      color: colors.text,
    },
    userInfo: {
      fontSize: 16,
      textAlign: 'center',
      color: colors.placeholder,
      marginBottom: 4,
    },
    statsContainer: { flexDirection: 'row', justifyContent: 'space-around' },
    statBox: { alignItems: 'center' },
    editButton: { marginHorizontal: 15, marginBottom: 15 },
    listTitle: {
      paddingHorizontal: 15,
      marginTop: 10,
      marginBottom: 5,
      textAlign: 'right',
      color: colors.text,
    },
    listItem: {
      backgroundColor: colors.surface,
      marginHorizontal: 15,
      marginBottom: 5,
      borderRadius: 8,
    },
    noAppointments: {
      textAlign: 'center',
      marginTop: 20,
      color: colors.placeholder,
    },
  });

export default UserDetailsScreen;
