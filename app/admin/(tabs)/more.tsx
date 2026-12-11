import { MoreMenu } from '../../../src/features/Account';
export default () => <MoreMenu items={[
  { icon: 'users', label: 'Manage Users', href: '/admin/users' },
  { icon: 'key', label: 'Auth Codes', href: '/admin/auth-codes' },
  { icon: 'book-open', label: 'Classes', href: '/admin/classes' },
  { icon: 'clipboard', label: 'Bills', href: '/admin/bills' },
  { icon: 'calendar', label: 'Sessions', href: '/admin/sessions' },
  { icon: 'settings', label: 'School Settings', href: '/admin/settings' },
  { icon: 'help-circle', label: 'User Guide', href: '/admin/guide' },
]} />;
