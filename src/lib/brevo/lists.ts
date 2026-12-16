import { brevoFetch } from './client';

export interface BrevoListOption {
  id: number;
  name: string;
}

export async function getBrevoLists(): Promise<BrevoListOption[]> {
  const res = await brevoFetch('/contacts/lists?limit=50&sort=desc');
  const json = (await res.json()) as { lists: { id: number; name: string }[] };
  return json.lists.map((list) => ({ id: list.id, name: list.name }));
}
