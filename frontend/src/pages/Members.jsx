import React from 'react';
import { motion } from 'framer-motion';
import { Mail, Github, Linkedin, Send } from 'lucide-react';

const Members = () => {
    const team = [
        {
            title: "PATRON",
            members: [
                { name: "Dr. P. Loganathan", role: <><span className="whitespace-nowrap">Professor and Head</span><br /><span className="whitespace-nowrap">Department of Mathematics</span></> }
            ]
        },
        {
            title: "PRESIDENT",
            members: [
                { name: "Dr. K.V. Vijayashree", role: "Professor" }
            ]
        },
        {
            title: "STAFF ADVISOR",
            members: [
                { name: "Dr. V. Vijayalakshmi", role: "Professor" }
            ]
        },
        {
            title: "TREASURER",
            members: [
                { name: "Mr. K. Kamala Kannan", role: "Teaching Fellow" }
            ]
        },
        {
            title: "CHAIRPERSON",
            members: [
                { name: "Lokesh Kumar R" }
            ]
        },
        {
            title: "VICE CHAIRPERSON",
            members: [
                { name: "Srivani M" }
            ]
        },
        {
            title: "SECRETARIES",
            members: [
                { name: "Edwin Joyel J S" },
                { name: "Yogasri R" }
            ]
        },
        {
            title: "JOINT SECRETARIES",
            members: [
                { name: "Vetriselvan K" },
                { name: "Abijith V" },
                { name: "Hasne M" },
                { name: "Rajalakshmi S" },
                { name: "Ronesh Franco A S" },
                { name: "Keerti Sadana" }
            ]
        },
        {
            title: "ASSISTANT SECRETARIES",
            members: [
                { name: "Nandhini M" },
                { name: "Ritheesh Kumar U R" },
                { name: "A Jainaf Rizwana" },
                { name: "V Gurupriyan" }
            ]
        },
        {
            title: "DOMAIN HEADS",
            members: [
                { names: ["Varunessh Kumaran Sakthivel", "Keerthana"], role: "Events" },
                { name: "Muhammed Nihal D", role: "Tech" },
                { name: "Adithya B", role: "Industrial Relations" },
                { name: "Menaka R M", role: "Alumni Relations" },
                { names: ["Sundhar Balamoorthy", "Akash J"], role: "Finance" },
                { name: "Nandakishore R R", role: "Logistics" },
                { names: ["Kesavarthini J", "Gayathri B"], role: "Marketing" },
                { names: ["Sharini V", "Somu"], role: "Media" },
                { names: ["Adithya Tamil", "Akshaya"], role: "Design" },
                { names: ["Jeysri G S", "Shakthisanjana"], role: "Contents" },
                { names: ["Irfana A", "Geetha Varshini"], role: "Documentation" },
                { names: ["Siva Sudharsan S", "Ragavan"], role: "Hospitality" }
            ]
        }
    ];

    return (
        <div className="container mx-auto px-4 py-12 pb-32">
            <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-center mb-20"
            >
                <h1 className="text-4xl md:text-6xl font-bold mb-6 tracking-tight">Meet The Team</h1>
                <p className="text-gray-400 max-w-2xl mx-auto text-lg leading-relaxed">
                    The driving force behind the Mathrix 2026.
                </p>
            </motion.div>

            <div className="flex flex-col gap-24">
                {team.map((section, sectionIndex) => (
                    <div key={sectionIndex} className="relative">
                        <motion.h2
                            initial={{ opacity: 0, x: -20 }}
                            whileInView={{ opacity: 1, x: 0 }}
                            viewport={{ once: true }}
                            className="text-2xl md:text-3xl font-bold mb-10 text-center text-pink-300 uppercase tracking-widest relative"
                        >
                            <span className="relative z-10 px-6 py-2 border-b border-pink-500/30 inline-block">
                                {section.title}
                            </span>
                        </motion.h2>

                        <div className="flex flex-wrap justify-center gap-8">
                            {section.members.map((member, index) => (
                                <motion.div
                                    key={index}
                                    initial={{ opacity: 0, y: 20 }}
                                    whileInView={{ opacity: 1, y: 0 }}
                                    viewport={{ once: true }}
                                    transition={{ delay: index * 0.1 }}
                                    className="glass-card group relative p-8 flex flex-col justify-center items-center w-full sm:w-auto sm:min-w-[18rem] hover:bg-white/5 border border-white/5 hover:border-pink-500/30 transition-all duration-300 hover:-translate-y-2 rounded-2xl shadow-lg"
                                >
                                    <div className="absolute inset-0 bg-gradient-to-br from-pink-500/0 via-pink-500/0 to-pink-500/0 group-hover:from-pink-500/5 group-hover:to-purple-500/10 transition-all duration-500" />
                                    <div className="mb-2 relative z-10 text-center space-y-1">
                                        {(member.names || [member.name]).map((name, nameIndex) => (
                                            <h3 key={nameIndex} className="text-2xl font-bold text-white tracking-wide sm:whitespace-nowrap">{name}</h3>
                                        ))}
                                    </div>
                                    <p className="text-pink-400/80 font-medium text-sm tracking-wider uppercase relative z-10 text-center sm:whitespace-nowrap">{member.role}</p>
                                </motion.div>
                            ))}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default Members;
