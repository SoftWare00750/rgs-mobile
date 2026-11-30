import { api } from '../lib/api';
import { Student } from '../lib/types';
import { networkFirst, clearByPrefix } from '../lib/cache';

interface BackendStudent {
  id: string; name: string; admission_number: string; class: string; parent_id?: string;
  date_of_birth?: string; gender?: 'Male' | 'Female'; guardian_name?: string; guardian_phone?: string;
  address?: string; photo_url?: string; created_at: string; _source?: 'sheets_fallback';
}

function map(s: BackendStudent): Student {
  return {
    $id: s.id, name: s.name, admissionNumber: s.admission_number, class: s.class,
    parentId: s.parent_id || '', dateOfBirth: s.date_of_birth, gender: s.gender,
    guardianName: s.guardian_name, guardianPhone: s.guardian_phone, address: s.address,
    photo: s.photo_url, createdAt: s.created_at,
    storageSource: s._source === 'sheets_fallback' ? 'sheets_fallback' : 'database',
  };
}

export type StudentInput = Partial<Omit<Student, '$id' | 'createdAt'>>;
const body = (d: StudentInput, withIds: boolean) => ({
  name: d.name, ...(withIds ? { admissionNumber: d.admissionNumber, parentId: d.parentId } : {}),
  class: d.class, dateOfBirth: d.dateOfBirth || undefined, gender: d.gender,
  guardianName: d.guardianName, guardianPhone: d.guardianPhone, address: d.address, photoUrl: d.photo,
});

export const studentsService = {
  async create(d: StudentInput): Promise<Student> {
    const r = await api.post<BackendStudent>('/students', body(d, true));
    await clearByPrefix('students:');
    return map(r);
  },
  async update(id: string, d: StudentInput): Promise<Student> {
    const r = await api.patch<BackendStudent>(`/students/${id}`, body(d, false));
    await clearByPrefix('students:');
    return map(r);
  },
  async remove(id: string) {
    await api.del(`/students/${id}`);
    await clearByPrefix('students:');
  },
  getAll: () => networkFirst('students:all', async () => (await api.get<BackendStudent[]>('/students')).map(map)),
  getByClass: (cls: string) =>
    networkFirst(`students:class:${cls}`, async () => (await api.get<BackendStudent[]>(`/students?class=${encodeURIComponent(cls)}`)).map(map)),
  getByParent: (pid: string) =>
    networkFirst(`students:parent:${pid}`, async () => (await api.get<BackendStudent[]>(`/students?parentId=${pid}`)).map(map)),
  async admissionExists(n: string): Promise<boolean> {
    return (await api.get<{ exists: boolean }>(`/students/check-admission/${encodeURIComponent(n)}`)).exists;
  },
};
