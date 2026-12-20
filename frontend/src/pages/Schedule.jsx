import { Bot, Calendar, MapPin, Users } from 'lucide-react';
import { eventSchedule } from '../programme';

const Schedule = () => {
    return (
        <div className="min-h-screen pt-24 pb-20 relative overflow-hidden">
            <div className="container mx-auto px-4 relative z-10">
                {/* Header */}
                <header className="route-title">
                    <div data-reveal className="text-center mb-20">
                        <h1 className="text-5xl md:text-7xl font-bold mb-6 bg-clip-text text-transparent bg-gradient-to-r from-purple-400 via-pink-400 to-cyan-400">
                            Event Timeline
                        </h1>
                        <p className="text-xl text-gray-400 max-w-2xl mx-auto">
                            {eventSchedule.length ? 'A curated journey through knowledge, innovation, and fun.' : 'Schedule coming soon.'}
                        </p>
                    </div>
                </header>

                {/* --- Section 0: Pre-Symposium Workshop --- */}
                <div className="mb-16">
                    <div data-reveal className="day-heading">
                        <div className="h-12 w-2 bg-gradient-to-b from-[#A6D936] to-[#28351B] rounded-full"></div>
                        <div>
                            <h2 className="text-3xl font-bold text-white">Pre-Symposium Workshop</h2>
                            <p className="text-[#A6D936]">January 23, 2027</p>
                        </div>
                    </div>

                    <div data-reveal className="max-w-4xl mx-auto">
                        <div className="glass-card p-6 sm:p-7 rounded-2xl border border-[#A6D936]/35 bg-[#151B11]/90 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                            <div className="flex items-start gap-4">
                                <div className="w-12 h-12 rounded-xl bg-[#A6D936]/15 border border-[#A6D936]/35 flex items-center justify-center flex-shrink-0">
                                    <Bot className="text-[#A6D936]" size={24} />
                                </div>
                                <div>
                                    <div className="flex flex-wrap items-center gap-2 mb-1.5">
                                        <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#A6D936]/15 text-[#C4E875] border border-[#A6D936]/30">
                                            Workshop
                                        </span>
                                        <span className="inline-flex items-center gap-1 text-xs font-mono text-gray-300">
                                            <Calendar size={12} className="text-[#A6D936]" /> Jan 23, 2027
                                        </span>
                                    </div>
                                    <h3 className="text-2xl font-bold text-white mb-1">Agentic AI Workshop</h3>
                                    <p className="text-gray-300 text-sm leading-relaxed">
                                        Hands-on session on Agentic AI — autonomous reasoning, tool-using agents, and modern AI workflows.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* --- Section 1: Main Event --- */}
                <div>
                    <div data-reveal
                        className="day-heading"
                    >
                        <div className="h-12 w-2 bg-gradient-to-b from-purple-400 to-pink-400 rounded-full"></div>
                        <div>
                            <h2 className="text-3xl font-bold text-white">The Main Event</h2>
                            <p className="text-purple-400">February 5, 2027</p>
                        </div>
                    </div>

                    {eventSchedule.length > 0 && <div className="agenda relative max-w-4xl mx-auto">
                        {/* Timeline Spine */}
                        <div className="absolute left-4 md:left-1/2 top-0 bottom-0 w-px bg-gradient-to-b from-purple-500/50 via-pink-500/20 to-transparent"></div>

                        {eventSchedule.map((event, index) => {
                            const isEven = index % 2 === 0;
                            return (
                                <div data-reveal
                                    key={index}
                                    className={`relative flex items-center gap-8 mb-12 md:mb-16 ${isEven ? 'md:flex-row' : 'md:flex-row-reverse text-right'}`}
                                >
                                    {/* Time Card (Desktop only - alternates) */}
                                    <div className={`hidden md:flex w-1/2 flex-col justify-center ${isEven ? 'text-right items-end pr-12' : 'text-left items-start pl-12'}`}>
                                        <div className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-br from-white to-white/20">
                                            {event.time.split(' – ')[0]}
                                        </div>
                                        <div className={`text-sm tracking-widest uppercase font-bold text-purple-400`}>
                                            {event.time.split(' – ')[1]}
                                        </div>
                                    </div>

                                    {/* Center Node */}
                                    <div className="absolute left-4 md:left-1/2 -translate-x-1/2 w-4 h-4 bg-purple-500 rounded-full shadow-[0_0_20px_rgba(168,85,247,0.6)] border-4 border-[#0a0a1a] z-10 flex-shrink-0"></div>

                                    {/* Event Card */}
                                    <div className="flex-1 ml-12 md:ml-0 md:w-1/2">
                                        <div className={`glass-card p-6 border-l-4 ${isEven ? 'border-l-purple-500' : 'md:border-l-0 md:border-r-4 md:border-r-pink-500 border-l-purple-500'} hover:bg-white/5 group`}>
                                            <div className={`flex flex-col ${isEven ? 'md:items-end' : 'md:items-start'}`}>
                                                {/* Mobile Time */}
                                                <span className="md:hidden text-purple-400 font-bold mb-2 block">{event.time}</span>

                                                <h3 className="text-xl font-bold text-white mb-2 group-hover:text-purple-300">{event.title}</h3>
                                                <p className="text-gray-400 text-sm leading-relaxed mb-3">
                                                    {event.description}
                                                </p>
                                                <div className={`flex flex-col gap-2 text-xs font-mono text-gray-500 ${isEven ? 'md:items-end' : 'md:items-start'}`}>
                                                    <div className="flex items-center gap-4">
                                                        <span className="flex items-center gap-1"><MapPin size={12} /> {event.location}</span>
                                                        <span className={`px-2 py-0.5 rounded ${event.category === 'Break' ? 'bg-orange-500/10 text-orange-400' : 'bg-purple-500/10 text-purple-400'}`}>
                                                            {event.category}
                                                        </span>
                                                    </div>
                                                    {event.coordinator && (
                                                        <span className="text-gray-600 flex items-center gap-1">
                                                            <Users size={12} /> {event.coordinator}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>}
                </div>
            </div>
        </div>
    );
};

export default Schedule;
