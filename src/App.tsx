import { useState, useEffect, useCallback } from 'react'
import MainLayout from './components/MainLayout'
import PetWindow from './components/PetWindow'
import SettingsPage from './components/SettingsPage'
import BirthdayDanmaku from './components/BirthdayDanmaku'
import CeremonyOverlay from './components/CeremonyOverlay'

type Page = 'main' | 'settings'

export default function App() {
  const [page, setPage] = useState<Page>('main')
  const isPetMode = window.location.hash === '#/pet-window'

  // Listen for pet state requests from main process
  useEffect(() => {
    if (window.electronAPI?.petWindow) {
      window.electronAPI.petWindow.onStateRequest(() => {
        // Pet state will be read directly from store by PetWindow
      })
    }
  }, [])

  const handleTogglePetMode = useCallback(() => {
    window.electronAPI?.petWindow.toggle()
  }, [])

  // Pet window mode - render simplified pet view
  if (isPetMode) {
    return <PetWindow />
  }

  // Settings page
  if (page === 'settings') {
    return (
      <>
        <BirthdayDanmaku />
        <CeremonyOverlay />
        <SettingsPage
          onBack={() => setPage('main')}
          onTogglePetMode={handleTogglePetMode}
        />
      </>
    )
  }

  // Main layout
  return (
    <>
      <BirthdayDanmaku />
      <CeremonyOverlay />
      <MainLayout
        onOpenSettings={() => setPage('settings')}
        onTogglePetMode={handleTogglePetMode}
      />
    </>
  )
}
