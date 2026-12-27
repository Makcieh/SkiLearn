import type { Slope } from '../types/skilearn'
import { localId } from '../slopes'

function utc(date: Date) {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z')
}

function escapeText(text: string) {
  return text.replace(/([\\,;])/g, '\\$1').replace(/\r\n?|\n/g, '\\n')
}

// iCalendar folds long lines at 75 octets, without cutting a UTF-8 character.
function fold(line: string) {
  const encoder = new TextEncoder()
  let length = 0
  let result = ''
  for (const symbol of line) {
    const bytes = encoder.encode(symbol).length
    if (length + bytes > 75) {
      result += '\r\n '
      length = 1
    }
    result += symbol
    length += bytes
  }
  return result
}

export function downloadReminder(slope: Slope) {
  const now = new Date()
  const start = new Date(now)
  start.setDate(start.getDate() + 21)
  const summary = escapeText('Practice ' + slope.title)
  const data = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//SkiLearn//Practice Reminder//EN', 'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT', 'UID:' + localId() + '@skilearn.local', 'DTSTAMP:' + utc(now),
    'DTSTART:' + utc(start), 'DURATION:PT15M', 'SUMMARY:' + summary,
    'DESCRIPTION:Open SkiLearn for a warm-up and your next checkpoint.',
    'BEGIN:VALARM', 'TRIGGER:-PT10M', 'ACTION:DISPLAY', 'DESCRIPTION:' + summary, 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR', '',
  ].map(fold).join('\r\n')
  const link = document.createElement('a')
  link.download = 'skilearn-reminder-' + start.toISOString().slice(0, 10) + '.ics'
  link.href = URL.createObjectURL(new Blob([data], { type: 'text/calendar;charset=utf-8' }))
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(link.href), 30000)
}
