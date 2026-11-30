import { RoleTabs } from '../../../src/features/RoleLayout';
export default function L() {
  return <RoleTabs role="admin" tabs={[
    { name: 'dashboard', title: 'Dashboard', icon: 'home' }, { name: 'students', title: 'Students', icon: 'users' },
    { name: 'results', title: 'Results', icon: 'file-text' }, { name: 'more', title: 'More', icon: 'menu' }]} />;
}
