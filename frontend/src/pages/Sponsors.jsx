import React from 'react';

import aeccLogo from '../assets/aecc_logo.jpeg';
import radiolinqLogo from '../assets/Radiolinq Logo.png';
import vertexLogo from '../assets/Vertex Logo.jpg.jpeg';
import dsnlLogo from '../assets/dsnl.jpeg';
import dynarchLogo from '../assets/dynarch_logo.jpeg';
import agentsFactoryLogo from '../assets/agents_factory_logo.png.jpeg';
import rajamsLogo from '../assets/Rajams.png';
import eliteLogo from '../assets/elite_logo.jpeg';
import topperfyLogo from '../assets/topperfy ai logo.jpeg';
import spaceAirLogo from '../assets/space_air logo.jpeg';

const sponsorCategories = [
    {
        title: 'APPAREL',
        sponsors: [
            { name: 'Topperifyai', logo: topperfyLogo, link: '#' },
            { name: 'Space Air', logo: spaceAirLogo, link: '#' },
        ],
    },
    {
        title: 'TECHNOLOGY',
        sponsors: [
            { name: 'AECC Study Abroad', logo: aeccLogo, link: '#' },
            { name: 'Radiolinq', logo: radiolinqLogo, link: '#' },
            { name: 'Vertex', logo: vertexLogo, link: '#' },
            { name: 'Door Sabha Nigam limited', logo: dsnlLogo, link: '#' },
        ],
    },
    {
        title: 'EVENT',
        sponsors: [
            { name: 'Agents Factory', logo: agentsFactoryLogo, link: '#' },
            { name: 'Dynarch Studio', logo: dynarchLogo, link: '#' },
        ],
    },
    {
        title: 'PRINTING',
        sponsors: [
            { name: 'Rajams Digital Offset Prints', logo: rajamsLogo, link: '#' },
        ],
    },
    {
        title: 'BANNER PARTNER',
        sponsors: [
            { name: 'Elite Flex Print', logo: eliteLogo, link: '#' },
        ],
    },
];

const allPreviousSponsors = sponsorCategories.flatMap((cat) =>
    cat.sponsors.map((s) => ({ ...s, category: cat.title }))
);

const Sponsors = () => {
    return (
        <div className="container mx-auto px-4 py-12 text-center">
            <style>{`
                @keyframes sponsor-marquee {
                    0% { transform: translateX(0); }
                    100% { transform: translateX(-50%); }
                }
                .sponsor-marquee-track {
                    display: flex;
                    width: max-content;
                    animation: sponsor-marquee 32s linear infinite;
                }
                .sponsor-marquee-wrap:hover .sponsor-marquee-track {
                    animation-play-state: paused;
                }
            `}</style>

            <header className="route-title">
                <div>
                    <h1 data-reveal className="text-4xl md:text-6xl font-bold mb-4">
                        Our Sponsors
                    </h1>
                    <p className="text-gray-400 mb-12 max-w-2xl mx-auto">
                        We are proud to have been supported by industry leaders who believe in the power of mathematics and technology.
                    </p>
                </div>
            </header>

            {/* Scrolling Previous Sponsors Logo Strip */}
            <section className="mb-20">
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#A6D936]/15 border border-[#A6D936]/30 text-[#C4E875] text-xs font-bold uppercase tracking-widest mb-8">
                    Previous Sponsors
                </div>

                <div
                    className="sponsor-marquee-wrap relative overflow-hidden py-4"
                    style={{
                        maskImage: 'linear-gradient(to right, transparent, black 8%, black 92%, transparent)',
                        WebkitMaskImage: 'linear-gradient(to right, transparent, black 8%, black 92%, transparent)',
                    }}
                >
                    <div className="sponsor-marquee-track gap-6">
                        {[...allPreviousSponsors, ...allPreviousSponsors].map((sponsor, idx) => (
                            <div
                                key={`${sponsor.name}-${idx}`}
                                className="glass-card p-4 w-64 h-40 flex flex-col items-center justify-center bg-[#151B11]/90 border border-[#A6D936]/20 rounded-2xl shrink-0"
                            >
                                <div className="w-full h-24 flex items-center justify-center mb-2 overflow-hidden rounded-lg bg-white/95 p-2">
                                    <img
                                        src={sponsor.logo}
                                        alt={sponsor.name}
                                        className="max-w-full max-h-full object-contain"
                                    />
                                </div>
                                <span className="text-sm font-bold text-white truncate max-w-full">
                                    {sponsor.name}
                                </span>
                                <span className="text-[10px] font-mono uppercase tracking-wider text-[#C4E875]/80">
                                    {sponsor.category}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Categorized Previous Sponsors Grid */}
            <div className="space-y-16">
                {sponsorCategories.map((category, index) => (
                    <div data-reveal key={index}>
                        <h2 className="text-2xl font-bold mb-8 uppercase tracking-widest flex items-center justify-center gap-4 text-[#A6D936]">
                            <span className="h-px w-10 bg-current opacity-50"></span>
                            {category.title}
                            <span className="h-px w-10 bg-current opacity-50"></span>
                        </h2>

                        <div className="flex flex-wrap justify-center gap-8">
                            {category.sponsors.map((sponsor, idx) => (
                                <a
                                    data-reveal
                                    key={idx}
                                    href={sponsor.link}
                                    target={sponsor.link === '#' ? undefined : '_blank'}
                                    rel={sponsor.link === '#' ? undefined : 'noopener noreferrer'}
                                    className="glass-card p-4 w-80 h-48 flex flex-col items-center justify-center bg-[#151B11]/85 hover:bg-[#151B11] border border-[#A6D936]/25 hover:border-[#A6D936]/60 group transition-all rounded-2xl"
                                >
                                    <div className="w-full h-32 flex items-center justify-center mb-2 overflow-hidden rounded-lg bg-white/95 p-2">
                                        <img
                                            src={sponsor.logo}
                                            alt={sponsor.name}
                                            className="max-w-full max-h-full object-contain"
                                        />
                                    </div>
                                    <span className="text-lg font-bold text-[#C4E875]">
                                        {sponsor.name}
                                    </span>
                                </a>
                            ))}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default Sponsors;
