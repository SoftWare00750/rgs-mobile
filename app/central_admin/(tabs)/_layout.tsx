import { RoleTabs } from '../../../src/features/RoleLayout';
export default function L() {
  return <RoleTabs role="central_admin" tabs={[
    { name: 'dashboard', title: 'Overview', icon: 'home' }, { name: 'schools', title: 'Schools', icon: 'briefcase' },
    { name: 'users', title: 'Users', icon: 'users' }, { name: 'more', title: 'More', icon: 'menu' }]} />;
}
