import { RoleStack } from '../../src/features/RoleLayout';
export default function L() {
  return <RoleStack role="admin" titles={{ users: 'Manage Users', 'auth-codes': 'Auth Codes', classes: 'Classes', sessions: 'Sessions', settings: 'School Settings', guide: 'User Guide' }} />;
}
