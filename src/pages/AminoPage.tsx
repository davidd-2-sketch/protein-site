/*
  AminoPage.tsx — Amino acids: the shared backbone, side-chain families, handedness (L = S,
  except cysteine), charges at different pH, and the isoelectric point.

  Two modes, like the other topics:
    • Lessons: five short lessons (src/amino/lessons.ts).
    • Explore: pick any of the 20, slide the pH, and watch each group gain or lose its proton,
      with the net charge and the charge-vs-pH curve beside it.
  3D shapes: PubChem's computed conformers (Illustrative). pKa values: Dawson et al. 1986 via
  Voet & Voet; every pI is calculated from them. Checked in tests/amino.test.ts.
*/
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../components/Icon'
import ModeSwitch from '../components/ModeSwitch'
import TopicLayout, { Legend, Toggle, ToolButton } from '../components/TopicLayout'
import LessonPanel from '../lessons/LessonPanel'
import { lessonPeek } from '../lessons/peek'
import { useStoredState } from '../lessons/progress'
import type { Depth } from '../lessons/types'
import { useLessons } from '../lessons/useLessons'
import AminoLabels from '../amino/AminoLabels'
import { AminoScene, FAMILY_COLOR } from '../amino/AminoScene'
import { AMINO, aminoByThree, FAMILY_LABEL, FAMILY_ORDER, fmt2, fmtCharge, fmtPH, groups, netCharge, pIShortcut, short, SIDE_DESC, type IonGroup } from '../amino/data'
import { formAt, neutralForm, type AminoForm } from '../amino/forms'
import { AMINO_LESSONS, type AminoInput, type AminoLessonView } from '../amino/lessons'
import TitrationChart from '../amino/TitrationChart'
import './AminoPage.css'

/** Shown while the lesson list is open. */
const COVER: AminoLessonView = { amino: 'ALA', pH: 7, sideGlow: true, charges: true }
const PRESETS = [
  { pH: 1, label: 'Acidic' },
  { pH: 7.4, label: 'Body' },
  { pH: 13, label: 'Basic' },
]
const PART_NAME = { 'alpha-carboxyl': 'Carboxyl group', 'alpha-amino': 'Amino group', side: 'Side chain' } as const

/** A group's state at this pH, in plain words. Within 0.3 of its pKa, it is about half and half. */
function groupState(g: IonGroup, pH: number): { sign: 'plus' | 'minus' | 'zero' | 'half'; text: string } {
  if (Math.abs(pH - g.pKa) < 0.3) return { sign: 'half', text: 'about half have their H⁺' }
  const holds = pH < g.pKa
  if (g.kind === 'base') return holds ? { sign: 'plus', text: 'holds an extra H⁺' } : { sign: 'zero', text: 'has let go of its extra H⁺' }
  return holds ? { sign: 'zero', text: 'keeps its H⁺' } : { sign: 'minus', text: 'has lost its H⁺' }
}

export default function AminoPage() {
  const [mode, setMode] = useStoredState<'lessons' | 'explore'>('ps.amino.mode', 'lessons')
  const [depth, setDepth] = useStoredState<Depth>('ps.depth', 'standard')
  const L = useLessons(AMINO_LESSONS, 'amino')
  useEffect(() => {
    if (L.fromLink) setMode('lessons')
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const inLessons = mode === 'lessons'

  /* ---------- Explore state ---------- */
  const [three, setThree] = useStoredState('ps.amino.pick', 'ALA')
  const [pH, setPH] = useState(7.4)
  const [sideGlow, setSideGlow] = useState(true)
  const [charges, setCharges] = useState(true)
  const [graph, setGraph] = useState(false)
  const [rs, setRs] = useState(false)
  const [spin, setSpin] = useState(false)

  /* ---------- what the 3D view shows ---------- */
  const lessonView: AminoLessonView = L.step ? (L.revealed && L.step.revealView ? L.step.revealView : L.step.view) : COVER
  const amino = aminoByThree(inLessons ? lessonView.amino : (AMINO.some((a) => a.three === three) ? three : 'ALA'))
  const shownPH = inLessons ? lessonView.pH : pH
  // Lessons draw the uncharged molecule (–NH₂, –COOH) until a step turns charges on.
  const neutral = inLessons && !lessonView.charges
  const form = useMemo(() => (neutral ? neutralForm(amino) : formAt(amino, shownPH)), [amino, shownPH, neutral])

  const hostRef = useRef<HTMLDivElement>(null)
  const [scene, setScene] = useState<AminoScene | null>(null)
  useEffect(() => {
    const sc = new AminoScene(hostRef.current!)
    setScene(sc)
    return () => {
      sc.dispose()
      setScene(null)
    }
  }, [])
  const view = useMemo(
    () =>
      inLessons
        ? {
            form,
            poseKey: amino.three,
            family: amino.family,
            sideGlow: !!lessonView.sideGlow,
            caGlow: !!lessonView.caGlow,
            charges: !!lessonView.charges,
            elements: !!lessonView.elements,
            rs: !!lessonView.rs,
            parts: !!lessonView.parts,
          }
        : { form, poseKey: amino.three, family: amino.family, sideGlow, charges, rs },
    [inLessons, form, amino, lessonView, sideGlow, charges, rs],
  )
  useEffect(() => scene?.setView(view), [scene, view])
  useEffect(() => scene?.stage.setAutoRotate(spin), [scene, spin])

  /* ---------- clicks on the model (lesson tasks) ---------- */
  const down = useRef<{ x: number; y: number } | null>(null)
  const onPointerDown = (e: React.PointerEvent) => (down.current = { x: e.clientX, y: e.clientY })
  const onPointerUp = (e: React.PointerEvent) => {
    const d = down.current
    down.current = null
    if (!scene || !d || !inLessons || !L.step?.task || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6) return
    const r = hostRef.current!.getBoundingClientRect()
    const atom = scene.pick(e.clientX - r.left, e.clientY - r.top)
    if (atom === null) return
    L.report({ part: partOf(form, atom) })
  }

  const q = netCharge(amino, shownPH)
  // A whole number unless some group is near its pKa; then the average, to one decimal.
  const unsure = groups(amino).some((g) => Math.abs(shownPH - g.pKa) < 0.3)
  const chargeText = unsure ? `${fmtCharge(q, 1)} on average` : fmtCharge(Math.round(q))
  const pI = pIShortcut(amino)
  const caption = `${amino.name} (${short(amino)}, ${amino.one}) · pH ${fmtPH(shownPH)}`

  const panel = inLessons ? (
    <LessonPanel
      listTitle="Learn amino acids"
      listBlurb="Five short lessons: the shared backbone, side-chain families, handedness, charges and pH, and the isoelectric point."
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
      onClose={() => setMode('explore')}
      onQuizDone={L.onQuizDone}
      practiceTopic="amino"
    />
  ) : (
    <section className="lesson aa-panel" aria-label="Explore amino acids">
      <ModeSwitch mode="explore" onChange={() => setMode('lessons')} />
      <header>
        <p className="lesson-kicker">
          {short(amino)} · {amino.one}
        </p>
        <h2 className="aa-title">{amino.name}</h2>
        <p className="aa-family">
          <span className="aa-dot" style={{ background: FAMILY_COLOR[amino.family] }} aria-hidden="true" />
          {FAMILY_LABEL[amino.family]}
        </p>
      </header>

      <p className="aa-blurb">Side chain: {SIDE_DESC[amino.three]}.</p>

      <dl className="aa-facts">
        <div>
          <dt>Overall charge at pH {fmtPH(pH)}</dt>
          <dd>
            <strong className="mono">{chargeText}</strong>
          </dd>
        </div>
        <div>
          <dt>No overall charge at</dt>
          <dd>
            <button className="aa-link" onClick={() => setPH(Number(fmt2(pI.pI)))}>
              pH {fmt2(pI.pI)} <span className="aa-dim">(its pI)</span>
            </button>
          </dd>
        </div>
      </dl>

      <div className="aa-parts">
        <p className="aa-group-name">At pH {fmtPH(pH)}</p>
        <ul>
          {groups(amino).map((g) => {
            const st = groupState(g, pH)
            return (
              <li key={g.name}>
                <span className={`aa-q is-${st.sign}`} aria-hidden="true">
                  {st.sign === 'plus' ? '+' : st.sign === 'minus' ? '−' : st.sign === 'half' ? '±' : '0'}
                </span>
                <span>
                  <strong>{PART_NAME[g.where]}</strong> {st.text}
                  <span className="aa-dim"> · pKa {g.pKa.toFixed(2)}</span>
                </span>
              </li>
            )
          })}
        </ul>
        <p className="aa-hint">Each group lets go of its H⁺ when the pH rises above its pKa.</p>
      </div>

      {FAMILY_ORDER.map((fam) => (
        <div key={fam} className="aa-group">
          <p className="aa-group-name">
            <span className="aa-dot" style={{ background: FAMILY_COLOR[fam] }} aria-hidden="true" />
            {FAMILY_LABEL[fam]}
          </p>
          <div className="aa-chips" role="radiogroup" aria-label={FAMILY_LABEL[fam]}>
            {AMINO.filter((a) => a.family === fam).map((a) => (
              <button key={a.three} role="radio" aria-checked={a.three === amino.three} className={`chip ${a.three === amino.three ? 'is-active' : ''}`} onClick={() => setThree(a.three)} title={a.name}>
                {short(a)}
              </button>
            ))}
          </div>
        </div>
      ))}

      <Link to="/practice?topic=amino" className="btn btn-sm aa-practice">
        Practice this topic <Icon name="arrow" size={16} />
      </Link>

      <p className="lesson-note">
        Shapes: PubChem’s computed models (CID {amino.model.cid}). pKa values: one standard table (Dawson et al., 1986);
        textbooks differ by a few tenths.
      </p>
    </section>
  )

  // The charge graph sits under the model (in the control strip), so it never covers it.
  const showChart = inLessons ? !!lessonView.chart : graph
  const chart = showChart ? (
    <div className="aa-lesson-chart">
      <TitrationChart amino={amino} pH={shownPH} compact />
    </div>
  ) : null
  const control = inLessons ? (
    (chart ?? undefined)
  ) : (
    <>
      {chart}
      <div className="aa-control is-bare" role="group" aria-label="pH">
        <label className="aa-ph">
          <span className="aa-ph-name">pH</span>
          <input type="range" min={0} max={14} step={0.1} value={pH} onChange={(e) => setPH(Number(e.target.value))} aria-valuetext={`pH ${fmtPH(pH)}`} />
          <span className="aa-ph-value mono">{fmtPH(pH)}</span>
        </label>
        <div className="aa-presets">
          {PRESETS.map((p) => (
            <button key={p.pH} className={`chip ${Math.abs(pH - p.pH) < 0.05 ? 'is-active' : ''}`} onClick={() => setPH(p.pH)}>
              {p.label}
            </button>
          ))}
        </div>
      </div>
    </>
  )

  return (
    <TopicLayout
      className={`aa-page ${!inLessons ? 'has-aa-control' : ''} ${showChart ? 'has-aa-chart' : ''}`}
      panel={panel}
      label={{ kind: 'illustrative', name: caption, source: 'computed 3D shape from PubChem' }}
      options={
        <>
          {!inLessons && (
            <>
              <Toggle label="Side-chain glow" on={sideGlow} onChange={setSideGlow} />
              <Toggle label="Charges" on={charges} onChange={setCharges} />
              <Toggle label="R/S label" on={rs} onChange={setRs} />
              <Toggle label="Charge graph" on={graph} onChange={setGraph} />
            </>
          )}
          <Toggle label="Spin" on={spin} onChange={setSpin} />
          <ToolButton onClick={() => scene?.resetView()}>Reset view</ToolButton>
        </>
      }
      control={control}
      legend={
        <Legend
          items={[
            ...((inLessons ? lessonView.sideGlow : sideGlow) ? [{ label: `Side chain: ${FAMILY_LABEL[amino.family].split(',')[0].split(' (')[0].toLowerCase()}`, color: FAMILY_COLOR[amino.family] }] : []),
            ...((inLessons ? lessonView.charges : charges) && !neutral ? [{ label: '+ charge', color: '#2f6fd6' }, { label: '− charge', color: '#c23b4e' }] : []),
          ]}
        />
      }
      peek={lessonPeek(inLessons ? L : { lesson: null, step: null, stepIndex: 0 }, 'Amino acids', L.goTo)}
    >
      <div
        ref={hostRef}
        className={`topic-canvas ${inLessons && L.step?.task && L.taskStatus !== 'correct' ? 'is-picking' : ''}`}
        role="img"
        aria-label={`3D model of ${amino.name} at pH ${fmtPH(shownPH)}, net charge ${fmtCharge(form.charge)}. Drag to rotate.`}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
      />
      {scene && <AminoLabels scene={scene} version={view} />}
    </TopicLayout>
  )
}

/** Which part of the amino acid an atom belongs to. */
function partOf(f: AminoForm, atom: number): AminoInput['part'] {
  if (atom === f.ca) return 'ca'
  if (f.side.includes(atom)) return 'side'
  const near = (center: number) => atom === center || f.mol.bonds.some(([a, b]) => (a === center && b === atom) || (b === center && a === atom))
  if (near(f.n)) return 'amino'
  if (near(f.c) || f.mol.bonds.some(([a, b]) => [a, b].includes(atom) && f.mol.bonds.some(([x, y]) => [x, y].includes(f.c) && [x, y].includes(a === atom ? b : a)))) return 'carboxyl'
  return 'other'
}
