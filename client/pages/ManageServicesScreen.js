import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  FlatList,
  ActivityIndicator,
  Pressable,
  Modal,
  TextInput,
  Switch,
  Alert,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { useFocusEffect } from '@react-navigation/native';
import { serverBaseUrl } from '../config/api';

const ManageServicesScreen = () => {
  const { token } = useAuth();
  const [services, setServices] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalVisible, setIsModalVisible] = useState(false);

  //State for the form inside the modal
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
      Alert.alert('שגיאה', 'נכשל בטעינת השירותים.');
    } finally {
      setIsLoading(false);
    }
  };

  useFocusEffect(
    React.useCallback(() => {
      fetchServices();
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
      Alert.alert('שגיאה', 'שם, מחיר ומשך זמן הם שדות חובה.');
      return;
    }

    const isEditing = selectedService !== null;
    const url = isEditing
      ? `${serverBaseUrl}/api/admin/services/${selectedService._id}`
      : `${serverBaseUrl}/api/admin/services`;

    const method = isEditing ? 'PUT' : 'POST';

    const body = JSON.stringify({
      name,
      description,
      price: Number(price),
      durationInMinutes: Number(duration),
    });

    try {
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body,
      });
      const data = await response.json();
      if (data.success) {
        Alert.alert('הצלחה', `השירות ${isEditing ? 'עודכן' : 'נוצר'} בהצלחה!`);
        setIsModalVisible(false);
        fetchServices();
      } else {
        throw new Error(data.message);
      }
    } catch (error) {
      Alert.alert('שגיאה', error.message);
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
      Alert.alert('שגיאה', 'נכשל בשינוי סטטוס השירות.');
    }
  };

  const renderServiceItem = ({ item }) => (
    <View style={styles.itemContainer}>
      <View style={styles.itemDetails}>
        <Text style={styles.itemName}>{item.name}</Text>
        <Text style={styles.itemSubText}>
          {item.price}₪ | {item.durationInMinutes} דקות
        </Text>
      </View>
      <View style={styles.itemActions}>
        <Switch
          value={item.isActive}
          onValueChange={() => handleToggleStatus(item)}
        />
        <Pressable
          style={styles.editButton}
          onPress={() => openModalForEdit(item)}
        >
          <Text style={styles.editButtonText}>ערוך</Text>
        </Pressable>
      </View>
    </View>
  );
  if (isLoading) {
    return (
      <View style={styles.centerContent}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <FlatList
        data={services}
        renderItem={renderServiceItem}
        keyExtractor={(item) => item._id}
        ListHeaderComponent={
          <>
            <Text style={styles.title}>ניהול שירותים</Text>
            <Pressable style={styles.addButton} onPress={openModalForNew}>
              <Text style={styles.addButtonText}>+ הוסף שירות חדש</Text>
            </Pressable>
          </>
        }
      />

      <Modal
        visible={isModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setIsModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>
              {selectedService ? 'עריכת שירות' : 'הוספת שירות חדש'}
            </Text>
            <TextInput
              style={styles.input}
              placeholder="שם השירות"
              value={name}
              onChangeText={setName}
            />
            <TextInput
              style={styles.input}
              placeholder="תיאור (אופציונלי)"
              value={description}
              onChangeText={setDescription}
            />
            <TextInput
              style={styles.input}
              placeholder="מחיר (בשקלים)"
              value={price}
              onChangeText={setPrice}
              keyboardType="numeric"
            />
            <TextInput
              style={styles.input}
              placeholder="משך זמן (בדקות)"
              value={duration}
              onChangeText={setDuration}
              keyboardType="numeric"
            />
            <Pressable
              style={[styles.button, styles.saveButton]}
              onPress={handleSaveService}
            >
              <Text style={styles.buttonText}>שמור</Text>
            </Pressable>
            <Pressable
              style={[styles.button, styles.cancelButton]}
              onPress={() => setIsModalVisible(false)}
            >
              <Text style={styles.buttonText}>בטל</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F0F4F7' },
  centerContent: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  title: { fontSize: 28, fontWeight: 'bold', textAlign: 'center', margin: 20 },
  addButton: {
    backgroundColor: '#007AFF',
    padding: 15,
    borderRadius: 10,
    marginHorizontal: 20,
    marginBottom: 20,
    alignItems: 'center',
  },
  addButtonText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
  itemContainer: {
    backgroundColor: 'white',
    padding: 15,
    marginVertical: 8,
    marginHorizontal: 16,
    borderRadius: 10,
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
    elevation: 2,
  },
  itemDetails: { alignItems: 'flex-end' },
  itemName: { fontSize: 18, fontWeight: 'bold' },
  itemSubText: { fontSize: 14, color: 'gray', marginTop: 5 },
  itemActions: { flexDirection: 'row', alignItems: 'center' },
  editButton: {
    marginLeft: 15,
    backgroundColor: '#5E5CE6',
    paddingVertical: 5,
    paddingHorizontal: 15,
    borderRadius: 15,
  },
  editButtonText: { color: 'white', fontWeight: 'bold' },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 25,
    width: '90%',
    elevation: 5,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 20,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    padding: 12,
    marginBottom: 15,
    textAlign: 'right',
    fontSize: 16,
  },
  button: {
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 10,
  },
  saveButton: { backgroundColor: '#34C759' },
  cancelButton: { backgroundColor: '#FF3B30' },
  buttonText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
});

export default ManageServicesScreen;
