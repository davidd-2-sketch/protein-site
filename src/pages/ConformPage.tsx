/*
  ConformPage.tsx — Conformations: Newman projections, butane's energy curve, the cyclohexane
  chair, the ring flip, and axial vs equatorial substituents.

  Part 1 (this version): six lessons. The 3D view (ConformScene) turns a C–C bond or flips the
  ring; beside it, a live Newman projection and energy graph follow the model. Students turn
  the bond with a dial and flip the ring themselves.
  Energies: textbook strain increments (src/conform/energy.ts); tested in tests/conform.test.ts.
*/
import { useEffect, useMemo, useRef, useState } from 'react'
import TopicLayout, { Legend, Toggle, ToolButton } from '../components/TopicLayout'
import LessonPanel from '../lessons/LessonPanel'
import { lessonPeek } from '../lessons/peek'
import { useStoredState } from '../lessons/progress'
import type { Depth } from '../lessons/types'
import { useLessons } from '../lessons/useLessons'
import { ConformScene, type ConformView, type Sub } from '../conform/ConformScene'
import { conformationName, torsionEnergy } from '../conform/energy'
import EnergyPlot from '../conform/EnergyPlot'
import { CONFORM_LESSONS, type ConformLessonView } from '../conform/lessons'
import NewmanDrawing, { type NewmanGroup } from '../conform/NewmanDrawing'
import { groupName } from '../stereo/fischer'
import './ConformPage.css'

const COVER: ConformLessonView = { scene: { kind: 'ring', subs: [{ at: 0, face: 'up', group: 'CH3' }], flipped: true } }

/** "Methylcyclohexane", "trans-1,4-dimethylcyclohexane", … from the substituents. */
function ringName(subs: Sub[]) {
  if (!subs.length) return 'Cyclohexane'
  const word: Record<string, string> = { CH3: 'methyl', tBu: 'tert-butyl', OH: 'hydroxy', Cl: 'chloro', Br: 'bromo', Et: 'ethyl', iPr: 'isopropyl' }
  if (subs.length === 1) return `${word[subs[0].group][0].toUpperCase()}${word[subs[0].group].slice(1)}cyclohexane`
  const [a, b] = subs
  const pos = `1,${Math.abs(b.at - a.at) + 1}`
  const same = a.group === b.group
  return `${a.face === b.face ? 'cis' : 'trans'}-${pos}-${same ? `di${word[a.group]}` : `${word[a.group]}-${word[b.group]}`}cyclohexane`
}

const chainName = (v: ConformView) => (v.kind === 'chain' ? (v.chain === 'butane' ? 'Butane (looking down C2–C3)' : 'Ethane') : ringName(v.subs))

export default function ConformPage() {
  const [depth, setDepth] = useStoredState<Depth>('ps.depth', 'standard')
  const L = useLessons(CONFORM_LESSONS, 'conform')
  const [spin, setSpin] = useState(false)
  const lv: ConformLessonView = L.step ? (L.revealed && L.step.revealView ? L.step.revealView : L.step.view) : COVER
  const stepKey = L.lesson ? `${L.lesson.id}:${L.stepIndex}` : 'cover'

  // What the student changed in this step (the dial angle, or a flip), reset for each step.
  const [own, setOwn] = useState<{ key: string; phi?: number; flipped?: boolean }>({ key: stepKey })
  const mine = own.key === stepKey ? own : { key: stepKey }
  if (mine !== own) setOwn(mine)

  const scene0 = lv.scene
  const view: ConformView = useMemo(() => {
    if (scene0.kind === 'chain') return mine.phi !== undefined ? { ...scene0, phi: mine.phi, sweep: false } : scene0
    return mine.flipped !== undefined ? { ...scene0, flipped: mine.flipped } : scene0
  }, [scene0, mine.phi, mine.flipped])

  /* ---------- 3D ---------- */
  const hostRef = useRef<HTMLDivElement>(null)
  const [scene, setScene] = useState<ConformScene | null>(null)
  useEffect(() => {
    const sc = new ConformScene(hostRef.current!)
    setScene(sc)
    return () => {
      sc.dispose()
      setScene(null)
    }
  }, [])
  useEffect(() => scene?.setView(view), [scene, view])
  useEffect(() => scene?.stage.setAutoRotate(spin), [scene, spin])

  // The Newman card and energy graph follow the model as it turns.
  const [live, setLive] = useState<{ phi: number; front: NewmanGroup[]; back: NewmanGroup[] } | null>(null)
  useEffect(() => {
    if (!scene) return
    let last = ''
    const read = () => {
      const nm = scene.newman(groupName)
      if (!nm) {
        if (last !== 'none') setLive(null)
        last = 'none'
        return
      }
      const phi = scene.dihedral
      const sig = `${phi.toFixed(1)}`
      if (sig === last) return
      last = sig
      setLive({ phi, front: nm.front, back: nm.back })
    }
    read()
    return scene.stage.onAfterRender(read)
  }, [scene])

  /* ---------- the student's controls ---------- */
  const isChain = view.kind === 'chain'
  const chain = view.kind === 'chain' ? view.chain : 'ethane'
  const phiNow = live?.phi ?? (view.kind === 'chain' ? view.phi : 0)
  const turnTo = (phi: number) => {
    setOwn({ key: stepKey, phi })
    if (L.step?.task) L.report({ phi })
  }
  const flipped = view.kind === 'ring' ? view.flipped : false
  const flip = () => {
    setOwn({ key: stepKey, flipped: !flipped })
    if (L.step?.task) L.report({ flipped: true })
  }
  const name = isChain ? conformationName(chain, phiNow) : null

  const snaps =
    chain === 'butane'
      ? [
          ['Anti', 180],
          ['Gauche', 60],
          ['Eclipsed', 120],
          ['Fully eclipsed', 0],
        ]
      : [
          ['Staggered', 60],
          ['Eclipsed', 0],
        ]

  const control = lv.dial && isChain ? (
    <div className="conf-dial" role="group" aria-label="Turn the bond">
      <label className="conf-dial-row">
        <span className="conf-dial-label">
          Turn <span className="conf-num">{Math.round(phiNow)}°</span>
          {name && <span className="conf-dial-name"> · {name}</span>}
          <span className="conf-num"> · {torsionEnergy(chain, phiNow).toFixed(1)} kJ/mol</span>
        </span>
        <input type="range" min={0} max={359} step={1} value={Math.round(phiNow)} onChange={(e) => turnTo(Number(e.target.value))} aria-label="Dihedral angle" />
      </label>
      <div className="conf-snaps">
        {snaps.map(([label, phi]) => (
          <button key={label} className="btn btn-sm btn-quiet" onClick={() => turnTo(phi as number)}>
            {label}
          </button>
        ))}
      </div>
    </div>
  ) : lv.flipButton && !isChain ? (
    <div className="conf-flip">
      <button className="btn btn-sm btn-primary" onClick={flip}>
        Flip the ring
      </button>
    </div>
  ) : undefined

  const panel = (
    <LessonPanel
      listTitle="Learn conformations"
      listBlurb="Six short lessons: Newman projections, butane, the cyclohexane chair, the ring flip, and axial vs equatorial substituents."
      lessons={L.lessons}
      lesson={L.lesson}
      stepIndex={L.stepIndex}
      depth={depth}
      taskStatus={L.taskStatus}
      completed={L.completed}
      onDepth={setDepth}
      onOpen={L.open}
      onStep={L.goTo}
      onExit={L.exit}
      onQuizDone={L.onQuizDone}
    />
  )

  const ringColored = view.kind === 'ring' && view.color
  const diaxial = view.kind === 'ring' && view.diaxial && view.subs.length > 0

  return (
    <TopicLayout
      className={`conform-page ${control ? 'has-conf-control' : ''}`}
      panel={panel}
      label={{ kind: 'illustrative', name: chainName(view), source: 'ideal geometry; energies from textbook strain values' }}
      options={
        <>
          <Toggle label="Spin" on={spin} onChange={setSpin} />
          <ToolButton onClick={() => scene?.resetView()}>Reset view</ToolButton>
        </>
      }
      control={control}
      legend={
        ringColored || diaxial ? (
          <Legend
            items={[
              ...(ringColored ? [{ label: 'H that started axial', color: '#6fe3ff' }, { label: 'H that started equatorial', color: '#ffd27a' }] : []),
              ...(diaxial ? [{ label: '1,3-diaxial contact', color: '#ff9db1' }] : []),
            ]}
          />
        ) : undefined
      }
      peek={lessonPeek(L, 'Conformations', L.goTo)}
    >
      <div ref={hostRef} className={`topic-canvas conf-canvas ${lv.newman || lv.energy ? 'has-cards' : ''}`} role="img" aria-label={`3D model of ${chainName(view)}. Drag to rotate.`} />
      {(lv.newman || lv.energy) && live && (
        <div className="conf-cards">
          {lv.newman && <NewmanDrawing front={live.front} back={live.back} title={`Newman · ${Math.round(live.phi)}°${name ? ` · ${name}` : ''}`} />}
          {lv.energy && <EnergyPlot chain={chain} phi={live.phi} />}
        </div>
      )}
    </TopicLayout>
  )
}
