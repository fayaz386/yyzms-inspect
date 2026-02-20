import React, { useState } from 'react';
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    StyleSheet,
    ScrollView,
    Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons'; // Assuming expo vector icons are available

export default function RoomInspection({ authToken, user, onLogout }) {
    const [step, setStep] = useState('start'); // 'start' | 'inspection'
    const [roomNumber, setRoomNumber] = useState('');
    const [notes, setNotes] = useState('');
    const [photos, setPhotos] = useState([]); // Array of photo objects/uris (mocked for now)

    const handleStart = () => {
        if (!roomNumber.trim()) {
            Alert.alert('Error', 'Please enter a room number.');
            return;
        }
        setStep('inspection');
    };

    const handleTakePhoto = () => {
        Alert.alert('Info', 'Camera functionality to be implemented.');
        // In a real app, use expo-image-picker here
    };

    const handleUploadPhoto = () => {
        Alert.alert('Info', 'Upload functionality to be implemented.');
    };

    const handleSave = (exit = false) => {
        // Mock save logic
        console.log('Saving inspection for room:', roomNumber);
        console.log('Notes:', notes);

        Alert.alert('Success', 'Inspection saved!', [
            {
                text: 'OK',
                onPress: () => {
                    if (exit) {
                        // Reset and go back to start
                        setStep('start');
                        setRoomNumber('');
                        setNotes('');
                        setPhotos([]);
                    }
                },
            },
        ]);
    };

    if (step === 'start') {
        return (
            <View style={styles.container}>
                <View style={styles.headerRow}>
                    <View />
                    <TouchableOpacity onPress={onLogout}>
                        <Ionicons name="log-out-outline" size={24} color="#374151" />
                    </TouchableOpacity>
                </View>

                <View style={styles.centerContent}>
                    <View style={styles.iconContainer}>
                        <Ionicons name="business-outline" size={40} color="#1e3a8a" />
                    </View>

                    <Text style={styles.title}>Room Inspection</Text>
                    <Text style={styles.subtitle}>
                        Enter the room number to begin a new inspection.
                    </Text>

                    <View style={styles.card}>
                        <Text style={styles.label}>Room Number</Text>
                        <View style={styles.inputRow}>
                            <TextInput
                                style={styles.input}
                                placeholder="e.g. 101"
                                value={roomNumber}
                                onChangeText={setRoomNumber}
                                keyboardType="numeric"
                            />
                            <TouchableOpacity style={styles.startButton} onPress={handleStart}>
                                <Text style={styles.startButtonText}>Start</Text>
                                <Ionicons name="arrow-forward" size={18} color="#fff" style={{ marginLeft: 4 }} />
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </View>
        );
    }

    // Inspection Step
    return (
        <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 40 }}>
            <View style={styles.headerRow}>
                <TouchableOpacity onPress={() => setStep('start')} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={20} color="#374151" />
                    <Text style={styles.backText}>Back</Text>
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Room {roomNumber}</Text>
                <View style={{ width: 50 }} />
            </View>

            <Text style={styles.sectionTitle}>Photos</Text>
            <View style={styles.photoActions}>
                <TouchableOpacity style={styles.photoButton} onPress={handleTakePhoto}>
                    <Ionicons name="camera-outline" size={18} color="#fff" />
                    <Text style={styles.photoButtonText}>Take Photo</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.photoButton, styles.uploadButton]} onPress={handleUploadPhoto}>
                    <Ionicons name="image-outline" size={18} color="#374151" />
                    <Text style={[styles.photoButtonText, { color: '#374151' }]}>Upload</Text>
                </TouchableOpacity>
            </View>

            <View style={styles.photoArea}>
                <Ionicons name="images-outline" size={48} color="#9ca3af" />
                <Text style={styles.noPhotosText}>No photos added yet</Text>
            </View>


            <Text style={styles.sectionTitle}>General Room Notes</Text>
            <View style={styles.notesCard}>
                <TextInput
                    style={styles.textArea}
                    placeholder="Describe the condition of the room, work done, or any issues found..."
                    multiline
                    numberOfLines={4}
                    value={notes}
                    onChangeText={setNotes}
                    textAlignVertical="top"
                />
            </View>

            <TouchableOpacity style={styles.saveContinueButton} onPress={() => handleSave(false)}>
                <Ionicons name="save-outline" size={18} color="#374151" />
                <Text style={styles.saveContinueText}>Save, Update & Continue</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.saveExitButton} onPress={() => handleSave(true)}>
                <Text style={styles.saveExitText}>Save & Exit</Text>
                <Ionicons name="arrow-forward" size={18} color="#fff" style={{ marginLeft: 4 }} />
            </TouchableOpacity>

        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 16,
        backgroundColor: '#f9fafb',
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
        marginTop: 10,
    },
    centerContent: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: -60, // visual lift
    },
    iconContainer: {
        width: 80,
        height: 80,
        borderRadius: 16,
        backgroundColor: '#eff6ff',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 24,
    },
    title: {
        fontSize: 24,
        fontWeight: '700',
        color: '#111827',
        marginBottom: 8,
    },
    subtitle: {
        fontSize: 16,
        color: '#6b7280',
        marginBottom: 32,
        textAlign: 'center',
    },
    card: {
        width: '100%',
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 24,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        color: '#374151',
        marginBottom: 8,
    },
    inputRow: {
        flexDirection: 'row',
        gap: 12,
    },
    input: {
        flex: 1,
        borderWidth: 1,
        borderColor: '#d1d5db',
        borderRadius: 8,
        paddingHorizontal: 16,
        paddingVertical: 12,
        fontSize: 16,
    },
    startButton: {
        backgroundColor: '#1e3a8a',
        borderRadius: 8,
        paddingHorizontal: 24,
        justifyContent: 'center',
        alignItems: 'center',
        flexDirection: 'row',
    },
    startButtonText: {
        color: '#fff',
        fontWeight: '600',
        fontSize: 16,
    },

    // Inspection Styles
    backButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    backText: {
        fontSize: 16,
        color: '#374151',
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#111827',
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#111827',
        marginBottom: 12,
        marginTop: 8,
        textAlign: 'center',
    },
    photoActions: {
        flexDirection: 'row',
        justifyContent: 'center',
        gap: 12,
        marginBottom: 16,
    },
    photoButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: '#1e3a8a',
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 8,
    },
    uploadButton: {
        backgroundColor: '#fff',
        borderWidth: 1,
        borderColor: '#d1d5db',
    },
    photoButtonText: {
        color: '#fff',
        fontWeight: '600',
        fontSize: 14,
    },
    photoArea: {
        height: 150,
        borderWidth: 1,
        borderColor: '#d1d5db',
        borderStyle: 'dashed',
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#f9fafb',
        marginBottom: 24,
    },
    noPhotosText: {
        marginTop: 8,
        color: '#9ca3af',
        fontSize: 14,
    },
    notesCard: {
        backgroundColor: '#fff',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#e5e7eb',
        padding: 12,
        marginBottom: 24,
    },
    textArea: {
        height: 100,
        fontSize: 16,
        color: '#111827',
    },
    saveContinueButton: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 8,
        backgroundColor: '#fff',
        borderWidth: 1,
        borderColor: '#d1d5db',
        borderRadius: 8,
        paddingVertical: 14,
        marginBottom: 12,
    },
    saveContinueText: {
        color: '#374151',
        fontWeight: '600',
        fontSize: 16,
    },
    saveExitButton: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#1e3a8a',
        borderRadius: 8,
        paddingVertical: 14,
        marginBottom: 30,
    },
    saveExitText: {
        color: '#fff',
        fontWeight: '600',
        fontSize: 16,
    },
});
