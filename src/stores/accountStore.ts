import { defineStore } from 'pinia'

export type AccountType = 'LDAP' | 'Локальная'

export interface AccountLabel {
  text: string
}

export interface AccountRecord {
  id: string
  labels: AccountLabel[]
  type: AccountType
  login: string
  password: string | null
}

const STORAGE_KEY = 'accounts'

const newId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`

const normalizeAccount = (raw: Partial<AccountRecord>): AccountRecord => ({
  id: raw.id ?? newId(),
  labels: Array.isArray(raw.labels)
    ? raw.labels
        .filter((item): item is AccountLabel => typeof item?.text === 'string')
        .map((item) => ({ text: item.text }))
    : [],
  type: raw.type === 'LDAP' ? 'LDAP' : 'Локальная',
  login: raw.login ?? '',
  password:
    raw.type === 'LDAP' ? null : typeof raw.password === 'string' ? raw.password : '',
})

export const useAccountStore = defineStore('accounts', {
  state: () => ({
    accounts: [] as AccountRecord[],
  }),
  actions: {
    addAccount() {
      const account: AccountRecord = {
        id: newId(),
        labels: [],
        type: 'Локальная',
        login: '',
        password: '',
      }
      this.accounts.push(account)
      this.persist()
      return account
    },
    updateAccount(id: string, payload: Partial<AccountRecord>) {
      const index = this.accounts.findIndex((item) => item.id === id)
      if (index === -1) return

      this.accounts[index] = normalizeAccount({
        ...this.accounts[index],
        ...payload,
      })
      this.persist()
    },
    removeAccount(id: string) {
      this.accounts = this.accounts.filter((item) => item.id !== id)
      this.persist()
    },
    loadFromStorage() {
      if (typeof localStorage === 'undefined') return
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return

      try {
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed)) {
          this.accounts = parsed.map((item) => normalizeAccount(item as AccountRecord))
        }
      } catch (error) {
        console.error('Не удалось загрузить учетные записи', error)
      }
    },
    persist() {
      if (typeof localStorage === 'undefined') return
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.accounts))
    },
  },
})
