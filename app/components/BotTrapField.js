import { BOT_TRAP_FIELD } from '../../lib/botTrap'

// Hidden spam-bot trap. People never see this field, screen readers skip it,
// and the keyboard cannot reach it. See lib/botTrap.js.
// Pass `register` from react-hook-form, or nothing for a plain form.
export default function BotTrapField({ register }) {
  const fieldProps = register ? register(BOT_TRAP_FIELD) : { name: BOT_TRAP_FIELD, defaultValue: '' }

  return (
    <div
      aria-hidden="true"
      style={{ position: 'absolute', left: '-10000px', top: 'auto', width: '1px', height: '1px', overflow: 'hidden' }}
    >
      <label htmlFor={BOT_TRAP_FIELD}>Leave this field empty</label>
      <input id={BOT_TRAP_FIELD} type="text" tabIndex={-1} autoComplete="off" {...fieldProps} />
    </div>
  )
}
