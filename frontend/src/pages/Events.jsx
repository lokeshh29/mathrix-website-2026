import PageArt from '../components/PageArt';
import { useEffect, useState } from 'react';
import { api, money } from '../checkout';
import './enrollment.css';
import { useNavigate } from 'react-router-dom';
import { Calendar, Clock, X, Info, Users, Trophy, FileText, CheckCircle, Lightbulb } from 'lucide-react';
import { eventList } from '../programme';

const Events = () => {
    const [selectedEvent, setSelectedEvent] = useState(null);
    const navigate = useNavigate();
    const [catalog, setCatalog] = useState(null);
    const [error, setError] = useState('');
    useEffect(() => {
        api('/events').then(setCatalog).catch(err => setError(err.message));
    }, []);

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
                                    <div className="flex items-center gap-2">
                                        <Calendar size={16} className="text-purple-400" />
                                        <span>{event.date}</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Clock size={16} className="text-green-400" />
                                        <span>
                                            {(event.details.coordinators ? event.details.coordinators[0] : event.details.coordinator).split('(')[0].trim()}
                                            {event.details.coordinators && event.details.coordinators.length > 1 && ' +'}
                                        </span>
                                    </div>
                                </div>

                                <button
                                    onClick={() => setSelectedEvent(event)}
                                    className={`w-full mt-6 btn btn-outline group-hover:bg-white/10 group-hover:text-white flex items-center justify-center gap-2 border-white/10`}
                                >
                                    <Info size={18} />
                                    View Details & Register
                                </button>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Event Details Modal */}
                    {selectedEvent && (
                        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 event-overlay">
                            <div data-reveal
                                onClick={() => setSelectedEvent(null)}
                                className="absolute inset-0 bg-black/80 backdrop-blur-sm"
                            />
                            <div data-reveal
                                className="relative bg-[#0f0518] border border-purple-500/30 w-full max-w-5xl max-h-[75vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden my-auto"
                            >
                                {/* Fixed Close Button - High Z-Index & Contrast */}
                                <button
                                    onClick={() => setSelectedEvent(null)}
                                    className="absolute top-4 right-4 z-[9999] p-2 bg-white text-black hover:bg-gray-200 rounded-full shadow-xl border-2 border-purple-500"
                                >
                                    <X size={24} strokeWidth={3} />
                                </button>

                                {/* Scrollable Content */}
                                <div data-lenis-prevent className="overflow-y-auto flex-1 scrollbar-hide">
                                    {/* Modal Header Icon */}
                                    <div className="h-64 relative flex-shrink-0 bg-gradient-to-b from-gray-900 to-[#0f0518] flex items-center justify-center">
                                        <div className={`absolute inset-0 opacity-10 ${selectedEvent.color} blur-[100px]`} />
                                        <selectedEvent.icon className={`w-32 h-32 ${selectedEvent.color} drop-shadow-[0_0_30px_rgba(255,255,255,0.2)]`} />

                                        <div className="absolute bottom-6 left-6 z-20">
                                            <span className="bg-white/10 backdrop-blur-md border border-white/20 px-3 py-1 rounded-full text-xs font-bold uppercase shadow-lg mb-2 inline-block">
                                                {selectedEvent.category}
                                            </span>
                                            <h2 className="text-4xl md:text-5xl font-bold text-white mb-2">{selectedEvent.title}</h2>
                                        </div>
                                    </div>

                                    {/* Modal Content Body */}
                                    <div className="p-8 space-y-8">
                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                            <div className="md:col-span-2 space-y-6">
                                                <section>
                                                    <h3 className="text-xl font-bold text-purple-400 mb-3 flex items-center gap-2">
                                                        <FileText size={20} /> Description
                                                    </h3>
                                                    <p className="text-gray-300 leading-relaxed text-lg">{selectedEvent.details.description}</p>
                                                </section>

                                                {selectedEvent.details.rounds.length > 0 && (
                                                    <section>
                                                        <h3 className="text-xl font-bold text-purple-400 mb-3 flex items-center gap-2">
                                                            <CheckCircle size={20} /> Rounds
                                                        </h3>
                                                        <div className="space-y-4">
                                                            {selectedEvent.details.rounds.map((round, idx) => (
                                                                <div key={idx} className="bg-white/5 p-4 rounded-xl border border-white/10">
                                                                    <h4 className="font-bold text-white mb-1">{round.title}</h4>
                                                                    <p className="text-gray-400 text-sm">{round.desc}</p>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    </section>
                                                )}

                                                {selectedEvent.details.rules.length > 0 && (
                                                    <section>
                                                        <h3 className="text-xl font-bold text-purple-400 mb-3 flex items-center gap-2">
                                                            <Info size={20} /> Rules & Guidelines
                                                        </h3>
                                                        <ul className="list-disc list-inside space-y-2 text-gray-300">
                                                            {selectedEvent.details.rules.map((rule, idx) => (
                                                                <li key={idx} className="marker:text-purple-500">{rule}</li>
                                                            ))}
                                                        </ul>
                                                    </section>
                                                )}

                                                {selectedEvent.details.topics && selectedEvent.details.topics.length > 0 && (
                                                    <section>
                                                        <h3 className="text-xl font-bold text-blue-400 mb-3 flex items-center gap-2">
                                                            <Lightbulb size={20} /> Presentation Themes
                                                        </h3>
                                                        <div className="space-y-4">
                                                            {selectedEvent.details.topics.map((topicGroup, idx) => (
                                                                <div key={idx} className="bg-white/5 p-4 rounded-xl border border-white/10">
                                                                    <h4 className="font-bold text-white mb-2 underline decoration-blue-500/50 underline-offset-4">{topicGroup.category}</h4>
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
                                                    <section className="bg-yellow-500/10 border border-yellow-500/20 p-4 rounded-xl">
                                                        <h3 className="text-lg font-bold text-yellow-400 mb-2 flex items-center gap-2">
                                                            <Info size={18} /> Note
                                                        </h3>
                                                        <p className="text-gray-300 text-sm">
                                                            {selectedEvent.details.note}
                                                        </p>
                                                    </section>
                                                )}

                                                {selectedEvent.details.disqualification && selectedEvent.details.disqualification.length > 0 && (
                                                    <section>
                                                        <h3 className="text-xl font-bold text-red-400 mb-3 flex items-center gap-2">
                                                            <X size={20} /> Disqualification Clauses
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
                                            <div className="space-y-6">
                                                <div className="bg-white/5 p-6 rounded-xl border border-white/10 space-y-4">
                                                    <div className="flex items-start gap-4">
                                                        <Users className="text-pink-400 mt-1" size={20} />
                                                        <div>
                                                            <h4 className="text-sm font-bold text-gray-400 uppercase tracking-wider">Team Size</h4>
                                                            <p className="text-white font-medium">{selectedEvent.details.teamSize}</p>
                                                        </div>
                                                    </div>
                                                    <div className="flex items-start gap-4">
                                                        <Trophy className="text-yellow-400 mt-1" size={20} />
                                                        <div>
                                                            <h4 className="text-sm font-bold text-gray-400 uppercase tracking-wider">Prize Pool</h4>
                                                            <p className="text-white font-medium">{selectedEvent.details.prize}</p>
                                                        </div>
                                                    </div>
                                                    <div className="flex items-start gap-4">
                                                        <Users className="text-green-400 mt-1" size={20} />
                                                        <div>
                                                            <h4 className="text-sm font-bold text-gray-400 uppercase tracking-wider">Coordinator</h4>
                                                            {selectedEvent.details.coordinators ? (
                                                                <ul className="text-white font-medium list-disc list-inside">
                                                                    {selectedEvent.details.coordinators.map((coord, idx) => (
                                                                        <li key={idx}>{coord}</li>
                                                                    ))}
                                                                </ul>
                                                            ) : (
                                                                <p className="text-white font-medium">{selectedEvent.details.coordinator}</p>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>

                                                <button
                                                    onClick={() => navigate('/register?event=' + encodeURIComponent(selectedEvent.id))}
                                                    className="w-full py-4 btn btn-primary text-xl font-bold shadow-lg shadow-purple-500/20"
                                                >
                                                    Register Now
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
            </div>
        </div>
    );
};

export default Events;
