import { Link } from 'react-router-dom'
import { ArrowUpRight, X } from 'lucide-react'
import Modal from './Modal'

function Coordinator({ contact }) {
  const match = contact.match(/^(.+?)\s*\(([^)]+)\)$/)
  if (!match) return <p>{contact}</p>
  return <p>{match[1]}<br /><a href={'tel:' + match[2].replace(/\s/g, '')}>{match[2]}</a></p>
}

export default function EventDetails({ event, slot, onClose }) {
  const { details, title, category, id } = event
  const date = slot ? 'Feb 5, 2027 · ' + slot.time : event.date
  const contacts = details.coordinators || (details.coordinator ? [details.coordinator] : [])
  return (
    <Modal label={title} className="event-sheet" onClose={onClose}>
      <article>
        <button className="sheet-close" onClick={onClose} aria-label="Close event details"><X /></button>
        <header>
          <p className="event-category">{category}{slot?.round && ' · Round ' + slot.round}</p>
          <h2 id="event-modal-title">{title}</h2>
          <p>{date}{slot && ' · ' + slot.location}</p>
        </header>
        <div className="sheet-body">
          <div>
            {slot?.round && <p className="round-note">Round {slot.round} · {slot.description}</p>}
            <p>{details.description}</p>
            {details.rounds?.map(round => <section key={round.title}>
              <h3>{round.title}</h3><p>{round.desc}</p>
            </section>)}
            {details.topics?.map(group => <section key={group.category}>
              <h3>{group.category}</h3><ul>{group.themes.map(t => <li key={t}>{t}</li>)}</ul>
            </section>)}
            {details.rules?.length > 0 && <section><h3>Rules</h3>
              <ul>{details.rules.map(rule => <li key={rule}>{rule}</li>)}</ul>
            </section>}
            {details.note && <section><h3>Note</h3><p>{details.note}</p></section>}
            {details.disqualification?.length > 0 && <section><h3>Disqualification</h3>
              <ul>{details.disqualification.map(item => <li key={item}>{item}</li>)}</ul>
            </section>}
          </div>
          <aside>
            <Link className="btn btn-primary" to={id ? '/register?event=' + encodeURIComponent(id) : '/register'}>
              Register now <ArrowUpRight size={18} />
            </Link>
            {details.fee && <><h3>Fee</h3><p>{details.fee}</p></>}
            {details.teamSize && <><h3>Team size</h3><p>{details.teamSize}</p></>}
            {details.prize && <><h3>Prize pool</h3><p>{details.prize}</p></>}
            {contacts.length > 0 && <><h3>Coordinators</h3>
              {contacts.map(contact => <Coordinator key={contact} contact={contact} />)}</>}
          </aside>
        </div>
      </article>
    </Modal>
  )
}
