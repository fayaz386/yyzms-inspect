import React, { useState, useEffect } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';

// 🔧 UPDATE THIS if your server IP changes
const BASE_URL = "http://10.0.0.183:3000";

import RoomInspection from './components/RoomInspection';

export default function App() {
  const [authToken, setAuthToken] = useState(null);
  const [user, setUser] = useState(null);

  if (!authToken) {
    return (
      <SafeAreaView style={styles.container}>
        <LoginScreen
          onLogin={(token, userObj) => {
            setAuthToken(token);
            setUser(userObj);
          }}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.header}>Hotel Staff App</Text>
      <Text style={styles.subheader}>
        {user ? `Logged in as: ${user.username} (${user.role})` : ''}
      </Text>

      {/* <RoomsDebug authToken={authToken} /> */}
      <RoomInspection
        authToken={authToken}
        user={user}
        onLogout={() => {
          setAuthToken(null);
          setUser(null);
        }}
      />
    </SafeAreaView>
  );
}

// ---------------- LOGIN SCREEN ----------------

function LoginScreen({ onLogin }) {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const login = async () => {
    setError('');
    if (!username || !password) {
      setError('Enter username and password.');
      return;
    }

    try {
      setBusy(true);
      const res = await fetch(`${BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Login failed');
        return;
      }

      onLogin(data.token, data.user);
    } catch (e) {
      console.error('Login error', e);
      setError('Cannot reach server.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.card}>
      <Text style={styles.title}>Login</Text>

      <TextInput
        style={styles.input}
        placeholder="Username"
        autoCapitalize="none"
        value={username}
        onChangeText={setUsername}
      />

      <TextInput
        style={styles.input}
        placeholder="Password"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />

      <TouchableOpacity style={styles.button} onPress={login}>
        {busy ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>Login</Text>
        )}
      </TouchableOpacity>

      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

// ---------------- ROOMS DEBUG SCREEN ----------------

function RoomsDebug({ authToken }) {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadRooms = async () => {
    setError('');
    setLoading(true);
    try {
      const res = await fetch(`${BASE_URL}/rooms`, {
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(data.error || 'Error loading rooms');
        setRooms([]);
      } else if (!Array.isArray(data)) {
        setError('Rooms API did not return an array');
        setRooms([]);
      } else {
        setRooms(data);
      }
    } catch (e) {
      console.error('Rooms fetch error:', e);
      setError('Cannot reach server for /rooms');
      setRooms([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRooms();
  }, []);

  return (
    <View style={styles.debugBox}>
      <View style={styles.debugHeaderRow}>
        <Text style={styles.debugTitle}>Rooms Debug</Text>
        <TouchableOpacity onPress={loadRooms} style={styles.refreshButton}>
          <Text style={styles.refreshText}>Refresh</Text>
        </TouchableOpacity>
      </View>

      {loading && <ActivityIndicator style={{ marginTop: 10 }} />}

      {error ? <Text style={styles.error}>{error}</Text> : null}

      {!loading && !error && (
        <>
          <Text style={styles.infoText}>
            Rooms returned: {rooms.length}
          </Text>

          {rooms.length === 0 ? (
            <Text style={styles.infoText}>No rooms in response.</Text>
          ) : (
            <FlatList
              style={{ marginTop: 10, maxHeight: 350 }}
              data={rooms}
              keyExtractor={(item) => item.id.toString()}
              renderItem={({ item }) => (
                <View style={styles.roomRow}>
                  <Text style={styles.roomMain}>
                    #{item.room_number || '???'} – {item.current_status || '??'}
                  </Text>
                  <Text style={styles.roomSub}>
                    id:{item.id} · floor:{item.floor ?? '-'} · type:
                    {item.room_type || '-'}
                  </Text>
                </View>
              )}
            />
          )}
        </>
      )}
    </View>
  );
}

// ---------------- STYLES ----------------

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: '#f3f4f6' },

  header: { fontSize: 22, fontWeight: '700', marginBottom: 4 },
  subheader: { fontSize: 14, marginBottom: 12 },

  card: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  title: { fontSize: 20, fontWeight: '700', marginBottom: 12 },

  input: {
    backgroundColor: '#fff',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#d1d5db',
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 10,
  },
  button: {
    backgroundColor: '#2563eb',
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
  },
  buttonText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  error: { color: '#b91c1c', marginTop: 8 },

  logout: {
    marginTop: 12,
    backgroundColor: '#b91c1c',
    borderRadius: 8,
    paddingVertical: 10,
  },
  logoutText: {
    color: '#fff',
    textAlign: 'center',
    fontWeight: '700',
  },

  debugBox: {
    backgroundColor: '#fff',
    padding: 12,
    borderRadius: 10,
    marginTop: 8,
  },
  debugHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  debugTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  refreshButton: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: '#10b981',
  },
  refreshText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  infoText: {
    marginTop: 8,
    color: '#374151',
    fontSize: 14,
  },
  roomRow: {
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  roomMain: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
  },
  roomSub: {
    fontSize: 12,
    color: '#6b7280',
  },
});
