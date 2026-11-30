import { MoreMenu } from '../../../src/features/Account';
export default () => <MoreMenu items={[
  { icon: 'hard-drive', label: 'Storage', href: '/central_admin/storage' },
  { icon: 'settings', label: 'Platform Settings', href: '/central_admin/settings' },
]} />;
