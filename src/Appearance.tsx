import { accents } from './model'
import { Check } from './icons'

export type Finish = 'glass' | 'solid'

export function Appearance({
  finish,
  chooseFinish,
  accent,
  chooseAccent,
}: {
  finish: Finish
  chooseFinish: (value: Finish) => void
  accent: string
  chooseAccent: (value: string) => void
}) {
  return (
    <>
      <div className="finishes" role="group" aria-label="Surface finish">
        {(['glass', 'solid'] as const).map((value) => (
          <button
            type="button"
            key={value}
            aria-pressed={finish === value}
            onClick={() => chooseFinish(value)}
          >
            {value === 'glass' ? 'Liquid glass' : 'Solid'}
          </button>
        ))}
      </div>
      <fieldset className="setup-colors">
        <legend>Accent color</legend>
        <div className="row">
          {accents.map((color, i) => (
            <button
              type="button"
              className="round swatch"
              key={color}
              aria-pressed={color === accent}
              aria-label={['Orange', 'Pink', 'Purple', 'Teal', 'Blue'][i]}
              style={{ background: color }}
              onClick={() => chooseAccent(color)}
            >
              {color === accent && <Check />}
            </button>
          ))}
        </div>
      </fieldset>
    </>
  )
}
