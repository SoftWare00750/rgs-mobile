import { useEffect, useState } from 'react';
import { Switch, Text, View } from 'react-native';
import { Button, Card, Input, Muted, Screen, toast } from '../../src/ui';
import { centralAdminService } from '../../src/services/centralAdmin';
import { errMsg } from '../../src/lib/utils';

export default function PlatformSettings() {
  const [name, setName] = useState(''); const [email, setEmail] = useState(''); const [maint, setMaint] = useState(false);
  const [saving, setSaving] = useState(false);
  useEffect(() => { centralAdminService.getSettings().then((s: any) => { setName(String(s.platformName ?? '')); setEmail(String(s.supportEmail ?? '')); setMaint(!!s.maintenanceMode); }).catch(() => {}); }, []);
  const save = async () => {
    setSaving(true);
    try {
      await Promise.all([centralAdminService.setSetting('platformName', name), centralAdminService.setSetting('supportEmail', email), centralAdminService.setSetting('maintenanceMode', maint)]);
      toast.success('Settings saved');
    } catch (e) { toast.error(errMsg(e, 'Failed to save settings')); } finally { setSaving(false); }
  };
  return (
    <Screen>
      <Card style={{ gap: 14 }}>
        <Input label="Platform name" value={name} onChangeText={setName} />
        <Input label="Support email" keyboardType="email-address" autoCapitalize="none" value={email} onChangeText={setEmail} />
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flex: 1 }}><Text style={{ fontWeight: '600' }}>Maintenance mode</Text><Muted style={{ fontSize: 12 }}>Blocks school logins while on.</Muted></View>
          <Switch value={maint} onValueChange={setMaint} />
        </View>
        <Button title="Save settings" onPress={save} loading={saving} full />
      </Card>
    </Screen>
  );
}
