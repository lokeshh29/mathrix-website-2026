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
            { name: 'Topperifyai', logo: topperfyLogo },
            { name: 'Space Air', logo: spaceAirLogo },
        ],
    },
    {
        title: 'TECHNOLOGY',
        sponsors: [
            { name: 'AECC Study Abroad', logo: aeccLogo },
            { name: 'Radiolinq', logo: radiolinqLogo },
            { name: 'Vertex', logo: vertexLogo },
            { name: 'Door Sabha Nigam Limited', logo: dsnlLogo },
        ],
    },
    {
        title: 'EVENT',
        sponsors: [
            { name: 'Agents Factory', logo: agentsFactoryLogo },
            { name: 'Dynarch Studio', logo: dynarchLogo },
        ],
    },
    {
        title: 'PRINTING',
        sponsors: [
            { name: 'Rajams Digital Offset Prints', logo: rajamsLogo },
        ],
    },
    {
        title: 'BANNER PARTNER',
        sponsors: [
            { name: 'Elite Flex Print', logo: eliteLogo },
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
                @media (prefers-reduced-motion: reduce) {
                    .sponsor-marquee-track { animation: none; }
                    .sponsor-marquee-wrap { overflow-x: auto; }
                }
            `}</style>

            <header className="page-heading">
                <h1>Our <em>Sponsors</em></h1>
                <p>We are proud to have been supported by industry leaders who believe in the power of mathematics and technology.</p>
            </header>

            {/* Scrolling Previous Sponsors Logo Strip */}
            <section className="mb-20">
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#92c7aa]/15 border border-[#92c7aa]/30 text-[#c0dacb] text-xs font-bold uppercase tracking-widest mb-8">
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
                                className="glass-card p-4 w-64 h-40 flex flex-col items-center justify-center bg-[#15251e]/90 border border-[#92c7aa]/20 rounded-2xl shrink-0"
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
                                <span className="text-[10px] font-mono uppercase tracking-wider text-[#c0dacb]/80">
                                    {sponsor.category}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            </section>
        </div>
    );
};

export default Sponsors;
