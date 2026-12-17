/*
  AcidLabels.tsx — HTML labels pinned to the acids 3D view: formulas under each molecule,
  + and − charges, and an "H⁺" tag on the hydrogen that leaves.
*/
import { useEffect, useRef, useState } from 'react'
import type { AcidLabel, AcidScene } from './AcidScene'
import '../amino/AminoLabels.css'
import './AcidLabels.css'

export default function AcidLabels({ scene, version }: { scene: AcidScene; version: unknown }) {
  const [labels, setLabels] = useState<AcidLabel[]>([])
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
          className={l.kind === 'name' ? 'ab-name' : l.kind === 'hplus' ? 'ab-hplus' : `aa-label is-${l.kind}`}
        >
          {l.text}
        </div>
      ))}
    </div>
  )
}
