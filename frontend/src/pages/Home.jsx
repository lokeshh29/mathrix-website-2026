import Programme from '../components/Programme';
import GallerySection from '../components/GallerySection';
import EventArt from '../components/EventArt';
import { eventList } from '../programme';
import { Calendar } from 'lucide-react';
import { Link } from 'react-router-dom';
import ThreeBackground from '../components/ThreeBackground';


const Home = () => {
    return (
        <div className="home">
            <ThreeBackground />

            {/* About Section */}
            <section className="container about">
                <div className="story relative">
                    
                    <div className="relative z-10 flex flex-col lg:flex-row items-center gap-10">
                        <div className="w-full lg:w-1/2">
                            <h2 data-reveal className="text-4xl font-bold mb-2">About Mathrix</h2>

                            <p className="text-gray-300 mb-6 leading-relaxed text-left">
                                Mathrix'27 is the annual intercollegiate technical symposium organized by the Department of Mathematics, College of Engineering Guindy (CEG), Anna University, Chennai. Mathrix is a one-of-a-kind fest that brings together logic, innovation, and problem-solving under one roof. Organized by the brilliant minds of M.Sc. Integrated Computer Science, M.Sc. Integrated Information Technology, and M.Sc. Mathematics. Mathrix is more than just a symposium—it's a fusion of numbers, algorithms, and cutting-edge tech.
                            </p>
                        </div>
                        <div className="w-full lg:w-1/2 flex justify-center relative console-wrap">
                            {/* Coding Terminal Animation */}
                            <div className="relative w-full max-w-md aspect-video flex items-center justify-center">
                                {/* Glowing backdrop */}
                                <div className="absolute inset-0 bg-pink-500/20 blur-[60px] rounded-full" />

                                <div className="console relative z-10 w-full">
                                    <div className="glass-card p-4 rounded-xl border border-pink-500/30 bg-black/60 shadow-[0_0_30px_rgba(236,72,153,0.15)]">
                                        {/* Terminal Header */}
                                        <div className="flex items-center gap-2 mb-4 border-b border-white/10 pb-2">
                                            <div className="w-3 h-3 rounded-full bg-red-500" />
                                            <div className="w-3 h-3 rounded-full bg-yellow-500" />
                                            <div className="w-3 h-3 rounded-full bg-green-500" />
                                            <div className="text-xs text-gray-500 ml-2 font-mono">user@mathrix:~/events</div>
                                        </div>

                                        {/* Terminal Content */}
                                        <div className="font-mono text-sm space-y-2">
                                            <div className="flex items-center gap-2 text-green-400">
                                                <span>➜</span>
                                                <span className="text-pink-400">mathrix</span>
                                                <span className="text-white">init --force</span>
                                            </div>
                                            <div className="output text-gray-300 pl-4">
                                                <div className="">Loading modules...</div>
                                                <div className="text-blue-400">Importing AI_Models...</div>
                                                <div className="text-purple-400">Compiling logic...</div>
                                                <div className="text-green-400 font-bold mt-2">Success! System Online.</div>
                                            </div>
                                            <div className="flex items-center gap-2 text-green-400">
                                                <span>➜</span>
                                                <span className="w-2 h-4 bg-gray-400 block" />
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Background Geometric floaters */}
                                <div className="absolute -top-10 -right-10 text-pink-500/20 delay-700">
                                    <code className="text-6xl font-bold">{`{}`}</code>
                                </div>
                                <div className="absolute -bottom-5 -left-5 text-blue-500/20">
                                    <code className="text-6xl font-bold">{`</>`}</code>
                                </div>
                            </div>
                        </div>
                    </div>
                </div >
            </section >

            {/* Featured Events Section */}
            <Programme>
                <header className="container" data-reveal>
                    <h2 className="text-4xl md:text-5xl font-bold mb-4">Scheduled Events</h2>
                    <Link to="/events" className="btn btn-outline">Browse events and fees</Link>
                </header>

                {eventList.length > 0 && <div className="tape">
                    {eventList.map(event => (
                        <article key={event.id} className="glass-card group">
                            <EventArt event={event} />

                            <div className="p-6 relative z-20 flex flex-col flex-grow">
                                <h3 className={`text-2xl font-bold mb-2 group-hover:${event.color}`}>{event.title}</h3>
                                <p className="text-gray-400 text-sm mb-4">{event.description}</p>

                                <div className="flex flex-col gap-2 text-sm text-gray-300 mb-6">
                                    <div className="flex items-center gap-2">
                                        <Calendar size={16} className="text-purple-400" />
                                        <span>{event.date}</span>
                                    </div>
                                </div>

                                <Link to="/events" className="w-full mt-auto btn btn-outline group-hover:bg-white/10 group-hover:text-white block text-center border-white/10">
                                    View Details
                                </Link>
                            </div>
                        </article>
                    ))}
                </div>}
            </Programme>

            <GallerySection />

        </div >
    );
};

export default Home;
