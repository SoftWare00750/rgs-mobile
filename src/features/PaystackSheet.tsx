/**
 * Card capture via Paystack's hosted checkout inside a WebView (the web app uses the
 * Inline JS popup, which doesn't exist in React Native). The backend's /payments/initialize
 * returns an `authorizationUrl`; we load it and watch for the redirect that carries the
 * transaction reference, then the caller verifies it with /payments/verify.
 */
import { useRef, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, Text, View } from 'react-native';
import { WebView, WebViewNavigation } from 'react-native-webview';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Icon } from '../ui';

export function PaystackSheet({ url, reference, onDone, onCancel }: { url: string | null; reference: string; onDone: (ref: string) => void; onCancel: () => void }) {
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(true);
  const fired = useRef(false);

  const finish = (ref: string) => { if (fired.current) return; fired.current = true; onDone(ref); };
  const onNav = (nav: WebViewNavigation) => {
    const m = nav.url.match(/[?&](?:reference|trxref)=([^&#]+)/);
    if (m) finish(decodeURIComponent(m[1]));
    else if (/paystack\.com\/close|[?&]status=cancelled/i.test(nav.url)) onCancel();
  };

  return (
    <Modal visible={!!url} animationType="slide" onRequestClose={onCancel} onShow={() => { fired.current = false; setLoading(true); }}>
      <View style={{ flex: 1, backgroundColor: '#fff', paddingTop: insets.top }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', padding: 12, gap: 8 }}>
          <Pressable onPress={onCancel} hitSlop={10}><Icon name="x" size={22} /></Pressable>
          <Text style={{ fontWeight: '700', fontSize: 16, flex: 1 }}>Secure payment</Text>
        </View>
        {url ? <WebView source={{ uri: url }} onNavigationStateChange={onNav} onLoadEnd={() => setLoading(false)} style={{ flex: 1 }} /> : null}
        {loading && <View style={{ position: 'absolute', top: 120, left: 0, right: 0, alignItems: 'center' }}><ActivityIndicator /></View>}
        <View style={{ padding: 12, paddingBottom: 12 + insets.bottom, borderTopWidth: 1, borderColor: '#eee' }}>
          <Button full variant="outline" title="I've completed the payment" onPress={() => finish(reference)} />
        </View>
      </View>
    </Modal>
  );
}
