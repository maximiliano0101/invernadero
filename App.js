import 'react-native-url-polyfill/auto';
import React, { useEffect, useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, FlatList, Alert,
  StyleSheet, SafeAreaView, StatusBar,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient('https://hffixframeusrhznrpix.supabase.co', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhmZml4ZnJhbWV1c3Joem5ycGl4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc0NDg3NTEsImV4cCI6MjExMzAyNDc1MX0.bcFVq_pAPSVPFZA62DaxDjfvvODHOJWrbedcBtEHvLw', {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

export default function App() {
  const [session, setSession] = useState(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

return session
  ? <Plantas usuario={session.user.user_metadata?.username || session.user.email} />
  : <Login />; }

/* ---------- LOGIN ---------- */
function Login() {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const entrar = async () => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) Alert.alert('Error', error.message);
  };
  const registrar = async () => {
    if (!username.trim()) return Alert.alert('Escribe un nombre de usuario para crear tu cuenta');
    const { error } = await supabase.auth.signUp({
      email, password,
      options: { data: { username: username.trim() } },
    });
    if (error) Alert.alert('Error', error.message);
    else Alert.alert('Listo', 'Cuenta creada. Ya puedes iniciar sesión.');
  };

  return (
    <SafeAreaView style={s.container}>
      <Text style={s.logo}>🌱</Text>
      <Text style={s.title}>Mi Invernadero</Text>
      <TextInput style={s.input} placeholderTextColor="#757575"
        placeholder="Nombre de usuario (solo para crear cuenta)" autoCapitalize="none"
        value={username} onChangeText={setUsername} />
      <TextInput style={s.input} placeholderTextColor="#757575" placeholder="Correo"
        autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={setEmail} />
      <TextInput style={s.input} placeholderTextColor="#757575" placeholder="Contraseña (mín. 6)"
        secureTextEntry value={password} onChangeText={setPassword} />
      <TouchableOpacity style={s.btn} onPress={entrar}>
        <Text style={s.btnText}>Iniciar sesión</Text>
      </TouchableOpacity>
      <TouchableOpacity style={[s.btn, s.btnAlt]} onPress={registrar}>
        <Text style={s.btnText}>Crear cuenta</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

/* ---------- CRUD ---------- */
function Plantas({ usuario }) {
  const vacio = { nombre: '', especie: '', cantidad: '', ubicacion: '' };
  const [lista, setLista] = useState([]);
  const [form, setForm] = useState(vacio);
  const [editId, setEditId] = useState(null);

  const cargar = async () => {                       // READ
    const { data, error } = await supabase
      .from('plantas').select('*').order('created_at', { ascending: false });
    if (error) Alert.alert('Error', error.message);
    else setLista(data);
  };
  useEffect(() => { cargar(); }, []);

  const guardar = async () => {
    if (!form.nombre.trim()) return Alert.alert('Falta el nombre de la planta');
    const registro = {
      nombre: form.nombre,
      especie: form.especie,
      cantidad: parseInt(form.cantidad) || 1,
      ubicacion: form.ubicacion,
    };
    const { error } = editId
      ? await supabase.from('plantas').update(registro).eq('id', editId)  // UPDATE
      : await supabase.from('plantas').insert(registro);                  // CREATE
    if (error) return Alert.alert('Error', error.message);
    setForm(vacio); setEditId(null); cargar();
  };

  const editar = (p) => {
    setEditId(p.id);
    setForm({ nombre: p.nombre, especie: p.especie || '',
      cantidad: String(p.cantidad ?? ''), ubicacion: p.ubicacion || '' });
  };

  const eliminar = (id) => {
    Alert.alert('Eliminar', '¿Seguro que quieres eliminar esta planta?', [
      { text: 'Cancelar' },
      { text: 'Eliminar', style: 'destructive', onPress: async () => {
          const { error } = await supabase.from('plantas').delete().eq('id', id); // DELETE
          if (error) Alert.alert('Error', error.message); else cargar();
      }},
    ]);
  };

  return (
    <SafeAreaView style={s.screen}>
      <View style={s.header}>
        <Text style={s.headerText}>🌿 {usuario}</Text>
        <TouchableOpacity onPress={() => supabase.auth.signOut()}>
          <Text style={s.salir}>Salir</Text>
        </TouchableOpacity>
      </View>

      <View style={s.card}>
        <TextInput style={s.input} placeholderTextColor="#757575" placeholder="Nombre" value={form.nombre}
        onChangeText={(t) => setForm({ ...form, nombre: t })} />
        <TextInput style={s.input} placeholderTextColor="#757575" placeholder
        ="Especie" value={form.especie}
          onChangeText={(t) => setForm({ ...form, especie: t })} />
        <TextInput style={s.input} placeholderTextColor="#757575" placeholder="Cantidad" keyboardType="numeric"
          value={form.cantidad} onChangeText={(t) => setForm({ ...form, cantidad: t })} />
        <TextInput style={s.input} placeholderTextColor="#757575" placeholder="Ubicación (ej. Sección A)" value={form.ubicacion}
          onChangeText={(t) => setForm({ ...form, ubicacion: t })} />
        <TouchableOpacity style={s.btn} onPress={guardar}>
          <Text style={s.btnText}>{editId ? 'Actualizar planta' : 'Agregar planta'}</Text>
        </TouchableOpacity>
        {editId && (
          <TouchableOpacity onPress={() => { setEditId(null); setForm(vacio); }}>
            <Text style={s.cancelar}>Cancelar edición</Text>
          </TouchableOpacity>
        )}
      </View>

      <FlatList
        data={lista}
        keyExtractor={(i) => i.id}
        ListEmptyComponent={<Text style={s.vacio}>Aún no hay plantas registradas</Text>}
        renderItem={({ item }) => (
          <View style={s.item}>
            <View style={{ flex: 1 }}>
              <Text style={s.itemTitle}>{item.nombre} (x{item.cantidad})</Text>
              <Text style={s.itemSub}>{item.especie} · {item.ubicacion}</Text>
            </View>
            <TouchableOpacity onPress={() => editar(item)}><Text style={s.accion}>✏️</Text></TouchableOpacity>
            <TouchableOpacity onPress={() => eliminar(item.id)}><Text style={s.accion}>🗑️</Text></TouchableOpacity>
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const verde = '#2e7d32';
const s = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: '#e8f5e9' },
  screen: { flex: 1, backgroundColor: '#e8f5e9', paddingTop: StatusBar.currentHeight || 0 },
  logo: { fontSize: 64, textAlign: 'center' },
  title: { fontSize: 28, fontWeight: 'bold', color: verde, textAlign: 'center', marginBottom: 20 },
  input: { backgroundColor: '#fff', color: '#000', borderRadius: 8, padding: 12, marginBottom: 10, borderWidth: 1, borderColor: '#c8e6c9' },
  btn: { backgroundColor: verde, padding: 14, borderRadius: 8, alignItems: 'center', marginBottom: 8 },
  btnAlt: { backgroundColor: '#66bb6a' },
  btnText: { color: '#fff', fontWeight: 'bold' },
  header: { flexDirection: 'row', justifyContent: 'space-between', padding: 14, backgroundColor: verde },
  headerText: { color: '#fff', fontWeight: 'bold' },
  salir: { color: '#fff', textDecorationLine: 'underline' },
  card: { padding: 14 },
  cancelar: { textAlign: 'center', color: verde, marginTop: 4 },
  item: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', marginHorizontal: 14, marginBottom: 8, padding: 12, borderRadius: 8 },
  itemTitle: { fontWeight: 'bold', fontSize: 16 },
  itemSub: { color: '#666' },
  accion: { fontSize: 22, marginLeft: 12 },
  vacio: { textAlign: 'center', color: '#666', marginTop: 20 },
});