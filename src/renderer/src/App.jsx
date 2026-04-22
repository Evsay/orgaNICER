import { useRef, useState } from 'react'
import Versions from './components/Versions'

function App() {
  const today = new Date()
  const todayIso = today.toISOString().slice(0, 10)
  const days = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So']
  const hours = Array.from({ length: 14 }, (_, index) => index + 7)
  const colorKeys = ['sun', 'mint', 'gold']
  const [entries, setEntries] = useState([])
  const [showCreator, setShowCreator] = useState(false)
  const [draftEntry, setDraftEntry] = useState({
    title: 'Neuer Eintrag',
    date: todayIso,
    startTime: '09:00',
    endTime: '10:00',
    color: colorKeys[0]
  })
  const [visibleColors, setVisibleColors] = useState(() =>
    Object.fromEntries(colorKeys.map((key) => [key, true]))
  )
  const [swipeOffsets, setSwipeOffsets] = useState({})
  const swipeStartX = useRef({})
  const hasEntries = entries.length > 0

  const resetDraft = () => {
    setDraftEntry({
      title: 'Neuer Eintrag',
      date: todayIso,
      startTime: '09:00',
      endTime: '10:00',
      color: colorKeys[0]
    })
  }

  const parseTimeToHours = (timeValue) => {
    const [hoursPart, minutesPart] = timeValue.split(':').map(Number)
    return hoursPart + minutesPart / 60
  }

  const toMondayFirstDayIndex = (dateString) => {
    const jsDay = new Date(`${dateString}T00:00:00`).getDay()
    return (jsDay + 6) % 7
  }

  const createEntry = (event) => {
    event.preventDefault()

    const startHour = parseTimeToHours(draftEntry.startTime)
    const endHour = parseTimeToHours(draftEntry.endTime)
    const durationHours = endHour - startHour

    if (durationHours <= 0) {
      window.alert('Endzeit muss nach der Startzeit liegen.')
      return
    }

    if (startHour < 7 || endHour > 21) {
      window.alert('Zeiten muessen zwischen 07:00 und 21:00 liegen.')
      return
    }

    setEntries((prev) => [
      ...prev,
      {
        id: `e${Date.now()}`,
        title: draftEntry.title.trim() || `Eintrag ${prev.length + 1}`,
        dayIndex: toMondayFirstDayIndex(draftEntry.date),
        startHour,
        durationHours,
        color: draftEntry.color
      }
    ])

    setShowCreator(false)
    resetDraft()
  }

  const handleSwipeStart = (entryId, event) => {
    swipeStartX.current[entryId] = event.clientX
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const handleSwipeMove = (entryId, event) => {
    if (swipeStartX.current[entryId] === undefined) {
      return
    }

    const deltaX = Math.max(-120, Math.min(120, event.clientX - swipeStartX.current[entryId]))
    setSwipeOffsets((prev) => ({ ...prev, [entryId]: deltaX }))
  }

  const finishSwipe = (entryId) => {
    const deltaX = swipeOffsets[entryId] || 0
    delete swipeStartX.current[entryId]

    if (Math.abs(deltaX) >= 60) {
      const shouldDelete = window.confirm('Eintrag loeschen?')
      if (shouldDelete) {
        setEntries((prev) => prev.filter((entry) => entry.id !== entryId))
      }
    }

    setSwipeOffsets((prev) => {
      const next = { ...prev }
      delete next[entryId]
      return next
    })
  }

  return (
    <div className="app">
      <div className="planner-shell">
        <aside className="left-controls">
          <button
            type="button"
            className="side-button add-button"
            onClick={() =>
              setShowCreator((prev) => {
                if (prev) {
                  resetDraft()
                }
                return !prev
              })
            }
            aria-label="Neuer Eintrag"
            title="Neuer Eintrag"
          >
            +
          </button>
          <button type="button" className="side-button settings-button" aria-label="Einstellungen" title="Einstellungen">
            S
          </button>
        </aside>

        <main className="planner">
          {hasEntries && (
            <div className="planner-toolbar">
              <div className="filter-group">
                {colorKeys.map((key) => (
                  <button
                    key={key}
                    type="button"
                    className={`filter-button ${key} ${
                      visibleColors[key] ? 'is-active' : 'is-inactive'
                    }`}
                    aria-pressed={visibleColors[key]}
                    aria-label={`Filter ${key}`}
                    title={`Filter ${key}`}
                    onClick={() =>
                      setVisibleColors((prev) => ({
                        ...prev,
                        [key]: !prev[key]
                      }))
                    }
                  ></button>
                ))}
              </div>
              <button type="button" className="planner-right-button" aria-label="Weitere Optionen" title="Weitere Optionen">
                ...
              </button>
            </div>
          )}
          <div className="week-header">
            <div className="time-spacer">Zeit</div>
            {days.map((day) => (
              <div key={day} className="day-label">
                {day}
              </div>
            ))}
          </div>

          <div className="week-grid">
            {hours.map((hour) => (
              <div key={hour} className="time-row">
                <div className="time-label">{String(hour).padStart(2, '0')}:00</div>
                {days.map((day, dayIndex) => {
                  const cellEntries = entries
                    .filter((entry) => {
                      if (entry.dayIndex !== dayIndex || !visibleColors[entry.color]) {
                        return false
                      }

                      const entryStart = entry.startHour
                      const entryEnd = entryStart + entry.durationHours
                      return entryStart < hour + 1 && entryEnd > hour
                    })
                    .map((entry) => {
                      const entryStart = entry.startHour
                      const entryEnd = entryStart + entry.durationHours
                      const visibleStart = Math.max(entryStart, hour)
                      const visibleEnd = Math.min(entryEnd, hour + 1)

                      return {
                        ...entry,
                        top: (visibleStart - hour) * 100,
                        height: (visibleEnd - visibleStart) * 100
                      }
                    })

                  return (
                    <div key={`${day}-${hour}`} className="time-cell">
                      {cellEntries.map((entry) => (
                        <div
                          key={`${entry.id}-${hour}`}
                          className={`event-block ${entry.color}`}
                          style={{
                            top: `${entry.top}%`,
                            height: `${entry.height}%`,
                            transform: `translateX(${swipeOffsets[entry.id] || 0}px)`
                          }}
                          onPointerDown={(event) => handleSwipeStart(entry.id, event)}
                          onPointerMove={(event) => handleSwipeMove(entry.id, event)}
                          onPointerUp={() => finishSwipe(entry.id)}
                          onPointerCancel={() => finishSwipe(entry.id)}
                        >
                          {entry.title}
                        </div>
                      ))}
                    </div>
                  )
                })}
              </div>
            ))}
          </div>
        </main>
      </div>

      {showCreator && (
        <div
          className="entry-modal-overlay"
          onClick={() => {
            setShowCreator(false)
            resetDraft()
          }}
        >
          <div className="entry-modal" onClick={(event) => event.stopPropagation()}>
            <h2 className="entry-modal-title">Eintrag erstellen</h2>
            <form className="entry-form" onSubmit={createEntry}>
              <input
                className="entry-input title"
                value={draftEntry.title}
                onChange={(event) =>
                  setDraftEntry((prev) => ({
                    ...prev,
                    title: event.target.value
                  }))
                }
                placeholder="Titel"
              />

              <input
                className="entry-input"
                type="date"
                value={draftEntry.date}
                onChange={(event) =>
                  setDraftEntry((prev) => ({
                    ...prev,
                    date: event.target.value
                  }))
                }
              />

              <input
                className="entry-input"
                type="time"
                step="1800"
                value={draftEntry.startTime}
                onChange={(event) =>
                  setDraftEntry((prev) => ({
                    ...prev,
                    startTime: event.target.value
                  }))
                }
              />

              <input
                className="entry-input"
                type="time"
                step="1800"
                value={draftEntry.endTime}
                onChange={(event) =>
                  setDraftEntry((prev) => ({
                    ...prev,
                    endTime: event.target.value
                  }))
                }
              />

              <select
                className="entry-input"
                value={draftEntry.color}
                onChange={(event) =>
                  setDraftEntry((prev) => ({
                    ...prev,
                    color: event.target.value
                  }))
                }
              >
                <option value="sun">Sun</option>
                <option value="mint">Mint</option>
                <option value="gold">Gold</option>
              </select>

              <div className="entry-actions">
                <button
                  type="button"
                  className="entry-cancel"
                  onClick={() => {
                    setShowCreator(false)
                    resetDraft()
                  }}
                >
                  Abbrechen
                </button>
                <button type="submit" className="entry-save">
                  Speichern
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <footer className="footer">
        <Versions />
        <p className="footer-copy">Organicer Wochenansicht</p>
      </footer>
    </div>
  )
}

export default App
