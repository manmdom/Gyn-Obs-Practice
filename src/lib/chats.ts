import { db } from './db'

export interface ChatMsg { role: 'user' | 'assistant'; content: string; ts: number; mode?: string }
export interface Conversation {
  id?: number
  qid?: number | null
  title: string
  lang: 'ar' | 'en' | 'mix'
  createdAt: number
  updatedAt: number
  messages: ChatMsg[]
  saved?: boolean
}

export async function listChats(): Promise<Conversation[]> {
  const all = (await (await db()).getAll('chats')) as Conversation[]
  return all.sort((a, b) => b.updatedAt - a.updatedAt)
}
export async function chatsForQuestion(qid: number): Promise<Conversation[]> {
  return (await listChats()).filter(c => c.qid === qid)
}
export async function saveChat(c: Conversation): Promise<number> {
  const payload: any = { ...c, updatedAt: Date.now() }
  // an autoIncrement store rejects an object whose key path is present but undefined
  if (payload.id === undefined || payload.id === null) delete payload.id
  const id = await (await db()).put('chats', payload)
  return id as unknown as number
}
export async function getChat(id: number): Promise<Conversation | undefined> {
  return (await db()).get('chats', id) as Promise<Conversation | undefined>
}
export async function deleteChat(id: number): Promise<void> {
  await (await db()).delete('chats', id)
}
export async function renameChat(id: number, title: string): Promise<void> {
  const c = await getChat(id)
  if (c) { c.title = title; await saveChat(c) }
}
export async function clearChats(): Promise<void> {
  const d = await db()
  const keys = await d.getAllKeys('chats')
  await Promise.all(keys.map(k => d.delete('chats', k)))
}
