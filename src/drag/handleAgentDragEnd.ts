import type { Dispatch, SetStateAction } from 'react'
import type { DragEndEvent } from '@dnd-kit/core'
import { arrayMove } from '@dnd-kit/sortable'
import type { DragPayload } from '../types'

type SetIds = Dispatch<SetStateAction<string[]>>

export const handleAgentDragEnd = (
  event: DragEndEvent,
  ctx: {
    setSelectedProfile: (id: string) => void
    setSelectedSkills: SetIds
    setSelectedLayers: SetIds
  },
) => {
  const { active, over } = event
  if (!over) return

  const activeData = active.data.current as DragPayload | undefined
  const overData = over.data.current as DragPayload | undefined
  if (!activeData) return

  if (activeData.type === 'library-profile') {
    if (over.id === 'drop-profile' || overData?.type === 'drop-profile') {
      ctx.setSelectedProfile(activeData.profileId)
    }
    return
  }

  if (activeData.type === 'library-skill') {
    const overSkillId = overData?.type === 'sort-skill' ? overData.skillId : null
    const inSkillsZone =
      over.id === 'drop-skills' || overData?.type === 'drop-skills' || overSkillId !== null

    if (inSkillsZone) {
      ctx.setSelectedSkills((prev) => {
        if (prev.includes(activeData.skillId)) return prev
        if (overSkillId) {
          const idx = prev.indexOf(overSkillId)
          const next = [...prev]
          next.splice(idx >= 0 ? idx : next.length, 0, activeData.skillId)
          return next
        }
        return [...prev, activeData.skillId]
      })
    }
    return
  }

  if (activeData.type === 'library-layer') {
    const overLayerId = overData?.type === 'sort-layer' ? overData.layerId : null
    const inLayersZone =
      over.id === 'drop-layers' || overData?.type === 'drop-layers' || overLayerId !== null

    if (inLayersZone) {
      ctx.setSelectedLayers((prev) => {
        if (prev.includes(activeData.layerId)) return prev
        if (overLayerId) {
          const idx = prev.indexOf(overLayerId)
          const next = [...prev]
          next.splice(idx >= 0 ? idx : next.length, 0, activeData.layerId)
          return next
        }
        return [...prev, activeData.layerId]
      })
    }
    return
  }

  if (activeData.type === 'sort-skill' && overData?.type === 'sort-skill') {
    ctx.setSelectedSkills((prev) => {
      const oldI = prev.indexOf(activeData.skillId)
      const newI = prev.indexOf(overData.skillId)
      if (oldI < 0 || newI < 0 || oldI === newI) return prev
      return arrayMove(prev, oldI, newI)
    })
    return
  }

  if (activeData.type === 'sort-layer' && overData?.type === 'sort-layer') {
    ctx.setSelectedLayers((prev) => {
      const oldI = prev.indexOf(activeData.layerId)
      const newI = prev.indexOf(overData.layerId)
      if (oldI < 0 || newI < 0 || oldI === newI) return prev
      return arrayMove(prev, oldI, newI)
    })
  }
};
