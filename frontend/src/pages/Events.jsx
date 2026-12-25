import { workshopFee } from '../fees';
import { useEffect, useState } from 'react';
import EventDetails from '../components/EventDetails';
import ProgrammeHeader from '../components/ProgrammeHeader';
import { api, money } from '../api';
import './enrollment.css';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { eventList } from '../programme';

const Events = () => {
    const [selectedEvent, setSelectedEvent] = useState(null);
    const navigate = useNavigate();
    const [catalog, setCatalog] = useState(null);
    const [catalogUnavailable, setCatalogUnavailable] = useState(false);
    useEffect(() => {
        api('/events').then(setCatalog).catch(() => setCatalogUnavailable(true));
    }, []);

    return (
        <div className="container events">
            <ProgrammeHeader />
            {catalog?.mode === 'demo' && <p>Local demo &middot; Sample events and prices</p>}
            {catalog && !catalog.events.length && !eventList.length && <p>Event details coming soon.</p>}
            <div className="mx-grid">
                {catalog?.events.map(event => <article className="mx-panel" key={event._id}>
                    <small>{event.size === 1 ? 'Individual' : 'Team of ' + event.size} · {event.remaining} places left</small>
                    <h2>{event.name}</h2>
                    <p>{event.fee ? money(event.fee) + (event.perMember ? ' per person' : event.size > 1 ? ' per team' : '') : 'Free entry'}</p>
                    {event.cegFee != null && <p>Verified CEG fee · {money(event.cegFee)}</p>}
                    {event.closesAt && <p>Closes {new Date(event.closesAt * 1000).toLocaleString()}</p>}
                    <button disabled={!event.remaining} className="btn btn-primary" onClick={() => navigate('/register?event=' + encodeURIComponent(event._id))}>
                        {event.remaining ? 'Participate' : 'Full'}
                    </button>
                </article>)}
            </div>

            <section className="workshop-feature">
                <div className="workshop-copy">
                    <p><time dateTime="2027-01-23">23 January 2027</time> · RCC Lab · ₹{workshopFee} per person</p>
                    <h2>Agentic AI Workshop</h2>
                    <p>Learn how AI agents reason, choose tools and carry out tasks in a hands-on session.</p>
                    <Link to="/register">Register for the workshop <ArrowUpRight size={18} /></Link>
                </div>
                <svg aria-hidden="true" viewBox="-160 -120 320 240" fill="none">
                    {Array.from({ length: 3 }, (_, arm) => (
                        <g key={arm} transform={`rotate(${arm * 120})`}>
                            {Array.from({ length: 23 }, (_, i) => (
                                <ellipse key={i} cx="54" rx="80" ry={16 + i * 1.55}
                                    transform={`rotate(${i * 2.2 - 24})`} />
                            ))}
                        </g>
                    ))}
                </svg>
            </section>

            <section className="competitions">
                <header>
                    <h2>Competitions</h2>
                    <time dateTime="2027-02-05">5 February 2027</time>
                </header>
                {eventList.map(event => (
                    <button key={event.id} className="competition" aria-haspopup="dialog"
                        onClick={() => setSelectedEvent(event)}>
                        <event.icon size={30} strokeWidth={1.4} aria-hidden="true" />
                        <span className="competition-copy">
                            <strong>{event.title}</strong>
                            <span>{event.description}</span>
                        </span>
                        <span className="competition-meta">
                            <span>{event.category}</span>
                            {event.date.split(' • ')[1] || event.date}
                        </span>
                        <ArrowUpRight size={22} aria-hidden="true" />
                    </button>
                ))}
            </section>
            {catalogUnavailable && <p role="status" className="text-sm text-gray-400">Live availability is currently unavailable.</p>}
            {selectedEvent && <EventDetails event={selectedEvent} onClose={() => setSelectedEvent(null)} />}
        </div>
    );
};

export default Events;
