import React from 'react';

const Members = () => {
    const team = [
        {
            title: "PATRON",
            members: [
                { name: "Dr. P. Loganathan", role: <><span className="whitespace-nowrap">Professor &amp; Head</span><br /><span className="whitespace-nowrap text-gray-400">Department of Mathematics</span></> }
            ]
        },
        {
            title: "PRESIDENT",
            members: [
                { name: "Dr. K. V. Vijayashree", role: <><span className="whitespace-nowrap">Professor</span><br /><span className="whitespace-nowrap text-gray-400">Department of Mathematics</span></> }
            ]
        },
        {
            title: "STAFF ADVISOR",
            members: [
                { name: "Dr. V. Vijayalakshmi", role: <><span className="whitespace-nowrap">Professor</span><br /><span className="whitespace-nowrap text-gray-400">Department of Mathematics</span></> }
            ]
        },
        {
            title: "TREASURER",
            members: [
                { name: "Mr. K. Kamala Kannan", role: <><span className="whitespace-nowrap">Teaching Fellow</span><br /><span className="whitespace-nowrap text-gray-400">Department of Mathematics</span></> }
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
            <header className="route-title"><div data-reveal
                className="text-center mb-20"
            >
                <h1 className="text-4xl md:text-6xl font-bold mb-6 tracking-tight">Meet The Team</h1>
                <p className="text-gray-400 max-w-2xl mx-auto text-lg leading-relaxed">
                    The driving force behind the Mathrix 2027.
                </p>
            </div></header>

            <div className="directory">
                {team.map((section, sectionIndex) => (
                    <div key={sectionIndex} className="relative">
                        <h2 data-reveal
                            className="text-2xl md:text-3xl font-bold mb-10 text-center text-pink-300 uppercase tracking-widest relative"
                        >
                            <span className="relative z-10 px-6 py-2 border-b border-pink-500/30 inline-block">
                                {section.title}
                            </span>
                        </h2>

                        <div className="people">
                            {section.members.map((member, index) => (
                                <div data-reveal
                                    key={index}
                                    className="glass-card group relative p-8 flex flex-col justify-center items-center w-full sm:w-auto sm:min-w-[18rem] hover:bg-white/5 border border-white/5 hover:border-pink-500/30 rounded-2xl shadow-lg"
                                >
                                    <div className="absolute inset-0 bg-gradient-to-br from-pink-500/0 via-pink-500/0 to-pink-500/0 group-hover:from-pink-500/5 group-hover:to-purple-500/10" />
                                    <div className="mb-2 relative z-10 text-center space-y-1">
                                        {(member.names || [member.name]).map((name, nameIndex) => (
                                            <h3 key={nameIndex} className="text-2xl font-bold text-white tracking-wide sm:whitespace-nowrap">{name}</h3>
                                        ))}
                                    </div>
                                    <p className="text-pink-400/80 font-medium text-sm tracking-wider uppercase relative z-10 text-center sm:whitespace-nowrap">{member.role}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default Members;
