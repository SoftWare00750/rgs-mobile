import { useState } from 'react';
import { Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Badge, Button, Card, ImageField, Input, Muted, PageHeader, Row, Screen, Icon, IconName, toast, roleTone } from '../ui';
import { useAuth } from '../store/auth';
import { authService } from '../services/auth';
import { ROLE_LABELS, colors } from '../theme';
import { errMsg } from '../lib/utils';

export async function signOut(router: ReturnType<typeof useRouter>) {
  await authService.logout();
  useAuth.getState().setUser(null);
  toast.success('Signed out');
  router.replace('/');
}

/** Profile: name, phone and (for teachers/admins) the signature printed on result sheets. */
export function ProfileScreen({ withSignature }: { withSignature: boolean }) {
  const router = useRouter();
  const { user, setUser } = useAuth();
  const [name, setName] = useState(user?.name ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [sig, setSig] = useState(user?.signatureUrl ?? '');
  const [saving, setSaving] = useState(false);
  if (!user) return null;

  const save = async () => {
    if (!name.trim()) return toast.error('Name is required');
    setSaving(true);
    try {
      const u = await authService.updateUser(user.$id, { name: name.trim(), phone, signatureDataUrl: sig && sig !== user.signatureUrl ? sig : undefined });
      setUser({ ...user, ...u }); toast.success('Profile updated');
    } catch (e) { toast.error(errMsg(e, 'Failed to update profile')); }
    finally { setSaving(false); }
  };
  return (
    <Screen>
      <PageHeader title="My Profile" />
      <Card>
        <Text style={{ fontWeight: '700', fontSize: 16 }}>{user.email}</Text>
        <View style={{ marginTop: 4 }}><Badge text={ROLE_LABELS[user.role || ''] || user.role || ''} tone={roleTone(user.role)} /></View>
      </Card>
      <Card style={{ gap: 14 }}>
        <Input label="Full name" required value={name} onChangeText={setName} />
        <Input label="Phone number" keyboardType="phone-pad" value={phone} onChangeText={setPhone} />
        {withSignature && <ImageField label="Signature" png size={500} value={sig} onChange={setSig} hint="Appears on result sheets you create. Use a clear image of your handwritten signature." />}
        <Button title="Save changes" onPress={save} loading={saving} full />
      </Card>
      <Button variant="outline" icon="log-out" title="Sign out" onPress={() => signOut(router)} full />
    </Screen>
  );
}

export interface MenuItem { icon: IconName; label: string; href: string }
/** The "More" tab: secondary screens + account actions. */
export function MoreMenu({ items }: { items: MenuItem[] }) {
  const router = useRouter();
  const user = useAuth((s) => s.user);
  return (
    <Screen>
      <Card>
        <Text style={{ fontWeight: '700', fontSize: 16 }}>{user?.name}</Text>
        <Muted>{user?.email}</Muted>
        <View style={{ marginTop: 6 }}><Badge text={ROLE_LABELS[user?.role || ''] || ''} tone={roleTone(user?.role)} /></View>
      </Card>
      <Card style={{ paddingVertical: 4 }}>
        {items.map((it, i) => (
          <Row key={it.href} last={i === items.length - 1} onPress={() => router.push(it.href as any)}>
            <Icon name={it.icon} size={18} /><Text style={{ flex: 1, fontSize: 15, fontWeight: '500' }}>{it.label}</Text>
            <Icon name="chevron-right" size={16} color={colors.muted} />
          </Row>
        ))}
      </Card>
      <Button variant="outline" icon="log-out" title="Sign out" onPress={() => signOut(router)} full />
    </Screen>
  );
}
