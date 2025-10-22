// client/pages/TermsScreen.js

import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const TermsScreen = () => {
  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView style={styles.container}>
        <Text style={styles.paragraph}>תנאי שימוש</Text>
        <Text style={styles.paragraph}>
          ברוכים הבאים לאפליקציית My_Barbershop. השימוש באפליקציה כפוף לתנאים
          המפורטים להלן. אנא קרא/י אותם בעיון.
        </Text>
        <Text style={styles.heading}>1. כללי</Text>
        <Text style={styles.paragraph}></Text>
        <Text style={styles.heading}>2. קביעת תורים</Text>
        <Text style={styles.paragraph}>
          סעיף 2.1: קביעת תור דרך האפליקציה מהווה הסכמה להגיע בתאריך ובשעה
          שנקבעו. ביטול תור יתאפשר עד 24 שעות לפני מועד התור דרך האפליקציה.
        </Text>
        <Text style={styles.paragraph}>
          סעיף 2.2: אי הגעה לתור שנקבע ללא הודעה מוקדמת עלולה לגרור חיוב או
          חסימת האפשרות לקבוע תורים עתידיים.
        </Text>
        <Text style={styles.heading}>3. פרטיות</Text>
        <Text style={styles.paragraph}>
          אנו מתחייבים לשמור על פרטיות המשתמשים ולא להעביר מידע אישי לצדדים
          שלישיים, למעט כפי שנדרש לתפעול האפליקציה.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F0F4F7',
  },
  container: {
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  heading: {
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 15,
    marginBottom: 5,
    textAlign: 'right',
  },
  paragraph: {
    fontSize: 16,
    lineHeight: 24,
    textAlign: 'right',
    marginBottom: 10,
  },
});

export default TermsScreen;
