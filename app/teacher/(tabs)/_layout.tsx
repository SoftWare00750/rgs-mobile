import { RoleTabs } from '../../../src/features/RoleLayout';
export default function L() {
  return <RoleTabs role="teacher" tabs={[
    { name: 'dashboard', title: 'Home', icon: 'home' }, { name: 'students', title: 'Students', icon: 'users' },
    { name: 'results', title: 'Results', icon: 'file-text' }, { name: 'classes', title: 'Classes', icon: 'book-open' },
    { name: 'bills', title: 'Bills', icon: 'clipboard' },
    { name: 'profile', title: 'Profile', icon: 'user' }]} />;
}
