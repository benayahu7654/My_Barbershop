import React, { useState, useCallback } from 'react';
import { View, StyleSheet, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Button,
  Portal,
  Modal,
  TextInput,
  Switch,
  List,
  ActivityIndicator,
  Title,
} from 'react-native-paper';
import { useAuth } from '../context/AuthContext';
import { useFocusEffect } from '@react-navigation/native';
import { serverBaseUrl } from '../config/api';
import Toast from 'react-native-toast-message';

// --- Colors (Hardcoded for simplicity) ---
const colors = {
  primary: '#BB86FC',
  background: '#121212',
  surface: '#1E1E1E',
  text: '#FFFFFF',
  placeholder: 'rgba(255, 255, 255, 0.7)',
};

const ManageServicesScreen = () => {
  const { token } = useAuth();
  const [services, setServices] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalVisible, setIsModalVisible] = useState(false);

  // State for the form inside the modal
  const [selectedService, setSelectedService] = useState(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [duration, setDuration] = useState('');

  const fetchServices = async () => {
    setIsLoading(true);
    try {
      const response = await fetch(`${serverBaseUrl}/api/admin/services`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (data.success) {
        setServices(data.data);
      } else {
        throw new Error(data.message);
      }
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'שגיאה',
        text2: 'נכשל בטעינת השירותים.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      if (token) fetchServices();
    }, [token])
  );

  const openModalForNew = () => {
    setSelectedService(null);
    setName('');
    setDescription('');
    setPrice('');
    setDuration('');
    setIsModalVisible(true);
  };

  const openModalForEdit = (service) => {
    setSelectedService(service);
    setName(service.name);
    setDescription(service.description);
    setPrice(service.price.toString());
    setDuration(service.durationInMinutes.toString());
    setIsModalVisible(true);
  };

  const handleSaveService = async () => {
    if (!name || !price || !duration) {
      Toast.show({
        type: 'error',
        text1: 'שגיאה',
        text2: 'שם, מחיר ומשך זמן הם שדות חובה.',
      });
      return;
    }

    const isEditing = selectedService !== null;
    const url = isEditing
      ? `${serverBaseUrl}/api/admin/services/${selectedService._id}`
      : `${serverBaseUrl}/api/admin/services`;
    const method = isEditing ? 'PUT' : 'POST';

    try {
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name,
          description,
          price: Number(price),
          durationInMinutes: Number(duration),
        }),
      });
      const data = await response.json();
      if (data.success) {
        Toast.show({
          type: 'success',
          text1: 'הצלחה',
          text2: `השירות ${isEditing ? 'עודכן' : 'נוצר'} בהצלחה!`,
        });
        setIsModalVisible(false);
        fetchServices();
      } else {
        throw new Error(data.message);
      }
    } catch (error) {
      Toast.show({ type: 'error', text1: 'שגיאה', text2: error.message });
    }
  };

  const handleToggleStatus = async (service) => {
    try {
      const response = await fetch(
        `${serverBaseUrl}/api/admin/services/${service._id}/toggle-status`,
        {
          method: 'PUT',
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const data = await response.json();
      if (data.success) {
        fetchServices();
      } else {
        throw new Error(data.message);
      }
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'שגיאה',
        text2: 'נכשל בשינוי סטטוס השירות.',
      });
    }
  };

  if (isLoading) {
    return (
      <ActivityIndicator
        animating={true}
        size="large"
        style={{
          flex: 1,
          justifyContent: 'center',
          backgroundColor: colors.background,
        }}
      />
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <Button
        icon="plus"
        mode="contained"
        style={styles.addButton}
        onPress={openModalForNew}
      >
        הוסף שירות חדש
      </Button>
      <FlatList
        data={services}
        keyExtractor={(item) => item._id}
        renderItem={({ item }) => (
          <List.Item
            title={item.name}
            description={`${item.price}₪ | ${item.durationInMinutes} דקות`}
            titleStyle={{ textAlign: 'right', color: colors.text }}
            descriptionStyle={{ textAlign: 'right', color: colors.placeholder }}
            left={() => (
              <Switch
                value={item.isActive}
                onValueChange={() => handleToggleStatus(item)}
              />
            )}
            right={() => (
              <Button onPress={() => openModalForEdit(item)}>ערוך</Button>
            )}
          />
        )}
      />

      <Portal>
        <Modal
          visible={isModalVisible}
          onDismiss={() => setIsModalVisible(false)}
          contentContainerStyle={styles.modalContainer}
        >
          <Title style={styles.modalTitle}>
            {selectedService ? 'עריכת שירות' : 'הוספת שירות חדש'}
          </Title>
          <TextInput
            label="שם השירות"
            value={name}
            onChangeText={setName}
            style={styles.input}
          />
          <TextInput
            label="תיאור (אופציונלי)"
            value={description}
            onChangeText={setDescription}
            style={styles.input}
          />
          <TextInput
            label="מחיר (בשקלים)"
            value={price}
            onChangeText={setPrice}
            keyboardType="numeric"
            style={styles.input}
          />
          <TextInput
            label="משך זמן (בדקות)"
            value={duration}
            onChangeText={setDuration}
            keyboardType="numeric"
            style={styles.input}
          />
          <Button
            mode="contained"
            onPress={handleSaveService}
            style={styles.button}
          >
            שמור
          </Button>
          <Button
            onPress={() => setIsModalVisible(false)}
            style={styles.button}
          >
            בטל
          </Button>
        </Modal>
      </Portal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  addButton: { margin: 16 },
  modalContainer: {
    backgroundColor: colors.surface,
    padding: 20,
    margin: 20,
    borderRadius: 8,
  },
  modalTitle: { textAlign: 'center', marginBottom: 20, color: colors.text },
  input: {
    backgroundColor: colors.background,
    marginBottom: 15,
    textAlign: 'right',
  },
  button: { marginTop: 10 },
});

export default ManageServicesScreen;
