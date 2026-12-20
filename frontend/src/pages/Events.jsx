import PageArt from '../components/PageArt';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { api, money } from '../checkout';
import './enrollment.css';
import { useNavigate } from 'react-router-dom';
import { Calendar, X, Info, Users, Trophy, FileText, CheckCircle, Lightbulb, Phone, Bot, ArrowRight, Sparkles } from 'lucide-react';
import { eventList } from '../programme';

const formatCoordinator = (entry) => {
    const match = entry.match(/^(.+?)\s*\(([^)]+)\)$/);
    if (!match) return { name: entry, phone: null };
    return { name: match[1].trim(), phone: match[2].trim() };
};

const Events = () => {
    const [selectedEvent, setSelectedEvent] = useState(null);
    const navigate = useNavigate();
    const [catalog, setCatalog] = useState(null);
    const [error, setError] = useState('');
    useEffect(() => {
        api('/events').then(setCatalog).catch(err => setError(err.message));
    }, []);

    useEffect(() => {
        if (!selectedEvent) return;
        const onKeyDown = (e) => {
            if (e.key === 'Escape') setSelectedEvent(null);
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [selectedEvent]);

    return (
        <div className="container mx-auto px-4 events flex flex-col gap-12">
            <header className="route-title">
                <div data-reveal>
                    <h1>Upcoming Events</h1>
                    {error && <p>{error}</p>}
                    {catalog?.mode === 'demo' && <p>Local demo · Sample events and prices</p>}
                    {catalog && !eventList.length && !catalog.events.length && <p>Event details coming soon.</p>}
                </div>
                <PageArt page="events" />
            </header>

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

            {/* Featured Upcoming Workshop (Jan 23, 2027) */}
            <div data-reveal className="w-full">
                <div className="glass-card p-6 sm:p-8 lg:p-10 rounded-2xl border border-[#A6D936]/40 bg-gradient-to-br from-[#28351B]/55 via-[#151B11] to-[#11160E] shadow-[0_0_32px_rgba(166,217,54,0.12)] flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                    <div className="flex flex-col sm:flex-row sm:items-start gap-5 flex-1">
                        <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-[#A6D936]/15 border border-[#A6D936]/40 flex items-center justify-center flex-shrink-0">
                            <Bot className="text-[#A6D936]" size={38} strokeWidth={1.6} />
                        </div>
                        <div className="space-y-2.5">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#080A07] bg-[#A6D936] px-3 py-1 rounded-full">
                                    <Sparkles size={12} /> Happening First • Workshop
                                </span>
                                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C4E875] bg-black/35 border border-[#A6D936]/30 px-3 py-1 rounded-full">
                                    <Calendar size={12} className="text-[#A6D936]" /> January 23, 2027
                                </span>
                                <span className="inline-flex items-center text-xs font-bold text-[#080A07] bg-[#C4E875] px-3 py-1 rounded-full">
                                    ₹150 / Person
                                </span>
                            </div>
                            <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
                                Agentic AI Workshop
                            </h2>
                            <p className="text-gray-300 text-base sm:text-lg max-w-3xl leading-relaxed">
                                Kick off Mathrix&apos;27 with our hands-on pre-symposium workshop on Agentic AI —
                                covering autonomous reasoning, tool-using agents, and modern AI workflows.
                                Held separately on Jan 23 with no clash against Feb 5 events.
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-col sm:flex-row lg:flex-col gap-3 flex-shrink-0">
                        <button
                            onClick={() => navigate('/register')}
                            className="btn btn-primary px-7 py-3.5 text-base font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap"
                        >
                            Register Now <ArrowRight size={18} />
                        </button>
                    </div>
                </div>
            </div>
            {/* Events Grid */}
            <div className="w-full">
                <div className="event-directory">
                    {eventList.map(event => (
                        <div data-reveal
                            key={event.id}
                            onClick={() => setSelectedEvent(event)}
                            className="glass-card overflow-hidden group hover:border-purple-500/50 cursor-pointer w-full md:w-[45%] lg:w-[30%]"
                        >
                            <div className="event-symbol"><event.icon aria-hidden="true" size={38} strokeWidth={1.5}/><span>{event.category}</span></div>

                            <div className="event-info">
                                <h3 className={`text-2xl font-bold mb-2 group-hover:${event.color}`}>{event.title}</h3>
                                <p className="text-gray-400 text-sm">{event.description}</p>

                                <div className="event-meta">
                                    <div className="flex items-start gap-2">
                                        <Calendar size={16} className="text-[#A6D936] mt-0.5 flex-shrink-0" />
                                        <div className="flex flex-col leading-snug">
                                            <span>{event.date.split(' • ')[0]}</span>
                                            {event.date.split(' • ')[1] && (
                                                <span className="text-gray-400">{event.date.split(' • ')[1]}</span>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setSelectedEvent(event);
                                    }}
                                    className={`w-full mt-6 btn btn-outline group-hover:bg-white/10 group-hover:text-white flex items-center justify-center gap-2 border-white/10`}
                                >
                                    <Info size={18} />
                                    View Details & Register
                                </button>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Event Details Modal (Portaled to document.body to stay above fixed Navbar) */}
                {selectedEvent && createPortal(
                    <div
                        className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6 event-overlay"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="event-modal-title"
                    >
                        <div
                            onClick={() => setSelectedEvent(null)}
                            className="absolute inset-0 bg-black/80 backdrop-blur-md"
                        />
                        <div
                            className="relative bg-[#151B11] border border-[#A6D936]/30 w-full max-w-5xl max-h-[85vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden"
                        >
                            {/* Fixed Close Button */}
                            <button
                                onClick={() => setSelectedEvent(null)}
                                aria-label="Close event details"
                                className="absolute top-4 right-4 z-30 p-2.5 bg-[#080A07]/85 text-white hover:bg-[#A6D936] hover:text-[#080A07] rounded-full shadow-xl border border-[#A6D936]/40 transition-colors cursor-pointer"
                            >
                                <X size={20} strokeWidth={2.5} />
                            </button>

                            {/* Scrollable Content */}
                            <div data-lenis-prevent className="overflow-y-auto flex-1 scrollbar-hide">
                                {/* Modal Header */}
                                <div className="px-6 sm:px-8 pt-8 pb-6 relative flex-shrink-0 bg-gradient-to-b from-[#28351B]/55 to-[#151B11] border-b border-white/10 flex flex-col sm:flex-row sm:items-center gap-5">
                                    <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-[#080A07]/60 border border-[#A6D936]/30 flex items-center justify-center flex-shrink-0">
                                        <selectedEvent.icon className="w-9 h-9 sm:w-11 sm:h-11 text-[#A6D936]" />
                                    </div>

                                    <div className="pr-10">
                                        <div className="flex flex-wrap items-center gap-2 mb-2">
                                            <span className="bg-[#A6D936]/15 text-[#C4E875] border border-[#A6D936]/35 px-3 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider">
                                                {selectedEvent.category}
                                            </span>
                                            <span className="inline-flex items-center gap-1.5 text-xs text-gray-300 bg-white/5 border border-white/10 px-3 py-0.5 rounded-full">
                                                <Calendar size={12} className="text-[#A6D936]" />
                                                {selectedEvent.date}
                                            </span>
                                        </div>
                                        <h2 id="event-modal-title" className="text-3xl sm:text-4xl font-bold text-white leading-tight">
                                            {selectedEvent.title}
                                        </h2>
                                    </div>
                                </div>

                                {/* Modal Content Body */}
                                <div className="p-6 sm:p-8 space-y-8">
                                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
                                        <div className="lg:col-span-2 space-y-6">
                                            <section>
                                                <h3 className="text-lg font-bold text-[#A6D936] mb-2.5 flex items-center gap-2">
                                                    <FileText size={18} /> Description
                                                </h3>
                                                <p className="text-gray-200 leading-relaxed text-base sm:text-lg">{selectedEvent.details.description}</p>
                                            </section>

                                            {selectedEvent.details.rounds.length > 0 && (
                                                <section>
                                                    <h3 className="text-lg font-bold text-[#A6D936] mb-3 flex items-center gap-2">
                                                        <CheckCircle size={18} /> Rounds
                                                    </h3>
                                                    <div className="space-y-3">
                                                        {selectedEvent.details.rounds.map((round, idx) => (
                                                            <div key={idx} className="bg-white/5 p-4 rounded-xl border border-white/10">
                                                                <h4 className="font-bold text-white mb-1">{round.title}</h4>
                                                                <p className="text-gray-300 text-sm leading-relaxed">{round.desc}</p>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </section>
                                            )}

                                            {selectedEvent.details.rules.length > 0 && (
                                                <section>
                                                    <h3 className="text-lg font-bold text-[#A6D936] mb-3 flex items-center gap-2">
                                                        <Info size={18} /> Rules & Guidelines
                                                    </h3>
                                                    <ul className="space-y-2 text-gray-300 text-sm sm:text-base">
                                                        {selectedEvent.details.rules.map((rule, idx) => (
                                                            <li key={idx} className="flex items-start gap-2.5">
                                                                <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#A6D936] flex-shrink-0" />
                                                                <span className="leading-relaxed">{rule}</span>
                                                            </li>
                                                        ))}
                                                    </ul>
                                                </section>
                                            )}

                                            {selectedEvent.details.topics && selectedEvent.details.topics.length > 0 && (
                                                <section>
                                                    <h3 className="text-lg font-bold text-[#A6D936] mb-3 flex items-center gap-2">
                                                        <Lightbulb size={18} /> Presentation Themes
                                                    </h3>
                                                    <div className="space-y-4">
                                                        {selectedEvent.details.topics.map((topicGroup, idx) => (
                                                            <div key={idx} className="bg-white/5 p-4 rounded-xl border border-white/10">
                                                                <h4 className="font-bold text-white mb-2 underline decoration-[#A6D936]/50 underline-offset-4">{topicGroup.category}</h4>
                                                                <ul className="list-none space-y-2 text-gray-300">
                                                                    {topicGroup.themes.map((theme, tIdx) => (
                                                                        <li key={tIdx} className="text-sm pl-2 border-l-2 border-gray-700">{theme}</li>
                                                                    ))}
                                                                </ul>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </section>
                                            )}

                                            {selectedEvent.details.note && (
                                                <section className="bg-yellow-500/10 border border-yellow-500/25 p-4 rounded-xl">
                                                    <h3 className="text-base font-bold text-yellow-400 mb-1.5 flex items-center gap-2">
                                                        <Info size={17} /> Note
                                                    </h3>
                                                    <p className="text-gray-200 text-sm leading-relaxed">
                                                        {selectedEvent.details.note}
                                                    </p>
                                                </section>
                                            )}

                                            {selectedEvent.details.disqualification && selectedEvent.details.disqualification.length > 0 && (
                                                <section>
                                                    <h3 className="text-lg font-bold text-red-400 mb-3 flex items-center gap-2">
                                                        <X size={18} /> Disqualification Clauses
                                                    </h3>
                                                    <ul className="list-disc list-inside space-y-2 text-gray-300">
                                                        {selectedEvent.details.disqualification.map((item, idx) => (
                                                            <li key={idx} className="marker:text-red-500">{item}</li>
                                                        ))}
                                                    </ul>
                                                </section>
                                            )}
                                        </div>

                                        {/* Sidebar Info */}
                                        <div className="space-y-5">
                                            <div className="bg-white/5 p-5 rounded-xl border border-white/10 space-y-5">
                                                <div className="flex items-start gap-3.5">
                                                    <Users className="text-[#A6D936] mt-0.5 flex-shrink-0" size={19} />
                                                    <div>
                                                        <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Team Size</h4>
                                                        <p className="text-white font-medium mt-0.5">{selectedEvent.details.teamSize}</p>
                                                    </div>
                                                </div>
                                                <div className="flex items-start gap-3.5">
                                                    <Trophy className="text-yellow-400 mt-0.5 flex-shrink-0" size={19} />
                                                    <div>
                                                        <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Prize Pool</h4>
                                                        <p className="text-white font-medium mt-0.5">{selectedEvent.details.prize}</p>
                                                    </div>
                                                </div>
                                                <div className="flex items-start gap-3.5">
                                                    <Phone className="text-[#C4E875] mt-0.5 flex-shrink-0" size={19} />
                                                    <div className="min-w-0 flex-1">
                                                        <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">
                                                            {selectedEvent.details.coordinators ? 'Coordinators' : 'Coordinator'}
                                                        </h4>
                                                        <div className="space-y-2">
                                                            {(selectedEvent.details.coordinators || [selectedEvent.details.coordinator]).map((coord, idx) => {
                                                                const { name, phone } = formatCoordinator(coord);
                                                                return (
                                                                    <div key={idx} className="text-sm">
                                                                        <div className="text-white font-medium">{name}</div>
                                                                        {phone && (
                                                                            <a
                                                                                href={`tel:${phone.replace(/\s+/g, '')}`}
                                                                                className="text-[#C4E875] hover:text-[#A6D936] text-xs font-mono whitespace-nowrap transition-colors"
                                                                            >
                                                                                {phone}
                                                                            </a>
                                                                        )}
                                                                    </div>
                                                                );
                                                            })}
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>

                                            <button
                                                onClick={() => {
                                                    const eventId = selectedEvent.id;
                                                    setSelectedEvent(null);
                                                    navigate('/register?event=' + encodeURIComponent(eventId));
                                                }}
                                                className="w-full py-3.5 btn btn-primary text-lg font-bold shadow-lg"
                                            >
                                                Register Now
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>,
                    document.body
                )}
            </div>
        </div>
    );
};

export default Events;
