import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AuthShell } from '../../src/features/AuthShell';
import { Button, Input, Muted, toast } from '../../src/ui';
import { authService } from '../../src/services/auth';
import { useAuth } from '../../src/store/auth';
import { errMsg } from '../../src/lib/utils';

export default function AdminLogin() {
  const router = useRouter();
  const setUser = useAuth((s) => s.setUser);
  const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [loading, setLoading] = useState(false);
  const submit = async () => {
    if (!email.trim() || !password) return toast.error('Enter your email and password');
    setLoading(true);
    try {
      const user = await authService.login(email, password);
      if (user.role !== 'admin' && user.role !== 'central_admin') {
        await authService.logout(); toast.error('This portal is for administrators only.'); return;
      }
      setUser(user); toast.success(`Welcome back, ${user.name}!`);
      router.replace(user.role === 'central_admin' ? '/central_admin/dashboard' : '/admin/dashboard');
    } catch (e) { toast.error(errMsg(e, 'Login failed')); } finally { setLoading(false); }
  };
  return (
    <AuthShell title="Admin portal" subtitle="School owners, proprietors and platform administrators">
      <Input label="Email address" keyboardType="email-address" autoCapitalize="none" value={email} onChangeText={setEmail} />
      <Input label="Password" secure value={password} onChangeText={setPassword} onSubmitEditing={submit} />
      <Pressable onPress={() => router.push('/auth/forgot')}><Text style={{ textAlign: 'right', fontWeight: '600' }}>Forgot password?</Text></Pressable>
      <Button full title="Sign in" onPress={submit} loading={loading} />
      <View style={{ alignItems: 'center', gap: 10, marginTop: 8 }}>
        <Pressable onPress={() => router.push({ pathname: '/auth/register', params: { role: 'admin' } })}><Muted>Register a school? <Text style={{ fontWeight: '700', color: '#000' }}>Start free trial</Text></Muted></Pressable>
        <Pressable onPress={() => router.replace('/auth/login')}><Muted>Teacher or parent? <Text style={{ fontWeight: '700', color: '#000' }}>Sign in here</Text></Muted></Pressable>
      </View>
    </AuthShell>
  );
}
