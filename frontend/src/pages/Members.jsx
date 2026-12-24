import { useState } from 'react';
import { Search } from 'lucide-react';
import EditionTitle from '../components/EditionTitle';

const team = [
    {
        title: "Patron",
        members: [
            { name: "Dr. P. Loganathan", role: 'Professor & Head' }
        ]
    },
    {
        title: "President",
        members: [
            { name: "Dr. K. V. Vijayashree", role: 'Professor' }
        ]
    },
    {
        title: "Staff Advisor",
        members: [
            { name: "Dr. V. Vijayalakshmi", role: 'Professor' }
        ]
    },
    {
        title: "Treasurer",
        members: [
            { name: "Mr. K. Kamala Kannan", role: 'Teaching Fellow' }
        ]
    },
    {
        title: "Chairperson",
        members: [
            { name: "Lokesh Kumar R" }
        ]
    },
    {
        title: "Vice Chairperson",
        members: [
            { name: "Srivani M" }
        ]
    },
    {
        title: "Secretaries",
        members: [
            { name: "Edwin Joyel J S" },
            { name: "Yogasri R" }
        ]
    },
    {
        title: "Joint Secretaries",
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
        title: "Assistant Secretaries",
        members: [
            { name: "Nandhini M" },
            { name: "Ritheesh Kumar U R" },
            { name: "A Jainaf Rizwana" },
            { name: "V Gurupriyan" }
        ]
    },
    {
        title: "Domain Heads",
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

export default function Members() {
    const [query, setQuery] = useState('');
    const term = query.trim().toLowerCase();
    const sections = team.map(({ title, members }) => ({
        title,
        members: members.filter(({ name, names, role }) =>
            [title, role, ...(names || [name])].join(' ').toLowerCase().includes(term))
    })).filter(section => section.members.length);

    return (
        <div className="container members-book">
            <EditionTitle tools={
                <label className="member-search">
                    <Search size={18} aria-hidden="true" />
                    <input type="search" value={query} onChange={e => setQuery(e.target.value)}
                        placeholder="Search by name or role" aria-label="Search by name or role" />
                </label>
            }>
                Meet the <em>team</em>
            </EditionTitle>
            <div className="roster">
                {sections.map(({ title, members }) => (
                    <section key={title}>
                        <h2>{title}</h2>
                        <ul>
                            {members.map(({ name, names, role }) => (
                                <li key={name || names[0]}>
                                    <div>{(names || [name]).map(person => <span key={person}>{person}</span>)}</div>
                                    {role && <p>{role}{title !== 'Domain Heads' && <span className="department">Department of Mathematics</span>}</p>}
                                </li>
                            ))}
                        </ul>
                    </section>
                ))}
                {!sections.length && <p role="status">No matches. Try a different name or role.</p>}
            </div>
        </div>
    );
}
