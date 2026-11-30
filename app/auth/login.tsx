import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AuthShell } from '../../src/features/AuthShell';
import { Button, Input, Muted, toast } from '../../src/ui';
import { authService } from '../../src/services/auth';
import { useAuth } from '../../src/store/auth';
import { errMsg } from '../../src/lib/utils';

export default function Login() {
  const router = useRouter();
  const setUser = useAuth((s) => s.setUser);
  const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!email.trim() || !password) return toast.error('Enter your email and password');
    setLoading(true);
    try {
      const user = await authService.login(email, password);
      if (user.role === 'admin' || user.role === 'central_admin') {
        await authService.logout();
        toast.error('Admins must sign in through the Admin portal.');
        router.replace('/auth/admin'); return;
      }
      setUser(user); toast.success(`Welcome back, ${user.name}!`);
      router.replace(`/${user.role}/dashboard` as any);
    } catch (e) { toast.error(errMsg(e, 'Login failed')); } finally { setLoading(false); }
  };
  return (
    <AuthShell title="Sign in" subtitle="Teacher & parent portal">
      <Input label="Email address" placeholder="you@school.edu.ng" keyboardType="email-address" autoCapitalize="none" autoComplete="email" value={email} onChangeText={setEmail} />
      <Input label="Password" secure placeholder="Enter your password" autoComplete="password" value={password} onChangeText={setPassword} onSubmitEditing={submit} />
      <Pressable onPress={() => router.push('/auth/forgot')}><Text style={{ textAlign: 'right', fontWeight: '600' }}>Forgot password?</Text></Pressable>
      <Button full title="Sign in" onPress={submit} loading={loading} />
      <View style={{ alignItems: 'center', gap: 10, marginTop: 8 }}>
        <Pressable onPress={() => router.push('/auth/register')}><Muted>No account? <Text style={{ fontWeight: '700', color: '#000' }}>Create one</Text></Muted></Pressable>
        <Pressable onPress={() => router.replace('/auth/admin')}><Muted>Admin / School Owner? <Text style={{ fontWeight: '700', color: '#000' }}>Admin portal</Text></Muted></Pressable>
      </View>
    </AuthShell>
  );
}
