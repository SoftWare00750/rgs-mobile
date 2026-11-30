import { useEffect, useState } from 'react';
import { Button, Card, ImageField, Input, Muted, Screen, toast } from '../../src/ui';
import { schoolService } from '../../src/services/school';
import { authService } from '../../src/services/auth';
import { useAuth } from '../../src/store/auth';
import { errMsg } from '../../src/lib/utils';

export default function SchoolSettings() {
  const { user, setUser } = useAuth();
  const [f, setF] = useState({ name: '', address: '', motto: '', logo: '' });
  const [sig, setSig] = useState(user?.signatureUrl ?? '');
  const [saving, setSaving] = useState(false);
  useEffect(() => { schoolService.get().then((i) => i && setF({ name: i.name || '', address: i.address || '', motto: i.motto || '', logo: i.logo || '' })); }, []);
  const set = (k: keyof typeof f, v: string) => setF((x) => ({ ...x, [k]: v }));

  const save = async () => {
    if (!f.name.trim()) return toast.error('School name is required');
    setSaving(true);
    try {
      await schoolService.save({ name: f.name.trim(), address: f.address, motto: f.motto, logo: f.logo || undefined });
      if (user && sig && sig !== user.signatureUrl) { const u = await authService.updateUser(user.$id, { signatureDataUrl: sig }); setUser({ ...user, ...u }); }
      toast.success('Settings saved');
    } catch (e) { toast.error(errMsg(e, 'Failed to save settings')); } finally { setSaving(false); }
  };
  return (
    <Screen>
      <Muted>School information and the principal's signature appear on every result sheet PDF.</Muted>
      <Card style={{ gap: 14 }}>
        <Input label="School name" required value={f.name} onChangeText={(v) => set('name', v)} />
        <Input label="School address" value={f.address} onChangeText={(v) => set('address', v)} />
        <Input label="School motto" value={f.motto} onChangeText={(v) => set('motto', v)} />
        <ImageField label="School logo" png size={320} value={f.logo} onChange={(v) => set('logo', v)} hint="Resized to 320px automatically" />
        <ImageField label="Principal's signature" png size={500} value={sig} onChange={setSig} />
        <Button title="Save settings" icon="save" onPress={save} loading={saving} full />
      </Card>
    </Screen>
  );
}
