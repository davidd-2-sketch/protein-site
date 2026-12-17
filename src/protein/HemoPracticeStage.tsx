/*
  HemoPracticeStage.tsx — real hemoglobin (PDB 4HHB) for a Proteins practice card.
  Loaded only when such a card appears (it pulls in the Mol* viewer), so Practice stays
  light otherwise. The residue's name label appears only after answering, so it never gives
  the answer away before the student has looked.
*/
import { useEffect, useRef, useState } from 'react'
import OverlayLabels from '../lessons/OverlayLabels'
import type { PinLabel } from '../lessons/types'
import type { HemoVisual } from '../practice/protein'
import { ProteinViewer, type ViewState } from './ProteinViewer'
// Styles for the labels pinned to atoms (shared with the Proteins page).
import '../pages/ProteinPage.css'

const ALL = ['A', 'B', 'C', 'D']

function viewFor(v: HemoVisual): ViewState {
  const one = [v.chain ?? 'A']
  switch (v.view) {
    case 'tetramer':
      return { chains: ALL, style: 'cartoon', color: 'chain', hemes: true }
    case 'chain':
      return { chains: one, style: 'cartoon', color: 'rainbow', hemes: false }
    case 'secondary':
      return { chains: one, style: 'cartoon', color: 'secondary', hemes: false }
    case 'peptide':
      return { chains: [], style: 'cartoon', color: 'chain', hemes: false, detail: [{ chain: one[0], from: 1, to: 7 }] }
    case 'residue':
      return {
        chains: ALL,
        style: 'cartoon',
        color: 'chain',
        hemes: true,
        highlights: v.highlight ? [{ chain: v.highlight.chain, seq: v.highlight.seq }] : [],
        highlightStyle: v.highlight?.style ?? 'spacefill',
      }
  }
}

export default function HemoPracticeStage({ visual, revealed }: { visual: HemoVisual; revealed: boolean }) {
  const host = useRef<HTMLDivElement>(null)
  const [viewer, setViewer] = useState<ProteinViewer | null>(null)
  const [shownKey, setShownKey] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let disposed = false
    let v: ProteinViewer | null = null
    ;(async () => {
      try {
        v = await ProteinViewer.create(host.current!)
        if (disposed) return v.dispose()
        await v.load('/structures/4hhb.bcif')
        if (disposed) return
        setViewer(v)
      } catch {
        if (!disposed) setFailed(true)
      }
    })()
    return () => {
      disposed = true
      v?.dispose()
      setViewer(null)
    }
  }, [])

  const key = `${visual.view}:${visual.chain ?? ''}:${visual.highlight?.chain ?? ''}${visual.highlight?.seq ?? ''}`
  useEffect(() => {
    if (!viewer) return
    let cancelled = false
    ;(async () => {
      await viewer.setView(viewFor(visual))
      if (cancelled) return
      const h = visual.highlight
      if (h) viewer.focusResidues([{ chain: h.chain, seq: h.seq }], 12, 0)
      else if (visual.view === 'peptide') viewer.focusResidues([1, 2, 3, 4, 5, 6, 7].map((seq) => ({ chain: visual.chain ?? 'A', seq })), 2, 0)
      else viewer.resetCamera(0)
      setShownKey(key)
    })().catch(() => !cancelled && setFailed(true))
    return () => {
      cancelled = true
    }
    // `key` captures everything about `visual` that changes the picture.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewer, key])

  const h = visual.highlight
  const labels: PinLabel[] = revealed && h ? [{ text: h.label, at: { chain: h.chain, seq: h.seq, atom: 'CA' }, tone: 'accent' }] : []

  return (
    <div className="practice-canvas" ref={host}>
      {viewer && shownKey === key && <OverlayLabels key={`${key}:${revealed}`} viewer={viewer} labels={labels} lines={[]} />}
      {shownKey !== key && !failed && (
        <p className="practice-busy" role="status">
          Loading hemoglobin…
        </p>
      )}
      {failed && <p className="practice-busy">This 3D view couldn’t start in this browser.</p>}
    </div>
  )
}
