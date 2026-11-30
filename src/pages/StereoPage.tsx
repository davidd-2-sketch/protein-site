/*
  StereoPage.tsx — Stereochemistry: chirality, R and S, enantiomers and diastereomers,
  meso compounds, and Fischer projections.

  Two modes, like the other topics:
    • Lessons: five short lessons. The 3D view (StereoScene) animates each step: turning a
      molecule so its lowest-priority group points away, drawing the 1 → 2 → 3 arrow, showing and
      overlaying the mirror image, swapping groups, and turning a bond to reveal a mirror plane.
    • Explore: pick a molecule, click a stereocenter, turn it "group 4 away" or into a Fischer
      projection, show its mirror image, and swap any two groups to see R/S (and the molecule's
      name, chirality and meso-ness) change.
  Molecules come from PubChem's isomeric SMILES; every R/S is checked in tests/stereo.test.ts.
*/
import { useEffect, useMemo, useRef, useState } from 'react'
import ModeSwitch from '../components/ModeSwitch'
import TopicLayout, { Legend, Toggle, ToolButton } from '../components/TopicLayout'
import { play } from '../sound/sound'
import LessonPanel from '../lessons/LessonPanel'
import { lessonPeek } from '../lessons/peek'
import { useStoredState } from '../lessons/progress'
import type { Depth } from '../lessons/types'
import { useLessons } from '../lessons/useLessons'
import { fischer, groupName } from '../stereo/fischer'
import FischerDrawing from '../stereo/FischerDrawing'
import { STEREO_LESSONS, type StereoLessonView } from '../stereo/lessons'
import { STEREO, stereoById, type StereoMolecule } from '../stereo/molecules'
import { StereoScene, type StereoLabel } from '../stereo/StereoScene'
import { constitutionClasses, descriptor, isChiral, neighborsOf, priorities, stereocenters } from '../stereo/cip'
import type { SMolecule } from '../stereo/smiles'
import './StereoPage.css'

/** Shown while the lesson list is open. */
const COVER: StereoLessonView = { molecule: 'l-alanine', orient: 'free', rs: true }

/** HTML labels pinned to the 3D scene: element symbols, priorities, R/S, mismatch marks. */
function StereoLabels({ scene, opts }: { scene: StereoScene; opts: { priorities: boolean; rs: boolean; elements: boolean } }) {
  const [labels, setLabels] = useState<StereoLabel[]>([])
  const refs = useRef(new Map<string, HTMLDivElement>())
  const sig = useRef('')
  useEffect(() => {
    const place = () => {
      const list = scene.labels(opts)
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
  }, [scene, opts])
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
          className={`st-label is-${l.kind} ${l.rank ? `is-p${l.rank}` : ''}`}
        >
          {l.text}
        </div>
      ))}
    </div>
  )
}

const GROUPS: { name: string; ids: string[] }[] = [
  { name: 'One stereocenter', ids: ['cbrclf', 'butanol-r', 'bromobutane-s', 'l-alanine', 'l-lactic', 'd-glyceraldehyde'] },
  { name: 'Two stereocenters', ids: ['l-threonine', 'l-allothreonine', 'l-tartaric', 'meso-tartaric'] },
  { name: 'No stereocenter', ids: ['propanol'] },
]

/** A short chip label (the name without long prefixes). */
const chipName = (m: StereoMolecule) => m.name.replace('Bromochlorofluoromethane', 'CHBrClF').replace(' acid', '')

/** If the current arrangement is one of our named molecules (same atoms, same R/S), which one? */
function identify(m: SMolecule): StereoMolecule | null {
  const centers = stereocenters(m)
  return (
    STEREO.find(
      (e) =>
        e.model.atoms.length === m.atoms.length &&
        e.model.atoms.every((a, i) => a.el === m.atoms[i].el) &&
        JSON.stringify(stereocenters(e.model)) === JSON.stringify(centers) &&
        centers.every((c) => descriptor(e.model, c) === descriptor(m, c)),
    ) ?? null
  )
}

type ViewMode = 'free' | 'away' | 'fischer'

export default function StereoPage() {
  const [mode, setMode] = useStoredState<'lessons' | 'explore'>('ps.stereo.mode', 'lessons')
  const [depth, setDepth] = useStoredState<Depth>('ps.depth', 'standard')
  const L = useLessons(STEREO_LESSONS, 'stereo')
  useEffect(() => {
    if (L.fromLink) setMode('lessons')
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const [spin, setSpin] = useState(false)
  const inLessons = mode === 'lessons'

  /* ---------- Explore state ---------- */
  const [exploreId, setExploreId] = useState('butanol-r')
  const entry = stereoById(exploreId)
  // The molecule as the student has rearranged it (swaps), reset when they pick another one.
  const [work, setWork] = useState<{ id: string; model: SMolecule; swaps: number }>(() => ({ id: 'butanol-r', model: stereoById('butanol-r').model, swaps: 0 }))
  const cur = work.id === exploreId ? work : { id: exploreId, model: entry.model, swaps: 0 }
  if (cur !== work) setWork(cur)
  const model = cur.model
  const centers = useMemo(() => stereocenters(model), [model])
  const [focusPick, setFocus] = useState<{ id: string; atom: number } | null>(null)
  const focus = focusPick?.id === exploreId && centers.includes(focusPick.atom) ? focusPick.atom : (centers[0] ?? null)
  const [viewMode, setViewMode] = useState<ViewMode>('free')
  const [nonce, setNonce] = useState(0)
  const [mirror, setMirror] = useState<'off' | 'beside' | 'overlay'>('off')
  const [swapOn, setSwapOn] = useState(false)
  const [picked, setPicked] = useState<number[]>([])
  const [swapPair, setSwapPair] = useState<[number, number] | null>(null)

  // Fischer view: the focused center must sit on the molecule's carbon chain.
  const fischerAxis = useMemo((): [number, number] | null => {
    if (!entry.chain || focus === null) return null
    const k = entry.chain.indexOf(focus)
    return k > 0 && k < entry.chain.length - 1 ? [entry.chain[k - 1], entry.chain[k + 1]] : null
  }, [entry, focus])
  const vm: ViewMode = viewMode === 'fischer' && !fischerAxis ? 'free' : viewMode === 'away' && focus === null ? 'free' : viewMode

  const chooseMolecule = (id: string) => {
    setExploreId(id)
    setPicked([])
    setSwapPair(null)
    setNonce((n) => n + 1)
  }

  /* ---------- what the 3D view shows ---------- */
  const lessonView: StereoLessonView = L.step ? (L.revealed && L.step.revealView ? L.step.revealView : L.step.view) : COVER
  const lessonMol = stereoById(lessonView.molecule)
  const compare = inLessons && lessonView.compare ? stereoById(lessonView.compare) : null

  const hostRef = useRef<HTMLDivElement>(null)
  const [scene, setScene] = useState<StereoScene | null>(null)
  useEffect(() => {
    const sc = new StereoScene(hostRef.current!)
    setScene(sc)
    return () => {
      sc.dispose()
      setScene(null)
    }
  }, [])
  useEffect(() => {
    if (!scene) return
    if (inLessons) {
      const v = lessonView
      scene.setView({
        model: lessonMol.model,
        center: v.center,
        orient: v.orient,
        fischerAxis: v.fischerAxis,
        arrow: v.arrow,
        mirror: v.mirror ?? null,
        align: v.align,
        swap: v.swap ?? null,
        eclipse: v.eclipse ?? null,
        plane: v.plane,
        compare: compare?.model ?? null,
      })
    } else {
      scene.setView({
        model,
        center: focus ?? undefined,
        orient: vm === 'away' ? 'lowest-away' : vm === 'fischer' ? 'fischer' : 'free',
        fischerAxis: fischerAxis ?? undefined,
        arrow: vm === 'away' && !swapPair,
        mirror: mirror === 'off' ? null : mirror,
        swap: swapPair,
        picked,
        orientKey: `${exploreId}|${vm}|${focus}|${nonce}`,
      })
    }
  }, [scene, inLessons, lessonView, lessonMol, compare, model, focus, vm, fischerAxis, mirror, swapPair, picked, exploreId, nonce])
  useEffect(() => scene?.stage.setAutoRotate(spin), [scene, spin])

  // When a swap has finished animating, make it permanent.
  useEffect(() => {
    if (!scene || !swapPair) return
    const t = window.setTimeout(() => {
      const m = scene.bakeSwap()
      setSwapPair(null)
      setPicked([])
      if (m) setWork((w) => ({ id: w.id, model: m, swaps: w.swaps + 1 }))
    }, 1250)
    return () => window.clearTimeout(t)
  }, [scene, swapPair])

  const labelOpts = useMemo(
    () => (inLessons ? { priorities: !!lessonView.priorities, rs: !!lessonView.rs, elements: true } : { priorities: focus !== null, rs: true, elements: true }),
    [inLessons, lessonView.priorities, lessonView.rs, focus],
  )

  /* ---------- clicks on the model ---------- */
  const down = useRef<{ x: number; y: number } | null>(null)
  const onPointerDown = (e: React.PointerEvent) => (down.current = { x: e.clientX, y: e.clientY })
  const onPointerUp = (e: React.PointerEvent) => {
    const d = down.current
    down.current = null
    if (!scene || !d || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6) return
    const r = hostRef.current!.getBoundingClientRect()
    const atom = scene.pick(e.clientX - r.left, e.clientY - r.top)
    if (atom === null) return
    if (inLessons) {
      if (L.step?.task) L.report({ atom })
      return
    }
    // Explore: pick groups to swap, or focus a stereocenter.
    if (swapOn && focus !== null && !swapPair) {
      if (!neighborsOf(model, focus).includes(atom)) return
      const next = picked.includes(atom) ? picked.filter((a) => a !== atom) : [...picked, atom]
      setPicked(next)
      if (next.length === 2) {
        setSwapPair([next[0], next[1]])
        play('correct')
      }
      return
    }
    if (centers.includes(atom)) setFocus({ id: exploreId, atom })
  }

  /* ---------- Fischer card ---------- */
  const shown = inLessons ? lessonMol : entry
  const shownModel = inLessons ? lessonMol.model : model
  const showFischer = inLessons ? !!lessonView.fischer : vm === 'fischer'
  const fis = useMemo(() => {
    if (!showFischer || !shown.chain) return null
    const cs = new Set(stereocenters(shownModel))
    return fischer(shownModel, shown.chain, (a) => cs.has(a))
  }, [showFischer, shown, shownModel])

  /* ---------- Explore facts ---------- */
  const named = inLessons ? null : identify(model)
  const chiral = useMemo(() => isChiral(model), [model])
  const locant = (a: number) => entry.centers.find((c) => c.atom === a)?.label ?? `C${a + 1}`
  const config = centers.map((c) => `${locant(c)} (${descriptor(model, c)})`).join(', ')
  const prio = focus !== null ? priorities(model, focus) : null
  const mirrorConfig = centers.map((c) => `${locant(c)} (${descriptor(model, c) === 'R' ? 'S' : 'R'})`).join(', ')
  // Two stereocenters that are equivalent by connectivity (like tartaric acid's): one isomer is meso.
  const cls = useMemo(() => constitutionClasses(model), [model])
  const mesoPossible = centers.length === 2 && cls[centers[0]] === cls[centers[1]]

  const caption = inLessons
    ? compare
      ? `${lessonMol.name} (left) · ${compare.name} (right)`
      : lessonView.mirror
        ? `${lessonMol.name} and its mirror image`
        : lessonMol.name
    : mirror !== 'off'
      ? `${named?.name ?? entry.name} and its mirror image`
      : (named?.name ?? `${entry.name}, rearranged`)

  const panel = inLessons ? (
    <LessonPanel
      listTitle="Learn stereochemistry"
      listBlurb="Five short lessons: chirality, naming R and S, two stereocenters, meso compounds, and Fischer projections."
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
    />
  ) : (
    <section className="lesson stereo-panel" aria-label="Explore stereochemistry">
      <ModeSwitch mode="explore" onChange={() => setMode('lessons')} />
      <header>
        <p className="lesson-kicker">{named ? named.formula : entry.formula}</p>
        <h1 className="stereo-title">{named?.name ?? `${entry.name}, rearranged`}</h1>
      </header>

      <dl className="stereo-facts">
        <div>
          <dt>Stereocenters</dt>
          <dd>{centers.length ? config : 'None'}</dd>
        </div>
        <div>
          <dt>Chiral?</dt>
          <dd>{chiral ? 'Yes' : centers.length ? 'No: meso (it has a mirror plane)' : 'No'}</dd>
        </div>
        {centers.length > 0 && (
          <div>
            <dt>Stereoisomers</dt>
            <dd>
              {mesoPossible ? (
                '3: (R,R), (S,S) and meso'
              ) : (
                <>
                  up to 2<sup>{centers.length}</sup> = {2 ** centers.length}
                </>
              )}
            </dd>
          </div>
        )}
        {mirror !== 'off' && centers.length > 0 && (
          <div>
            <dt>Mirror image</dt>
            <dd>{chiral ? `${mirrorConfig}: its enantiomer` : 'the same molecule'}</dd>
          </div>
        )}
      </dl>

      {prio && focus !== null && (
        <div className="stereo-prio">
          <p className="stereo-sub">
            Priorities at {locant(focus)} · <strong>{descriptor(model, focus)}</strong>
          </p>
          <ol>
            {prio.map((a, k) => (
              <li key={a}>
                <span className={`stereo-rank is-p${k + 1}`}>{k + 1}</span>
                {groupName(model, focus, a)}
              </li>
            ))}
          </ol>
          {centers.length > 1 && <p className="stereo-hint">Click another stereocenter to switch.</p>}
        </div>
      )}

      {cur.swaps > 0 && (
        <p className="stereo-note">
          {named
            ? named.id === entry.id
              ? `Back to ${named.name}: an even number of swaps restores the original.`
              : `Your swaps turned it into ${named.name}.`
            : 'Each swap inverts that stereocenter (R ↔ S).'}{' '}
          <button className="link-btn" onClick={() => setWork({ id: exploreId, model: entry.model, swaps: 0 })}>
            Start over
          </button>
        </p>
      )}

      {GROUPS.map((g) => (
        <div key={g.name} className="stereo-group">
          <p className="stereo-group-name">{g.name}</p>
          <div className="stereo-chips" role="radiogroup" aria-label={g.name}>
            {g.ids.map((id) => (
              <button key={id} role="radio" aria-checked={exploreId === id} className={`chip ${exploreId === id ? 'is-active' : ''}`} onClick={() => chooseMolecule(id)}>
                {chipName(stereoById(id))}
              </button>
            ))}
          </div>
        </div>
      ))}
      <p className="stereo-note">{entry.blurb}</p>
      <p className="lesson-note">
        Models use ideal bond angles and typical bond lengths, built from PubChem’s isomeric SMILES (CID {entry.cid}). R/S is worked out from the 3D model
        with the Cahn–Ingold–Prelog rules and checked against PubChem’s names.
      </p>
    </section>
  )

  const control = !inLessons ? (
    <div className="stereo-control" role="group" aria-label="View and tools">
      <div className="segmented" role="radiogroup" aria-label="View">
        {(
          [
            ['free', '3D'],
            ['away', 'Group 4 away'],
            ['fischer', 'Fischer'],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            role="radio"
            aria-checked={vm === k}
            disabled={(k === 'fischer' && !fischerAxis) || (k === 'away' && focus === null)}
            className={`segmented-btn ${vm === k ? 'is-active' : ''}`}
            onClick={() => {
              setViewMode(k)
              setNonce((n) => n + 1)
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <button
        className={`btn btn-sm ${swapOn ? 'btn-primary' : ''}`}
        aria-pressed={swapOn}
        disabled={focus === null}
        onClick={() => {
          setSwapOn(!swapOn)
          setPicked([])
        }}
      >
        {swapOn ? 'Done' : 'Swap groups'}
      </button>
      {swapOn && <span className="stereo-swap-hint">{picked.length === 0 ? 'Click two groups on the glowing stereocenter.' : picked.length === 1 ? 'Now click a second group.' : 'Swapping…'}</span>}
    </div>
  ) : undefined

  return (
    <TopicLayout
      className={`stereo-page ${!inLessons ? 'has-stereo-control' : ''}`}
      panel={panel}
      label={{ kind: 'illustrative', name: caption, source: 'ideal bond angles, built from PubChem’s structure' }}
      options={
        <>
          {!inLessons && centers.length > 0 && (
            <>
              <Toggle label="Mirror image" on={mirror !== 'off'} onChange={(on) => setMirror(on ? 'beside' : 'off')} />
              {mirror !== 'off' && (
                <ToolButton pressed={mirror === 'overlay'} onClick={() => setMirror(mirror === 'overlay' ? 'beside' : 'overlay')}>
                  {mirror === 'overlay' ? 'Separate' : 'Stack them'}
                </ToolButton>
              )}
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
            { label: 'Stereocenter', color: '#6fe3ff' },
            ...((inLessons ? lessonView.arrow : vm === 'away') ? [{ label: '1 → 2 → 3', color: '#ffd27a' }] : []),
          ]}
        />
      }
      peek={lessonPeek(inLessons ? L : { lesson: null, step: null, stepIndex: 0 }, 'Stereochemistry', L.goTo)}
    >
      <div
        ref={hostRef}
        className={`topic-canvas stereo-canvas ${(inLessons && L.step?.task && L.taskStatus !== 'correct') || !inLessons ? 'is-picking' : ''}`}
        role="img"
        aria-label={`3D model of ${caption}. Drag to rotate.`}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
      />
      {scene && <StereoLabels scene={scene} opts={labelOpts} />}
      {fis && (
        <div className="stereo-fischer">
          <FischerDrawing f={fis} title={`Fischer · ${inLessons ? shown.name : (named?.name ?? entry.name)}`} />
        </div>
      )}
    </TopicLayout>
  )
}
