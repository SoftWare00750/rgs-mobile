import { RoleTabs } from '../../../src/features/RoleLayout';
export default function L() {
  return <RoleTabs role="parent" tabs={[
    { name: 'dashboard', title: 'Home', icon: 'home' }, { name: 'wards', title: 'My Wards', icon: 'users' },
    { name: 'results', title: 'Results', icon: 'file-text' }, { name: 'bills', title: 'Bills', icon: 'clipboard' }, { name: 'account', title: 'Account', icon: 'user' }]} />;
}
