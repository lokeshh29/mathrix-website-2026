import { workshopFee } from '../fees';
import { useState } from 'react'
import { ArrowUpRight, Bot, CalendarDays, MapPin, Sparkles } from 'lucide-react'
import { eventSchedule, eventList } from '../programme'
import ProgrammeHeader from '../components/ProgrammeHeader'
import EventDetails from '../components/EventDetails'

const workshop = {
  title: 'Agentic AI Workshop', date: 'January 23, 2027 · RCC Lab', category: 'Pre-symposium workshop',
  details: {
    fee: `₹${workshopFee} per person`,
    description: 'Explore autonomous reasoning, tool-using agents and modern AI workflows in a hands-on session ahead of Mathrix ’27. The workshop takes place on a separate day from the competitions.'
  }
}

const byId = new Map(eventList.map(event => [event.id, event]))
const sessions = new Map()
for (const slot of eventSchedule) {
  if (!sessions.has(slot.time)) sessions.set(slot.time, [])
  sessions.get(slot.time).push(slot)
}

export default function Schedule() {
  const [selection, select] = useState(null)
  return (
    <div className="container timetable">
      <ProgrammeHeader />
      <div className="roadmap">
        <section className="road-stop date-stop">
          <h2><time dateTime="2027-01-23">23 <em>Jan</em></time><small>Workshop</small></h2>
          <button className="session workshop-row" aria-haspopup="dialog" onClick={() => select({ event: workshop })}>
            <Bot aria-hidden="true" />
            <span>{workshop.title}</span>
            <small><MapPin size={15} aria-hidden="true" />RCC Lab · {workshop.details.fee}</small>
            <ArrowUpRight aria-hidden="true" />
          </button>
        </section>
        <section>
          <div className="road-stop date-stop">
            <h2><time dateTime="2027-02-05">05 <em>Feb</em></time><small>Symposium</small></h2>
            <div className="day-banner"><CalendarDays aria-hidden="true" />Competition day</div>
          </div>
          {Array.from(sessions, ([time, slots]) => (
            <section key={time} className="road-stop time-group">
              <h3>{time}</h3>
              <div className="session-list">
                {slots.map(slot => {
                  const event = byId.get(slot.eventId) || {
                    title: slot.title,
                    category: slot.category,
                    icon: Sparkles,
                    details: { description: slot.description },
                  }
                  const Icon = event.icon || Sparkles
                  return (
                    <button key={slot.eventId + (slot.round || '')} className="session" aria-haspopup="dialog"
                      onClick={() => select({ event, slot })}>
                      <Icon aria-hidden="true" />
                      <span>{event.title}{slot.round && <b>Round {slot.round}</b>}</span>
                      <small><MapPin size={15} aria-hidden="true" />{slot.location}</small>
                      <ArrowUpRight aria-hidden="true" />
                    </button>
                  )
                })}
              </div>
            </section>
          ))}
        </section>
      </div>
      {selection && <EventDetails {...selection} onClose={() => select(null)} />}
    </div>
  )
}
