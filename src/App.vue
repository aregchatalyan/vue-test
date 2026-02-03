<script setup lang="ts">
import { onMounted, reactive, ref, watch } from 'vue'
import { Delete, Plus } from '@element-plus/icons-vue'
import {
  ElButton,
  ElCard,
  ElForm,
  ElFormItem,
  ElInput,
  ElOption,
  ElSelect,
  ElSpace,
} from 'element-plus'
import 'element-plus/es/components/button/style/css'
import 'element-plus/es/components/card/style/css'
import 'element-plus/es/components/form/style/css'
import 'element-plus/es/components/form-item/style/css'
import 'element-plus/es/components/input/style/css'
import 'element-plus/es/components/option/style/css'
import 'element-plus/es/components/select/style/css'
import 'element-plus/es/components/space/style/css'
import { useAccountStore, type AccountType } from './stores/accountStore'

type FieldErrors = Partial<Record<'label' | 'type' | 'login' | 'password', string>>

type AccountFormRow = {
  id: string
  labelInput: string
  type: AccountType
  login: string
  password: string
}

const accountStore = useAccountStore()

const accountTypes: { label: string; value: AccountType }[] = [
  { label: 'LDAP', value: 'LDAP' },
  { label: 'Локальная', value: 'Локальная' },
]

const accountRows = ref<AccountFormRow[]>([])
const errors = reactive<Record<string, FieldErrors>>({})

const syncRows = () => {
  accountRows.value = accountStore.accounts.map((account) => ({
    id: account.id,
    labelInput: account.labels.map((item) => item.text).join(';'),
    type: account.type,
    login: account.login,
    password: account.password ?? '',
  }))
}

onMounted(() => {
  accountStore.loadFromStorage()
  syncRows()
})

watch(
  () => accountStore.accounts,
  () => syncRows(),
  { deep: true }
)

const parseLabels = (value: string) =>
  value
    .split(';')
    .map((item) => item.trim())
    .filter(Boolean)
    .map((text) => ({ text }))

const setErrors = (id: string, next: FieldErrors) => {
  errors[id] = next
}

const validateRow = (row: AccountFormRow) => {
  const rowErrors: FieldErrors = {}
  const labels = parseLabels(row.labelInput)

  if (labels.some((item) => item.text.length > 50)) {
    rowErrors.label = 'Каждая метка до 50 символов'
  }

  if (!row.type) {
    rowErrors.type = 'Укажите тип'
  }

  const login = row.login.trim()
  if (!login) {
    rowErrors.login = 'Логин обязателен'
  } else if (login.length > 100) {
    rowErrors.login = 'До 100 символов'
  }

  const password = row.password.trim()
  if (row.type === 'Локальная') {
    if (!password) {
      rowErrors.password = 'Пароль обязателен'
    } else if (password.length > 100) {
      rowErrors.password = 'До 100 символов'
    }
  }

  setErrors(row.id, rowErrors)

  return {
    isValid: Object.keys(rowErrors).length === 0,
    labels,
    login,
    password: row.type === 'LDAP' ? null : password,
  }
}

const commitRow = (row: AccountFormRow) => {
  const { isValid, labels, login, password } = validateRow(row)
  if (!isValid) return

  accountStore.updateAccount(row.id, {
    labels,
    type: row.type,
    login,
    password: row.type === 'LDAP' ? null : password,
  })
}

const handleTypeChange = (row: AccountFormRow, value: AccountType) => {
  row.type = value
  if (value === 'LDAP') {
    row.password = ''
  }
  commitRow(row)
}

const addAccount = () => {
  const created = accountStore.addAccount()
  setErrors(created.id, {})
  syncRows()
}

const removeAccount = (id: string) => {
  accountStore.removeAccount(id)
  delete errors[id]
  syncRows()
}
console.log(accountRows)
</script>

<template>
  <div class="page">
    <header class="page__header">
      <div>
        <h1 class="title">Учетные записи</h1>
        <p class="subtitle">Управление доступами в одной форме</p>
      </div>
      <el-button type="primary" :icon="Plus" @click="addAccount"> Добавить </el-button>
    </header>

    <section class="hint">
      <strong>Метка:</strong> необязательное поле, метки вводятся через символ
      <code>;</code>, каждая до 50 символов
    </section>

    <div v-if="accountRows.length === 0" class="empty">
      Пока нет учетных записей — добавьте первую с помощью кнопки «Добавить».
    </div>

    <el-space
      v-else
      class="account-list"
      direction="vertical"
      fill
      :size="16"
    >
      <el-card
        v-for="row in accountRows"
        :key="row.id"
        shadow="hover"
        class="account-card"
      >
        <div class="card-header">
          <div class="card-title">Учетная запись</div>
          <el-button
            type="danger"
            :icon="Delete"
            circle
            aria-label="Удалить учетную запись"
            @click="removeAccount(row.id)"
          />
        </div>

        <el-form label-position="top" class="account-form">
          <div class="grid">
            <el-form-item
              label="Метка"
              :error="errors[row.id]?.label"
              class="grid__item"
            >
              <el-input
                v-model="row.labelInput"
                placeholder="prod;team-a"
                clearable
                @blur="commitRow(row)"
              />
            </el-form-item>

            <el-form-item
              label="Тип записи"
              :error="errors[row.id]?.type"
              class="grid__item"
            >
              <el-select
                v-model="row.type"
                placeholder="Выберите тип"
                @change="(value: AccountType) => handleTypeChange(row, value)"
              >
                <el-option
                  v-for="option in accountTypes"
                  :key="option.value"
                  :label="option.label"
                  :value="option.value"
                />
              </el-select>
            </el-form-item>

            <el-form-item
              label="Логин"
              :error="errors[row.id]?.login"
              class="grid__item"
            >
              <el-input
                v-model="row.login"
                maxlength="100"
                placeholder="Введите логин"
                clearable
                show-word-limit
                @blur="commitRow(row)"
              />
            </el-form-item>

            <el-form-item
              v-if="row.type === 'Локальная'"
              label="Пароль"
              :error="errors[row.id]?.password"
              class="grid__item"
            >
              <el-input
                v-model="row.password"
                type="password"
                maxlength="100"
                show-password
                show-word-limit
                placeholder="Введите пароль"
                @blur="commitRow(row)"
              />
            </el-form-item>
          </div>
        </el-form>
      </el-card>
    </el-space>
  </div>
</template>
