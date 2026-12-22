import { store } from '../store.js'

export async function getSummary() {
  return store.getSummary()
}

export async function listActivity() {
  return store.listActivity()
}
