import { workshopFee } from '../fees';
import PageArt from '../components/PageArt';
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Bot, Calendar, ArrowRight, Sparkles } from 'lucide-react';

const Workshops = () => {
    const navigate = useNavigate();

    return (
        <div className="container mx-auto px-4 py-12">
            <header className="route-title">
                <div data-reveal className="text-center mb-16">
                    <h1 className="text-4xl md:text-6xl font-bold mb-4">Workshops</h1>
                    <p className="text-gray-400 max-w-2xl mx-auto">
                        Deep dive into the world of technology and mathematics with our hands-on workshops.
                    </p>
                </div>
                <PageArt page="workshops" />
            </header>

            <div className="max-w-3xl mx-auto">
                <div
                    data-reveal
                    className="glass-card p-6 sm:p-8 rounded-2xl border border-[#92c7aa]/30 bg-[#15251e]/90 space-y-6"
                >
                    <div className="flex flex-wrap items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-xl bg-[#92c7aa]/15 border border-[#92c7aa]/35 flex items-center justify-center">
                                <Bot className="text-[#92c7aa]" size={26} />
                            </div>
                            <div>
                                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#c0dacb] bg-[#92c7aa]/10 border border-[#92c7aa]/30 px-2.5 py-0.5 rounded-full">
                                    <Sparkles size={12} /> Pre-Symposium Workshop
                                </span>
                                <h2 className="text-2xl sm:text-3xl font-bold text-white mt-1">
                                    Agentic AI Workshop
                                </h2>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <div className="inline-flex items-center gap-2 text-sm font-medium text-[#c0dacb] bg-black/30 border border-white/10 px-3.5 py-1.5 rounded-full">
                                <Calendar size={15} className="text-[#92c7aa]" />
                                January 23, 2027
                            </div>
                            <span className="inline-flex items-center text-sm font-bold text-[#090e0c] bg-[#92c7aa] px-3.5 py-1.5 rounded-full">
                                ₹{workshopFee} / Person
                            </span>
                        </div>
                    </div>

                    <p className="text-gray-300 leading-relaxed">
                        A hands-on session exploring Agentic AI — autonomous reasoning, tool-using agents,
                        and modern AI workflows. Open to students looking to build practical agentic systems
                        ahead of Mathrix&apos;27.
                    </p>

                    <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-white/10">
                        <span className="text-xs text-gray-400">
                            Separate date from the Feb 5 symposium — no time clash with any competition.
                        </span>
                        <button
                            onClick={() => navigate('/register')}
                            className="btn btn-primary px-6 py-2.5 text-sm font-bold inline-flex items-center gap-2"
                        >
                            Register Now <ArrowRight size={16} />
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Workshops;
