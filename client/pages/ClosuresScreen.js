// pages/ClosuresScreen.js

import React, { useState, useMemo, useCallback } from 'react';
import { View, StyleSheet, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Calendar } from 'react-native-calendars';
import { Button, Text, useTheme, Title } from 'react-native-paper';
import { useFocusEffect } from '@react-navigation/native';
import { format, startOfDay } from 'date-fns';
import Toast from 'react-native-toast-message';
import { useAuth } from '../context/AuthContext';
import { serverBaseUrl } from '../config/api';

const ClosuresScreen = () => {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { token } = useAuth();

  const [closures, setClosures] = useState([]);
  const [selectedDate, setSelectedDate] = useState(
    format(new Date(), 'yyyy-MM-dd')
  );
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useFocusEffect(
    useCallback(() => {
      const fetchClosures = async () => {
        setIsLoading(true);
        try {
          const response = await fetch(`${serverBaseUrl}/api/closures`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          const data = await response.json();
          if (data.success) {
            setClosures(
              data.data.map((c) => format(new Date(c.date), 'yyyy-MM-dd'))
            );
          } else {
            throw new Error('Failed to fetch closed days.');
          }
        } catch (error) {
          Toast.show({ type: 'error', text1: 'שגיאה', text2: error.message });
        } finally {
          setIsLoading(false);
        }
      };

      if (token) {
        fetchClosures();
      }
    }, [token])
  );

  const markedDates = useMemo(() => {
    const marks = {};
    closures.forEach((dateStr) => {
      // The fix is here: removed disableTouchEvent: true
      marks[dateStr] = { selected: true, selectedColor: colors.notification };
    });

    // Highlight the currently selected day distinctly
    marks[selectedDate] = {
      ...marks[selectedDate], // Keep the red color if it's a closed day
      selected: true,
      selectedColor: marks[selectedDate] ? colors.notification : colors.primary,
    };
    return marks;
  }, [closures, selectedDate, colors]);

  const isSelectedDateClosed = closures.includes(selectedDate);

  const handleToggleClosure = async () => {
    setIsSubmitting(true);
    const url = `${serverBaseUrl}/api/admin/closures`;
    const method = isSelectedDateClosed ? 'DELETE' : 'POST';

    // Ensure we send a consistent date format (start of day UTC)
    const dateToSend = selectedDate;
    try {
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ date: dateToSend }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Operation failed');

      Toast.show({
        type: 'success',
        text1: 'הצלחה',
        text2: isSelectedDateClosed
          ? 'היום נפתח לקביעת תורים'
          : 'היום נסגר לקביעת תורים',
      });

      if (isSelectedDateClosed) {
        setClosures((prev) => prev.filter((d) => d !== selectedDate));
      } else {
        setClosures((prev) => [...prev, selectedDate]);
      }
    } catch (error) {
      Toast.show({ type: 'error', text1: 'שגיאה', text2: error.message });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return <ActivityIndicator style={styles.loader} size="large" />;
  }

  return (
    <SafeAreaView style={styles.container}>
      <Title style={styles.title}>ניהול ימי חופשה</Title>
      <Calendar
        onDayPress={(day) => setSelectedDate(day.dateString)}
        markedDates={markedDates}
        theme={{
          calendarBackground: colors.surface,
          dayTextColor: colors.text,
          textDisabledColor: '#555',
          monthTextColor: colors.text,
          arrowColor: colors.primary,
          todayTextColor: colors.accent,
        }}
        style={styles.calendar}
      />
      <View style={styles.actionContainer}>
        <Text style={styles.selectedDateText}>
          תאריך נבחר: {format(new Date(selectedDate), 'dd/MM/yyyy')}
        </Text>
        <Button
          mode="contained"
          onPress={handleToggleClosure}
          loading={isSubmitting}
          disabled={isSubmitting}
          buttonColor={isSelectedDateClosed ? '#4CAF50' : colors.notification}
          style={styles.button}
        >
          {isSelectedDateClosed ? 'פתח את היום מחדש' : 'סגור את היום'}
        </Button>
      </View>
    </SafeAreaView>
  );
};

const createStyles = (colors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    loader: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
    },
    title: {
      textAlign: 'center',
      fontSize: 24,
      marginVertical: 20,
      color: colors.text,
    },
    calendar: {
      marginHorizontal: 15,
      borderRadius: 8,
      elevation: 4,
    },
    actionContainer: {
      padding: 20,
      alignItems: 'center',
      marginTop: 10,
    },
    selectedDateText: {
      fontSize: 18,
      color: colors.text,
      marginBottom: 20,
    },
    button: {
      width: '80%',
      paddingVertical: 5,
    },
  });

export default ClosuresScreen;
