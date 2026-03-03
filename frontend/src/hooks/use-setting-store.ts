/* eslint-disable no-unused-vars */

// import data from '@/lib/data'
import { ClientSettings, SiteCurrency } from '@/types'
import { create } from 'zustand'

interface SettingState {
  setting: ClientSettings
  setSetting: (newSetting: ClientSettings) => void
  getCurrency: () => SiteCurrency
  setCurrency: (currency: string) => void
}

const useSettingStore = create<SettingState>((set, get) => ({
  setting: {
    // ...data.settings[0],
    // currency: data.settings[0].defaultCurrency,
  } as ClientSettings,
  setSetting: (newSetting: ClientSettings) => {
    set({
      setting: {
        ...newSetting,
        currency: newSetting.currency || get().setting.currency,
      },
    })
  },
  getCurrency: () => {
    return (
      get().setting.availableCurrencies.find(
        (c: any) => c.code === get().setting.currency
      )
      || get().setting.availableCurrencies[0]
    )
  },
  setCurrency: async (currency: string) => {
    set({ setting: { ...get().setting, currency } })
  },
}))

export default useSettingStore
