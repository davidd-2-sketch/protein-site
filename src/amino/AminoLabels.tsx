/*
  AminoLabels.tsx — HTML labels pinned to the amino-acid 3D view: + and − charges, element
  symbols, R/S on the α-carbon, and names for the backbone parts. Used by the Amino acids page
  and by Practice.
*/
import { useEffect, useRef, useState } from 'react'
import type { AminoLabel, AminoScene } from './AminoScene'
import './AminoLabels.css'

export default function AminoLabels({ scene, version }: { scene: AminoScene; version: unknown }) {
  const [labels, setLabels] = useState<AminoLabel[]>([])
  const refs = useRef(new Map<string, HTMLDivElement>())
  const sig = useRef('')
  useEffect(() => {
    const place = () => {
      const list = scene.labels()
      const s = list.map((l) => `${l.key}:${l.text}`).join('|')
      if (s !== sig.current) {
        sig.current = s
        setLabels(list)
      }
      for (const l of list) {
        const el = refs.current.get(l.key)
        if (!el) continue
        const q = scene.stage.project(l.pos)
        el.style.visibility = q.behind ? 'hidden' : 'visible'
        el.style.transform = `translate(${q.x}px, ${q.y}px) translate(-50%, -50%)`
      }
    }
    place()
    return scene.stage.onAfterRender(place)
  }, [scene, version])
  // New labels are positioned on the next frame, so ask for one.
  useEffect(() => scene.stage.requestRender(), [scene, labels])
  return (
    <div className="overlay" aria-hidden="true">
      {labels.map((l) => (
        <div
          key={l.key}
          ref={(el) => {
            if (el) refs.current.set(l.key, el)
            else refs.current.delete(l.key)
          }}
          className={`aa-label is-${l.kind}`}
        >
          {l.text}
        </div>
      ))}
    </div>
  )
}
