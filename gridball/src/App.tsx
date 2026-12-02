import { useState } from 'react'
import './App.css'

type SwingType = 'bunt' | 'contact' | 'power'
type HitType = 'ground' | 'line' | 'fly'

type Option<T> = { value: T; label: string }

const SWING_TYPES: Option<SwingType>[] = [
  { value: 'bunt', label: 'Bunt' },
  { value: 'contact', label: 'Contact' },
  { value: 'power', label: 'Power' },
]

const GUESS_OPTIONS: Option<boolean>[] = [
  { value: true, label: 'Yes' },
  { value: false, label: 'No' },
]

const POWER_STARS: Option<number>[] = [1, 2, 3, 4, 5].map((n) => ({
  value: n,
  label: String(n),
}))

const HIT_TYPES: Option<HitType>[] = [
  { value: 'ground', label: 'Ground Ball' },
  { value: 'line', label: 'Line Drive' },
  { value: 'fly', label: 'Fly Ball' },
]

type ToggleGroupProps<T> = {
  title: string
  options: Option<T>[]
  value: T | null
  onChange: (value: T) => void
  variant?: 'pill' | 'circle' | 'small'
}

const lowercase = Array.from({ length: 26 }, (_, i) => String.fromCharCode(97 + i));

const contactLetterZone = [...lowercase, 'A', 'B']

const contactNumberZone = Array.from({ length: 28 }, (_, i) => i + 1);

const powerLetterZone = [...contactLetterZone, 'C']

const powerNumberZone = [...contactNumberZone, 29]

const BUNT_LIMIT = 9 // a-i, 1-9
const GROUND_BALL_LIMIT = 13 // a-m, 1-13

type Zone = { letters: (string)[]; numbers: number[] }

function getHitZone(swingType: SwingType, hitType: HitType | null): Zone {
  if (swingType === 'bunt') {
    return {
      letters: contactLetterZone.slice(0, BUNT_LIMIT),
      numbers: contactNumberZone.slice(0, BUNT_LIMIT),
    }
  }

  const fullZone: Zone =
    swingType === 'power'
      ? { letters: powerLetterZone, numbers: powerNumberZone }
      : { letters: contactLetterZone, numbers: contactNumberZone }

  if (hitType === 'ground') {
    return {
      letters: fullZone.letters.slice(0, GROUND_BALL_LIMIT),
      numbers: fullZone.numbers.slice(0, GROUND_BALL_LIMIT),
    }
  }

  // Line drives and fly balls can land anywhere in the swing type's grid
  return fullZone
}

function pickRandom<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)]
}

const HIT_DESCRIPTIONS: Record<HitType, string> = {
  ground: 'You hit a ground ball to:',
  line: 'You hit a line drive to:',
  fly: 'You hit a fly ball to:',
}

const MAX_DISTANCE = powerNumberZone[powerNumberZone.length - 1] // 29

const HOME_RUN_LETTERS = ['A', 'B', 'C']
const HOME_RUN_MIN_DISTANCE = 27 // 27-29

function isHomeRun(hitType: HitType | null, letter: string, number: number): boolean {
  return (
    (hitType === 'line' || hitType === 'fly') &&
    HOME_RUN_LETTERS.includes(letter) &&
    number >= HOME_RUN_MIN_DISTANCE
  )
}

type HitResult = { description: string; letter: string; number: number; homeRun: boolean }

function ToggleGroup<T>({ title, options, value, onChange, variant = 'pill' }: ToggleGroupProps<T>) {
  return (
    <section className="group">
      <h2 className="group-title">{title}</h2>
      <div className="options" role="radiogroup" aria-label={title}>
        {options.map((opt) => {
          const selected = opt.value === value
          return (
            <button
              key={opt.label}
              type="button"
              role="radio"
              aria-checked={selected}
              className={`option option-${variant}${selected ? ' selected' : ''}`}
              onClick={() => onChange(opt.value)}
            >
              {opt.label}
            </button>
          )
        })}
      </div>
    </section>
  )
}

function App() {
  const [swingType, setSwingType] = useState<SwingType | null>(null)
  const [guessedCorrectly, setGuessedCorrectly] = useState<boolean | null>(null)
  const [powerStars, setPowerStars] = useState<number | null>(null)
  const [hitType, setHitType] = useState<HitType | null>(null)
  const [result, setResult] = useState<HitResult | null>(null)

  const isPower = swingType === 'power'
  const isBunt = swingType === 'bunt'

  const handleSwingTypeChange = (value: SwingType) => {
    setSwingType(value)
    setResult(null)
    if (value !== 'power') {
      setGuessedCorrectly(null)
      setPowerStars(null)
    }
  }

  const handleGuessChange = (value: boolean) => {
    setGuessedCorrectly(value)
    setResult(null)
    if (!value) setPowerStars(null)
  }

  const handlePowerStarsChange = (value: number) => {
    setPowerStars(value)
    setResult(null)
  }

  const handleHitTypeChange = (value: HitType) => {
    setHitType(value)
    setResult(null)
  }

  const canSwing =
    swingType !== null &&
    (isBunt || hitType !== null) &&
    (!isPower || (guessedCorrectly !== null && (!guessedCorrectly || powerStars !== null)))

  const handleSwing = () => {
    if (!swingType) return
    const zone = getHitZone(swingType, hitType)
    const letter = pickRandom(zone.letters)
    // Power stars push the ball further out, up to the edge of the grid
    const bonus = isPower && guessedCorrectly && powerStars ? powerStars : 0
    const number = Math.min(pickRandom(zone.numbers) + bonus, MAX_DISTANCE)

    setResult({
      description: isBunt ? 'You laid down a bunt to:' : HIT_DESCRIPTIONS[hitType!],
      letter,
      number,
      homeRun: isHomeRun(hitType, letter, number),
    })
  }

  const handleReset = () => {
    setSwingType(null)
    setGuessedCorrectly(null)
    setPowerStars(null)
    setHitType(null)
    setResult(null)
  }

  const hasAnySelection =
    swingType !== null || guessedCorrectly !== null || powerStars !== null || hitType !== null || result !== null

  return (
    <main className="hit-o-matic">
      <header className="brand">
        <div className="logo">Gridball</div>
        <h1 className="title">Hit-O-Matic</h1>
      </header>

      <ToggleGroup
        title="Swing Type"
        options={SWING_TYPES}
        value={swingType}
        onChange={handleSwingTypeChange}
      />

      {isPower && (
        <ToggleGroup
          title="Pitch Guessed Correctly?"
          options={GUESS_OPTIONS}
          value={guessedCorrectly}
          onChange={handleGuessChange}
        />
      )}

      {isPower && guessedCorrectly && (
        <ToggleGroup
          title="Batter's Power Star Value"
          options={POWER_STARS}
          value={powerStars}
          onChange={handlePowerStarsChange}
          variant="circle"
        />
      )}

      {!isBunt && (
        <ToggleGroup
          title="Hit Type"
          options={HIT_TYPES}
          value={hitType}
          onChange={handleHitTypeChange}
          variant="small"
        />
      )}

      <button type="button" className="swing" disabled={!canSwing} onClick={handleSwing}>
        Swing!
      </button>

      {result && (
        <div className="result" aria-live="polite">
          {result.homeRun && <p className="result-home-run">Home Run!</p>}
          <p className="result-description">{result.description}</p>
          <p className="result-coords">
            ({result.letter},{result.number})
          </p>
        </div>
      )}

      <button type="button" className="reset" disabled={!hasAnySelection} onClick={handleReset}>
        Reset
      </button>
    </main>
  )
}

export default App
