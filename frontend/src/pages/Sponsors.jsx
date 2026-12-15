import PageArt from '../components/PageArt';
import React from 'react';

const sponsorCategories = [
    { title: 'TITLE SPONSOR', color: 'text-purple-400', border: 'border-purple-500/30', sponsors: [] },
    { title: 'CO SPONSOR', color: 'text-indigo-400', border: 'border-indigo-500/30', sponsors: [] },
    { title: 'ASSOCIATE SPONSOR', color: 'text-blue-400', border: 'border-blue-500/30', sponsors: [] },
    { title: 'POWERED BY SPONSOR', color: 'text-cyan-400', border: 'border-cyan-500/30', sponsors: [] },
    { title: 'APPAREL', color: 'text-pink-400', border: 'border-pink-500/30', sponsors: [] },
    { title: 'PRIZE', color: 'text-yellow-400', border: 'border-yellow-500/30', sponsors: [] },
    { title: 'WORKSHOP', color: 'text-orange-400', border: 'border-orange-500/30', sponsors: [] },
    { title: 'TECHNOLOGY', color: 'text-emerald-400', border: 'border-emerald-500/30', sponsors: [] },
    { title: 'GUEST LECTURERS', color: 'text-teal-400', border: 'border-teal-500/30', sponsors: [] },
    { title: 'GIFTING/MEMENTO', color: 'text-rose-400', border: 'border-rose-500/30', sponsors: [] },
    { title: 'EVENT', color: 'text-green-400', border: 'border-green-500/30', sponsors: [] },
    { title: 'COUPON/KIT', color: 'text-lime-400', border: 'border-lime-500/30', sponsors: [] },
    { title: 'BEVERAGES', color: 'text-amber-400', border: 'border-amber-500/30', sponsors: [] },
    { title: 'PRINTING', color: 'text-slate-400', border: 'border-slate-500/30', sponsors: [] },
    { title: 'BANNER PARTNER', color: 'text-fuchsia-400', border: 'border-fuchsia-500/30', sponsors: [] },
];

const Sponsors = () => {
    const activeCategories = sponsorCategories.filter(cat => cat.sponsors.length > 0);

    return (
        <div className="container mx-auto px-4 py-12 text-center">
            <header className="route-title"><div><h1 data-reveal
                className="text-4xl md:text-6xl font-bold mb-4"
            >
                Our Sponsors
            </h1>
            <p className="text-gray-400 mb-16 max-w-2xl mx-auto">
                We are proud to be supported by industry leaders who believe in the power of mathematics and technology.
            </p></div><PageArt page="sponsors" /></header>

            {activeCategories.length === 0 ? (
                <div className="flex justify-center">
                    <div data-reveal
                        className="glass-card p-10 w-full max-w-md flex flex-col items-center justify-center bg-white/5 border border-pink-500/30"
                    >
                        <span className="text-2xl font-bold text-pink-300 tracking-wide mb-2">Coming Soon</span>
                        <span className="text-sm text-gray-400">
                            Sponsor details will be announced soon.
                        </span>
                    </div>
                </div>
            ) : (
                <div className="space-y-16">
                    {activeCategories.map((category, index) => (
                    <div data-reveal
                        key={index}
                    >
                        <h2 className={`text-2xl font-bold mb-8 uppercase tracking-widest flex items-center justify-center gap-4 ${category.color}`}>
                            <span className={`h-px w-10 bg-current opacity-50`}></span>
                            {category.title}
                            <span className={`h-px w-10 bg-current opacity-50`}></span>
                        </h2>

                        <div className="flex flex-wrap justify-center gap-8">
                            {category.sponsors && category.sponsors.length > 0 ? (
                                category.sponsors.map((sponsor, idx) => (
                                    <a data-reveal
                                        key={idx}
                                        href={sponsor.link}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className={`glass-card p-4 w-80 h-48 flex flex-col items-center justify-center bg-white/5 hover:bg-white/10 border ${category.border} border-opacity-30 group`}
                                    >
                                        {sponsor.logo ? (
                                            <div className="w-full h-32 flex items-center justify-center mb-2 overflow-hidden rounded-lg bg-white/90 p-2">
                                                <img src={sponsor.logo} alt={sponsor.name} className="max-w-full max-h-full object-contain" />
                                            </div>
                                        ) : (
                                            <div className="w-full h-32 flex items-center justify-center mb-2 bg-white/5 rounded-lg border border-white/10">
                                                <span className="text-gray-500 text-sm">Logo Coming Soon</span>
                                            </div>
                                        )}
                                        <span className={`text-lg font-bold ${category.color} drop-shadow-[0_0_10px_rgba(255,255,255,0.2)]`}>{sponsor.name}</span>
                                    </a>
                                ))
                            ) : (
                                <div data-reveal
                                    className={`glass-card p-8 w-80 h-40 flex items-center justify-center bg-white/5 hover:bg-white/10 border ${category.border} border-opacity-30`}
                                >
                                    <span className="text-lg font-medium text-gray-500 italic">Coming Soon</span>
                                </div>
                            )}
                        </div>
                    </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default Sponsors;
