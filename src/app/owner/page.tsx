'use client'

//==============================================================================================
//  1) DESCRIPTION
//    Page — /owner: nextjs-shared <OwnerPage> with Logging, Cache, Session Storage and
//    Quiz Export tabs.
//==============================================================================================

import OwnerPage from 'nextjs-shared/OwnerPage'
import OwnerTableLogging from 'nextjs-shared/OwnerTableLogging'
import OwnerTableCache from 'nextjs-shared/OwnerTableCache'
import OwnerTableSessionStorage from 'nextjs-shared/OwnerTableSessionStorage'
import QuizExport from '@/src/ui/owner/quizExport/QuizExport'

export default function Page() {
  return (
    <OwnerPage
      tabs={[
        { label: 'Logging', content: <OwnerTableLogging /> },
        { label: 'Cache', content: <OwnerTableCache /> },
        { label: 'Session Storage', content: <OwnerTableSessionStorage /> },
        { label: 'Quiz Export', content: <QuizExport /> },
      ]}
    />
  )
}
