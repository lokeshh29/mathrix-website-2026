import React, { useState, useEffect } from 'react';
import {
    Upload,
    CheckCircle,
    AlertCircle,
    AlertTriangle,
    Loader,
    Plus,
    Trash2,
    UserPlus,
    Users,
    FileText,
    Info,
    Clock,
    Bot,
} from 'lucide-react';
import qrCode from '../assets/qr_code.jpeg';

const EVENT_SLOTS = [
    {
        slotId: 'slot-1',
        label: '10:30 AM – 11:30 AM',
        hint: 'Choose at most 1 event',
        exclusive: true,
        events: [
            {
                name: 'Brain to Byte',
                meta: 'Team of 2 • DOM LAB',
            },
            {
                name: 'Math Quiz',
                meta: 'Team of 3 • R1: 10:30 AM | R2: 3:15 PM',
            },
            {
                name: 'Crime Mystery',
                meta: 'Team of 2–3 • Srinivasa Ramanujan Hall',
            },
        ],
    },
    {
        slotId: 'slot-2',
        label: '11:45 AM – 12:45 PM',
        hint: 'Choose at most 1 event',
        exclusive: true,
        events: [
            {
                name: 'SQL – Query Quest',
                meta: 'Individual • DOM LAB',
            },
            {
                name: 'Potpourri',
                meta: 'Team of 3 • Drawing Hall 48',
            },
            {
                name: 'Math Treasure Hunt',
                meta: 'Team of 3 • R1: 11:45 AM | R2: 2:00 PM',
            },
            {
                name: 'Magic Matix',
                meta: 'Team of 2 • Lecture Hall 1',
            },
        ],
    },
    {
        slotId: 'slot-3',
        label: '2:00 PM – 3:00 PM',
        hint: 'Choose at most 1 event',
        exclusive: true,
        events: [
            {
                name: 'Fractal Factory',
                meta: 'Team of 2–3 • DOM LAB - EXT (45 mins)',
                overlapsTreasureHuntR2: true,
            },
            {
                name: 'War of Wits (Shipwreck)',
                meta: 'Individual • Lecture Hall 2',
                overlapsTreasureHuntR2: true,
            },
        ],
    },
];

const TEAM_RULES = {
    'Brain to Byte': { min: 2, max: 2, label: 'exactly 2 members' },
    'Math Quiz': { min: 3, max: 3, label: 'exactly 3 members' },
    'Crime Mystery': { min: 2, max: 3, label: '2–3 members' },
    'SQL – Query Quest': { individual: true, label: 'Individual' },
    'Potpourri': { min: 3, max: 3, label: 'exactly 3 members' },
    'Math Treasure Hunt': { min: 3, max: 3, label: 'exactly 3 members' },
    'Magic Matix': { min: 2, max: 2, label: 'exactly 2 members' },
    'Fractal Factory': { min: 2, max: 3, label: '2–3 members' },
    'War of Wits (Shipwreck)': { individual: true, label: 'Individual' },
};

const WORKSHOP_OPTIONS = [
    {
        name: 'Agentic AI Workshop',
        meta: 'January 23, 2027 • Pre-Symposium Workshop (No clash with Feb 5 events)',
    },
];

const TREASURE_HUNT_R2_CONFLICTS = ['War of Wits (Shipwreck)', 'Fractal Factory'];

const getSlotForEvent = (eventName) =>
    EVENT_SLOTS.find((slot) => slot.events.some((ev) => ev.name === eventName));

const getSlotClash = (selectedEvents, candidateEvent) => {
    const slot = getSlotForEvent(candidateEvent);
    if (!slot || !slot.exclusive) return null;
    return selectedEvents.find(
        (ev) => ev !== candidateEvent && slot.events.some((slotEv) => slotEv.name === ev)
    ) || null;
};

const Register = () => {
    const [attendees, setAttendees] = useState([
        {
            id: 1,
            fullName: '',
            email: '',
            phone: '',
            college: '',
            course: '',
            specialization: '',
            year: '',
            foodPreference: '',
            events: [],
            workshops: [],
        },
    ]);

    const [transactionId, setTransactionId] = useState('');
    const [file, setFile] = useState(null);

    const [collegeType, setCollegeType] = useState('other');
    const [status, setStatus] = useState('idle');
    const [rulesAccepted, setRulesAccepted] = useState(false);
    const [message, setMessage] = useState('');
    const [responseIds, setResponseIds] = useState([]);
    const [closedEvents, setClosedEvents] = useState([]);

    useEffect(() => {
        const fetchAvailability = async () => {
            try {
                const response = await fetch(
                    `${import.meta.env.VITE_API_URL}/events/availability?college=${collegeType}`
                );
                if (response.ok) {
                    const data = await response.json();
                    const fullEvents = Object.keys(data).filter((evt) => data[evt].isFull);
                    setClosedEvents(fullEvents);
                }
            } catch (error) {
                console.error('Failed to fetch availability', error);
            }
        };

        fetchAvailability();
        const interval = setInterval(fetchAvailability, 30000);
        return () => clearInterval(interval);
    }, [collegeType]);

    useEffect(() => {
        setAttendees((prev) =>
            prev.map((a) => ({
                ...a,
                college: collegeType === 'ceg' ? 'CEG, Anna University' : a.college === 'CEG, Anna University' ? '' : a.college,
            }))
        );
    }, [collegeType]);

    const addAttendee = () => {
        const maxLimit = 3;
        if (attendees.length >= maxLimit) {
            alert(`Team registrations are limited to ${maxLimit} members per submission.`);
            return;
        }
        setAttendees((prev) => [
            ...prev,
            {
                id: Date.now(),
                fullName: '',
                email: '',
                phone: '',
                college: collegeType === 'ceg' ? 'CEG, Anna University' : '',
                course: '',
                specialization: '',
                year: '',
                foodPreference: '',
                events: [],
                workshops: [],
            },
        ]);
    };

    const removeAttendee = (id) => {
        if (attendees.length > 1) {
            setAttendees((prev) => prev.filter((a) => a.id !== id));
        }
    };

    const handleAttendeeChange = (id, field, value) => {
        if (status === 'error') {
            setStatus('idle');
            setMessage('');
        }
        setAttendees((prev) =>
            prev.map((a) => (a.id === id ? { ...a, [field]: value } : a))
        );
    };

    const handleEventChange = (id, eventName, checked) => {
        if (status === 'error') {
            setStatus('idle');
            setMessage('');
        }
        setAttendees((prev) => {
            const otherCount = prev.filter((a) => a.events.includes(eventName) && a.id !== id).length;

            return prev.map((a) => {
                if (a.id !== id) return a;

                if (!checked) {
                    return { ...a, events: a.events.filter((e) => e !== eventName) };
                }

                if (closedEvents.includes(eventName)) {
                    alert('Registration for this event is full.');
                    return a;
                }

                if (a.events.length >= 3) {
                    alert('Maximum 3 events per person allowed.');
                    return a;
                }

                const clashingEvent = getSlotClash(a.events, eventName);
                if (clashingEvent) {
                    const slot = getSlotForEvent(eventName);
                    alert(
                        `Time clash in ${slot.label}: "${eventName}" cannot be selected with "${clashingEvent}".`
                    );
                    return a;
                }

                const rule = TEAM_RULES[eventName];
                if (rule && !rule.individual && rule.max && otherCount + 1 > rule.max) {
                    alert(
                        `"${eventName}" allows a maximum of ${rule.max} participant(s) per team. You already have ${otherCount} selected.`
                    );
                    return a;
                }

                return { ...a, events: [...a.events, eventName] };
            });
        });
    };

    const handleWorkshopChange = (id, workshopName, checked) => {
        if (status === 'error') {
            setStatus('idle');
            setMessage('');
        }
        setAttendees((prev) =>
            prev.map((a) => {
                if (a.id !== id) return a;
                const current = a.workshops || [];
                if (checked) {
                    if (current.includes(workshopName)) return a;
                    return { ...a, workshops: [...current, workshopName] };
                }
                return { ...a, workshops: current.filter((w) => w !== workshopName) };
            })
        );
    };

    const getAttendeeFee = (attendee) => {
        const hasEvents = attendee.events.length > 0;
        const hasWorkshop = (attendee.workshops?.length || 0) > 0;
        const eventsFee = collegeType !== 'ceg' && hasEvents ? 150 : 0;
        const workshopFee = hasWorkshop ? 150 : 0;
        return eventsFee + workshopFee;
    };

    const calculateFee = () => {
        return attendees.reduce((sum, attendee) => sum + getAttendeeFee(attendee), 0);
    };

    const handleFileChange = (e) => {
        if (e.target.files[0]) {
            if (status === 'error') {
                setStatus('idle');
                setMessage('');
            }
            setFile(e.target.files[0]);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setStatus('uploading');
        setMessage('');

        try {
            const totalFee = calculateFee();
            if (totalFee > 0) {
                if (!file) throw new Error('Please upload a payment screenshot.');
                if (!transactionId.trim()) throw new Error('Please enter a transaction ID.');
            }
            if (!rulesAccepted) throw new Error('Please accept the instructions and guidelines.');

            attendees.forEach((attendee, index) => {
                const label = `Attendee #${index + 1} (${attendee.fullName || 'Unnamed'})`;
                if (!attendee.foodPreference) {
                    throw new Error(`${label}: please select a food preference (Veg or Non-Veg).`);
                }
                if (attendee.events.length === 0 && (!attendee.workshops || attendee.workshops.length === 0)) {
                    throw new Error(`${label} must select at least one event or workshop.`);
                }
                if (attendee.events.length > 3) {
                    throw new Error(`${label} can select at most 3 events.`);
                }
                for (const slot of EVENT_SLOTS) {
                    if (!slot.exclusive) continue;
                    const chosenInSlot = attendee.events.filter((ev) =>
                        slot.events.some((slotEv) => slotEv.name === ev)
                    );
                    if (chosenInSlot.length > 1) {
                        throw new Error(
                            `${label} has a time clash in ${slot.label}: ${chosenInSlot.join(' & ')}.`
                        );
                    }
                }
            });

            const eventCounts = {};
            attendees.forEach((a) => {
                a.events.forEach((ev) => {
                    eventCounts[ev] = (eventCounts[ev] || 0) + 1;
                });
            });

            for (const [eventName, count] of Object.entries(eventCounts)) {
                const rule = TEAM_RULES[eventName];
                if (rule && !rule.individual) {
                    if (rule.min && count < rule.min) {
                        throw new Error(
                            `"${eventName}" requires ${rule.label}. You selected it for ${count} attendee(s) — add teammates below or adjust your selection.`
                        );
                    }
                    if (rule.max && count > rule.max) {
                        throw new Error(
                            `"${eventName}" allows at most ${rule.max} participant(s) per team.`
                        );
                    }
                }
            }

            const submissionData = new FormData();
            const cleanAttendees = attendees.map(({ id, ...rest }) => ({
                ...rest,
                transactionId: totalFee === 0 ? '' : transactionId.trim(),
            }));

            submissionData.append('registrations', JSON.stringify(cleanAttendees));
            if (totalFee > 0 && file) {
                submissionData.append('screenshot', file);
            }

            const response = await fetch(`${import.meta.env.VITE_API_URL}/register/bulk`, {
                method: 'POST',
                body: submissionData,
            });

            const jsonResponse = await response.json();
            if (!response.ok) {
                throw new Error(jsonResponse.detail || 'Registration failed');
            }

            setStatus('success');
            setResponseIds(jsonResponse.ids || []);
            setMessage(`Successfully registered ${jsonResponse.ids?.length || attendees.length} attendee(s)!`);
        } catch (error) {
            console.error('Error submitting form:', error);
            setStatus('error');
            setMessage(error.message || 'An error occurred. Please try again.');
        }
    };

    const registrationSummary = React.useMemo(() => {
        const teamMap = new Map();
        const individualItems = [];

        attendees.forEach((attendee, idx) => {
            const displayName = attendee.fullName?.trim() || `Attendee #${idx + 1}`;
            attendee.events.forEach((ev) => {
                if (TEAM_RULES[ev]?.individual) {
                    individualItems.push({
                        key: `${ev}-${attendee.id}`,
                        eventName: ev,
                        members: [displayName],
                        badge: 'Individual',
                    });
                } else {
                    if (!teamMap.has(ev)) teamMap.set(ev, []);
                    teamMap.get(ev).push(displayName);
                }
            });
            (attendee.workshops || []).forEach((ws) => {
                individualItems.push({
                    key: `ws-${ws}-${attendee.id}`,
                    eventName: ws,
                    members: [displayName],
                    badge: 'Workshop • Jan 23',
                });
            });
        });

        const teamItems = Array.from(teamMap.entries()).map(([eventName, members]) => ({
            key: eventName,
            eventName,
            members,
            badge: null,
        }));

        return [...teamItems, ...individualItems];
    }, [attendees]);

    return (
        <div className="container mx-auto px-4 py-24 min-h-screen">
            <div data-reveal className="max-w-4xl mx-auto glass-card p-6 md:p-8 border border-[#A6D936]/20">
                <div className="text-center mb-8">
                    <h1 className="text-3xl md:text-5xl font-bold text-white mb-2 tracking-wide">
                        Event <span className="text-[#A6D936]">Registration</span>
                    </h1>
                    <p className="text-gray-400">
                        Register individually or as a team (up to 3 members). Time-slot clashes are checked automatically.
                    </p>
                </div>

                {status === 'success' ? (
                    <div className="text-center py-12">
                        <CheckCircle size={64} className="text-[#A6D936] mx-auto mb-6" />
                        <h2 className="text-3xl font-bold text-white mb-2">Registration Successful!</h2>
                        <p className="text-gray-400 mb-6">{message}</p>

                        <div className="space-y-4 mb-8">
                            <p className="text-gray-300">Your Mathrix IDs & Tickets:</p>
                            <div className="flex flex-wrap justify-center gap-4">
                                {responseIds.map((id) => (
                                    <div key={id} className="flex flex-col items-center gap-2">
                                        <span className="bg-[#151B11] px-4 py-2 rounded-lg font-mono text-[#A6D936] font-bold border border-[#A6D936]/30">
                                            {id}
                                        </span>
                                        <a
                                            href={`${import.meta.env.VITE_API_URL}/ticket/${id}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-xs flex items-center gap-1 text-gray-400 hover:text-white"
                                        >
                                            <FileText size={12} /> Download Ticket
                                        </a>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {registrationSummary.length > 0 && (
                            <div className="max-w-xl mx-auto text-left bg-[#151B11]/90 border border-[#A6D936]/25 rounded-2xl p-5 mb-8 space-y-3">
                                <h3 className="text-sm font-bold uppercase tracking-wider text-[#A6D936]">
                                    Registration Summary
                                </h3>
                                <ol className="space-y-2 text-sm text-gray-200">
                                    {registrationSummary.map((item, idx) => (
                                        <li key={item.key} className="flex items-start gap-2">
                                            <span className="font-mono text-[#C4E875] font-bold">{idx + 1}.</span>
                                            <span>
                                                <span className="font-semibold text-white">{item.eventName}</span>
                                                {item.badge && (
                                                    <span className="ml-1.5 text-[11px] font-medium px-1.5 py-0.5 rounded bg-[#A6D936]/15 text-[#C4E875] border border-[#A6D936]/30">
                                                        {item.badge}
                                                    </span>
                                                )}
                                                <span className="text-gray-400"> — {item.members.join(', ')}</span>
                                            </span>
                                        </li>
                                    ))}
                                </ol>
                            </div>
                        )}

                        <button
                            onClick={() => window.location.reload()}
                            className="btn btn-primary px-8 py-3 rounded-xl font-bold"
                        >
                            Register More
                        </button>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="space-y-8">
                        {/* 1. College Category */}
                        <div className="bg-[#151B11]/80 p-6 rounded-2xl border border-white/10">
                            <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                                <Users className="text-[#A6D936]" size={20} />
                                <span>Step 1: College Category</span>
                            </h3>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <label
                                    className={`p-4 rounded-xl border cursor-pointer transition-all ${
                                        collegeType === 'ceg'
                                            ? 'bg-[#A6D936]/15 border-[#A6D936] text-white shadow-[0_0_18px_rgba(166,217,54,0.16)]'
                                            : 'bg-white/5 border-white/10 text-gray-400 hover:bg-white/10'
                                    }`}
                                >
                                    <input
                                        type="radio"
                                        name="collegeType"
                                        value="ceg"
                                        checked={collegeType === 'ceg'}
                                        onChange={() => setCollegeType('ceg')}
                                        className="hidden"
                                    />
                                    <div className="text-center font-bold text-lg">CEG Student</div>
                                    <div className="text-center text-sm text-[#C4E875] mt-1">Events: Free</div>
                                    <div className="text-center text-xs text-gray-300 mt-0.5">Workshop: ₹150 / Person (Fixed)</div>
                                </label>
                                <label
                                    className={`p-4 rounded-xl border cursor-pointer transition-all ${
                                        collegeType === 'other'
                                            ? 'bg-[#A6D936]/15 border-[#A6D936] text-white shadow-[0_0_18px_rgba(166,217,54,0.16)]'
                                            : 'bg-white/5 border-white/10 text-gray-400 hover:bg-white/10'
                                    }`}
                                >
                                    <input
                                        type="radio"
                                        name="collegeType"
                                        value="other"
                                        checked={collegeType === 'other'}
                                        onChange={() => setCollegeType('other')}
                                        className="hidden"
                                    />
                                    <div className="text-center font-bold text-lg">Other College</div>
                                    <div className="text-center text-sm opacity-90 mt-1">1–3 Events: ₹150 / Person</div>
                                    <div className="text-center text-xs text-[#C4E875] mt-1 font-medium">
                                        Workshop: ₹150 / Person (Fixed) • Lunch Provided
                                    </div>
                                </label>
                            </div>
                        </div>

                        {/* 2. Instructions */}
                        <div className="bg-yellow-500/10 border border-yellow-500/25 p-6 rounded-2xl space-y-4">
                            <h4 className="font-bold text-yellow-300 flex items-center gap-2 text-lg uppercase tracking-wide">
                                <AlertCircle size={20} /> Important Instructions
                            </h4>
                            <ul className="list-disc list-inside text-sm text-gray-300 space-y-2 pl-1 leading-relaxed">
                                <li>Each person can attend up to 3 events (Feb 5) + the Pre-Symposium Workshop (Jan 23).</li>
                                <li>Only 1 event can be selected per time slot (10:30–11:30, 11:45–12:45, and 2:00–3:00).</li>
                                <li>
                                    <strong>Fees:</strong> Workshop fee is <strong>₹150 per person (fixed)</strong>. Feb 5 symposium
                                    events (1–3 events) are <strong>₹150 per person</strong> for other college participants (free for CEG students).
                                </li>
                                <li>
                                    <strong>Round 2 Overlap Note:</strong> Math Treasure Hunt Round 2 (2:00 – 3:00 PM) overlaps with
                                    2:00 PM events (War of Wits &amp; Fractal Factory). If you qualify for Treasure Hunt Round 2, you cannot attend the 2:00 PM event.
                                </li>
                                <li>For team events, add your teammates in Step 2 so the team size matches the event requirement.</li>
                                <li>Registration fee is non-refundable.</li>
                                {collegeType === 'ceg' && (
                                    <li className="text-[#C4E875] font-bold">
                                        Feb 5 symposium events are free for CEG students (ID card verification required at the venue). Workshop fee is ₹150 per person.
                                    </li>
                                )}
                            </ul>

                            <label className="flex items-center gap-3 p-4 bg-black/30 rounded-xl cursor-pointer hover:bg-black/40 border border-white/10 select-none text-white group">
                                <input
                                    type="checkbox"
                                    checked={rulesAccepted}
                                    onChange={(e) => setRulesAccepted(e.target.checked)}
                                    className="h-5 w-5 accent-[#A6D936] rounded cursor-pointer"
                                />
                                <span className="font-medium text-sm sm:text-base">
                                    I have read the instructions and agree to follow the schedule and guidelines.
                                </span>
                            </label>
                        </div>

                        {/* 3. Attendees List */}
                        <div className={`space-y-6 ${!rulesAccepted ? 'opacity-50 pointer-events-none grayscale' : ''}`}>
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <h3 className="text-xl font-bold text-white flex items-center gap-2">
                                    <UserPlus className="text-[#A6D936]" size={20} />
                                    Step 2: Attendee Details
                                </h3>
                                {attendees.length < 3 && (
                                    <button
                                        type="button"
                                        onClick={addAttendee}
                                        className="btn btn-outline text-sm px-4 py-2 flex items-center gap-2 hover:bg-white/10"
                                    >
                                        <Plus size={16} /> Add Teammate ({attendees.length}/3)
                                    </button>
                                )}
                            </div>

                            {attendees.map((attendee, index) => {
                                const hasTreasureHunt = attendee.events.includes('Math Treasure Hunt');
                                const treasureHuntR2Conflicts = hasTreasureHunt
                                    ? attendee.events.filter((ev) => TREASURE_HUNT_R2_CONFLICTS.includes(ev))
                                    : [];

                                return (
                                    <div
                                        key={attendee.id}
                                        className="bg-[#151B11]/90 p-6 rounded-2xl border border-white/10 relative overflow-hidden"
                                    >
                                        <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-[#A6D936] to-[#28351B]" />

                                        <div className="flex justify-between items-center mb-6">
                                            <div className="flex items-center gap-3">
                                                <h4 className="text-lg font-bold text-white">Attendee #{index + 1}</h4>
                                                <span className="text-xs font-mono px-2.5 py-0.5 rounded-full bg-[#A6D936]/15 text-[#C4E875] border border-[#A6D936]/30">
                                                    {attendee.events.length}/3 events
                                                </span>
                                            </div>
                                            {attendees.length > 1 && (
                                                <button
                                                    type="button"
                                                    onClick={() => removeAttendee(attendee.id)}
                                                    className="text-red-400 hover:text-red-300 p-2 hover:bg-red-400/10 rounded-lg"
                                                    aria-label={`Remove Attendee #${index + 1}`}
                                                >
                                                    <Trash2 size={18} />
                                                </button>
                                            )}
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                                            <div className="space-y-1">
                                                <label className="text-xs text-gray-400 uppercase font-bold tracking-wider ml-1">Full Name</label>
                                                <input
                                                    required
                                                    type="text"
                                                    value={attendee.fullName}
                                                    onChange={(e) => handleAttendeeChange(attendee.id, 'fullName', e.target.value)}
                                                    className="w-full bg-black/30 border border-white/10 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-[#A6D936]/60"
                                                    placeholder="John Doe"
                                                />
                                            </div>
                                            <div className="space-y-1">
                                                <label className="text-xs text-gray-400 uppercase font-bold tracking-wider ml-1">Email</label>
                                                <input
                                                    required
                                                    type="email"
                                                    value={attendee.email}
                                                    onChange={(e) => handleAttendeeChange(attendee.id, 'email', e.target.value)}
                                                    className="w-full bg-black/30 border border-white/10 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-[#A6D936]/60"
                                                    placeholder="john@example.com"
                                                />
                                            </div>
                                            <div className="space-y-1">
                                                <label className="text-xs text-gray-400 uppercase font-bold tracking-wider ml-1">Phone</label>
                                                <input
                                                    required
                                                    type="tel"
                                                    value={attendee.phone}
                                                    onChange={(e) => handleAttendeeChange(attendee.id, 'phone', e.target.value)}
                                                    className="w-full bg-black/30 border border-white/10 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-[#A6D936]/60"
                                                    placeholder="+91 98765 43210"
                                                />
                                            </div>
                                            <div className="space-y-1">
                                                <label className="text-xs text-gray-400 uppercase font-bold tracking-wider ml-1">Year</label>
                                                <select
                                                    required
                                                    value={attendee.year}
                                                    onChange={(e) => handleAttendeeChange(attendee.id, 'year', e.target.value)}
                                                    style={{ colorScheme: 'dark' }}
                                                    className="w-full bg-[#151B11] border border-white/10 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-[#A6D936]/60 [&>option]:bg-[#151B11] [&>option]:text-white"
                                                >
                                                    <option value="" disabled>Select Year</option>
                                                    <option value="1">1st Year</option>
                                                    <option value="2">2nd Year</option>
                                                    <option value="3">3rd Year</option>
                                                    <option value="4">4th Year</option>
                                                    <option value="5">5th Year</option>
                                                </select>
                                            </div>
                                            <div className="space-y-1">
                                                <label className="text-xs text-gray-400 uppercase font-bold tracking-wider ml-1">Course</label>
                                                <input
                                                    required
                                                    type="text"
                                                    value={attendee.course}
                                                    onChange={(e) => handleAttendeeChange(attendee.id, 'course', e.target.value)}
                                                    className="w-full bg-black/30 border border-white/10 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-[#A6D936]/60"
                                                    placeholder="B.E. / B.Tech / M.Sc."
                                                />
                                            </div>
                                            <div className="space-y-1">
                                                <label className="text-xs text-gray-400 uppercase font-bold tracking-wider ml-1">Specialization</label>
                                                <input
                                                    required
                                                    type="text"
                                                    value={attendee.specialization}
                                                    onChange={(e) => handleAttendeeChange(attendee.id, 'specialization', e.target.value)}
                                                    className="w-full bg-black/30 border border-white/10 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-[#A6D936]/60"
                                                    placeholder="CSE / Mathematics"
                                                />
                                            </div>
                                            {collegeType === 'other' && (
                                                <div className="space-y-1 md:col-span-2">
                                                    <label className="text-xs text-gray-400 uppercase font-bold tracking-wider ml-1">College Name</label>
                                                    <input
                                                        required
                                                        type="text"
                                                        value={attendee.college}
                                                        onChange={(e) => handleAttendeeChange(attendee.id, 'college', e.target.value)}
                                                        className="w-full bg-black/30 border border-white/10 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-[#A6D936]/60"
                                                        placeholder="Enter your college name"
                                                    />
                                                </div>
                                            )}
                                            <div className="space-y-1 md:col-span-2">
                                                <label className="text-xs text-gray-400 uppercase font-bold tracking-wider ml-1">
                                                    Food Preference
                                                </label>
                                                <div className="grid grid-cols-2 gap-3">
                                                    {['Veg', 'Non-Veg'].map((option) => {
                                                        const active = attendee.foodPreference === option;
                                                        return (
                                                            <button
                                                                key={option}
                                                                type="button"
                                                                onClick={() =>
                                                                    handleAttendeeChange(attendee.id, 'foodPreference', option)
                                                                }
                                                                className={`py-2.5 px-4 rounded-lg border text-sm font-semibold transition-all cursor-pointer ${
                                                                    active
                                                                        ? 'bg-[#A6D936]/15 border-[#A6D936] text-white'
                                                                        : 'bg-black/30 border-white/10 text-gray-400 hover:bg-white/5'
                                                                }`}
                                                            >
                                                                {option === 'Veg' ? 'Veg' : 'Non-Veg'}
                                                            </button>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Event Selection Grouped by Time Slot */}
                                        <div className="space-y-4">
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <label className="text-gray-200 text-sm font-semibold">
                                                    Select Events (Max 3 • 1 per time slot)
                                                </label>
                                                <span className="text-xs text-gray-400">
                                                    Conflicting events in the same slot lock automatically
                                                </span>
                                            </div>

                                            {/* Conditional Round 2 Warning Banner */}
                                            {treasureHuntR2Conflicts.length > 0 && (
                                                <div className="p-3.5 bg-amber-500/15 border border-amber-400/40 rounded-xl text-xs sm:text-sm text-amber-200 flex items-start gap-2.5">
                                                    <AlertTriangle size={18} className="text-amber-400 shrink-0 mt-0.5" />
                                                    <div>
                                                        <span className="font-bold text-amber-300">Round 2 Schedule Note: </span>
                                                        You have selected <strong>Math Treasure Hunt</strong> along with{' '}
                                                        <strong>{treasureHuntR2Conflicts.join(' & ')}</strong>. Math Treasure Hunt Round 2
                                                        runs from <strong>2:00 – 3:00 PM</strong> — you will{' '}
                                                        <strong>not be able to attend {treasureHuntR2Conflicts.join(' / ')}</strong> if you are
                                                        selected for Math Treasure Hunt Round 2.
                                                    </div>
                                                </div>
                                            )}

                                            {/* Team size hints for selected events */}
                                            {attendee.events.length > 0 && (
                                                <div className="flex flex-wrap gap-2">
                                                    {attendee.events.map((ev) => {
                                                        const rule = TEAM_RULES[ev];
                                                        const groupCount = attendees.filter((a) => a.events.includes(ev)).length;
                                                        const needsMore = rule && !rule.individual && groupCount < rule.min;
                                                        return (
                                                            <span
                                                                key={ev}
                                                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs border ${
                                                                    needsMore
                                                                        ? 'bg-yellow-500/10 border-yellow-500/30 text-yellow-200'
                                                                        : 'bg-[#A6D936]/10 border-[#A6D936]/30 text-[#C4E875]'
                                                                }`}
                                                            >
                                                                <Info size={12} />
                                                                {rule?.individual
                                                                    ? `${ev}: Individual`
                                                                    : `${ev}: ${groupCount}/${rule?.max} selected (${rule?.label})`}
                                                            </span>
                                                        );
                                                    })}
                                                </div>
                                            )}

                                            <div className="space-y-4">
                                                {/* Pre-Symposium Workshop (Jan 23) */}
                                                <div className="bg-black/25 border border-[#A6D936]/25 rounded-xl p-3.5 space-y-2.5">
                                                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/5 pb-2">
                                                        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#C4E875]">
                                                            <Bot size={13} className="text-[#A6D936]" />
                                                            Pre-Symposium Workshop • Jan 23, 2027
                                                        </span>
                                                        <span className="text-[11px] text-[#C4E875] font-semibold">
                                                            ₹150 / person (fixed) • Separate date
                                                        </span>
                                                    </div>
                                                    <div className="grid grid-cols-1 gap-2.5">
                                                        {WORKSHOP_OPTIONS.map((ws) => {
                                                            const isSelected = (attendee.workshops || []).includes(ws.name);
                                                            return (
                                                                <label
                                                                    key={ws.name}
                                                                    className={`flex items-start gap-3 p-3 rounded-xl border text-sm transition-all cursor-pointer ${
                                                                        isSelected
                                                                            ? 'bg-[#A6D936]/15 border-[#A6D936] text-white'
                                                                            : 'border-white/10 bg-white/[0.03] text-gray-300 hover:bg-white/[0.07] hover:border-white/20'
                                                                    }`}
                                                                >
                                                                    <input
                                                                        type="checkbox"
                                                                        checked={isSelected}
                                                                        onChange={(e) =>
                                                                            handleWorkshopChange(attendee.id, ws.name, e.target.checked)
                                                                        }
                                                                        className="hidden"
                                                                    />
                                                                    <div
                                                                        className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                                                                            isSelected
                                                                                ? 'bg-[#A6D936] border-[#A6D936]'
                                                                                : 'border-gray-500'
                                                                        }`}
                                                                    >
                                                                        {isSelected && (
                                                                            <CheckCircle size={12} className="text-[#080A07]" />
                                                                        )}
                                                                    </div>
                                                                    <div className="min-w-0 flex-1">
                                                                        <div className="font-semibold leading-snug">{ws.name}</div>
                                                                        <div className="text-[11px] text-gray-400 mt-0.5">{ws.meta}</div>
                                                                    </div>
                                                                </label>
                                                            );
                                                        })}
                                                    </div>
                                                </div>

                                                {EVENT_SLOTS.map((slot) => (
                                                    <div
                                                        key={slot.slotId}
                                                        className="bg-black/25 border border-white/10 rounded-xl p-3.5 space-y-2.5"
                                                    >
                                                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/5 pb-2">
                                                            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#C4E875]">
                                                                <Clock size={13} className="text-[#A6D936]" />
                                                                {slot.label}
                                                            </span>
                                                            <span className="text-[11px] text-gray-400">{slot.hint}</span>
                                                        </div>

                                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                                            {slot.events.map((evObj) => {
                                                                const eventName = evObj.name;
                                                                const isSelected = attendee.events.includes(eventName);
                                                                const isFull = closedEvents.includes(eventName);
                                                                const clashingEvent = getSlotClash(attendee.events, eventName);
                                                                const isMaxReached = attendee.events.length >= 3;
                                                                const otherCount = attendees.filter(
                                                                    (a) => a.events.includes(eventName) && a.id !== attendee.id
                                                                ).length;
                                                                const rule = TEAM_RULES[eventName];
                                                                const teamLimit = rule && !rule.individual ? rule.max : null;
                                                                const isTeamLimitReached = Boolean(
                                                                    !isSelected && teamLimit && otherCount + 1 > teamLimit
                                                                );

                                                                const isDisabled =
                                                                    !isSelected &&
                                                                    (isFull ||
                                                                        Boolean(clashingEvent) ||
                                                                        isMaxReached ||
                                                                        isTeamLimitReached);

                                                                return (
                                                                    <label
                                                                        key={eventName}
                                                                        className={`flex items-start gap-3 p-3 rounded-xl border text-sm transition-all ${
                                                                            isSelected
                                                                                ? 'bg-[#A6D936]/15 border-[#A6D936] text-white cursor-pointer'
                                                                                : isDisabled
                                                                                    ? 'border-white/5 bg-black/30 text-gray-500 opacity-55 cursor-not-allowed'
                                                                                    : 'border-white/10 bg-white/[0.03] text-gray-300 hover:bg-white/[0.07] hover:border-white/20 cursor-pointer'
                                                                        }`}
                                                                    >
                                                                        <input
                                                                            type="checkbox"
                                                                            value={eventName}
                                                                            checked={isSelected}
                                                                            onChange={(e) =>
                                                                                handleEventChange(attendee.id, eventName, e.target.checked)
                                                                            }
                                                                            disabled={isDisabled}
                                                                            className="hidden"
                                                                        />
                                                                        <div
                                                                            className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                                                                                isSelected
                                                                                    ? 'bg-[#A6D936] border-[#A6D936]'
                                                                                    : 'border-gray-500'
                                                                            }`}
                                                                        >
                                                                            {isSelected && (
                                                                                <CheckCircle size={12} className="text-[#080A07]" />
                                                                            )}
                                                                        </div>
                                                                        <div className="min-w-0 flex-1">
                                                                            <div className="font-semibold leading-snug flex flex-wrap items-center gap-1.5">
                                                                                <span className={isFull ? 'line-through' : ''}>{eventName}</span>
                                                                                {isFull && (
                                                                                    <span className="text-[11px] text-orange-400 font-bold">(Full)</span>
                                                                                )}
                                                                            </div>
                                                                            <div className="text-[11px] text-gray-400 mt-0.5">
                                                                                {evObj.meta}
                                                                            </div>
                                                                            {clashingEvent && (
                                                                                <div className="text-[11px] text-red-400 mt-1 font-medium">
                                                                                    Unavailable: clashes with {clashingEvent}
                                                                                </div>
                                                                            )}
                                                                            {!clashingEvent && isTeamLimitReached && (
                                                                                <div className="text-[11px] text-orange-300 mt-1 font-medium">
                                                                                    Team limit ({teamLimit}) reached in this group
                                                                                </div>
                                                                            )}
                                                                            {!clashingEvent &&
                                                                                hasTreasureHunt &&
                                                                                evObj.overlapsTreasureHuntR2 && (
                                                                                    <div className="text-[11px] text-amber-300 mt-1 font-medium">
                                                                                        ⚠ Overlaps with Treasure Hunt R2 (2:00–3:00 PM)
                                                                                    </div>
                                                                                )}
                                                                        </div>
                                                                    </label>
                                                                );
                                                            })}
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {/* 4. Payment Section - Shown whenever total fee > 0 */}
                        {calculateFee() > 0 && (
                            <div
                                className={`bg-[#151B11]/80 p-6 sm:p-8 rounded-2xl border border-white/10 space-y-8 ${
                                    !rulesAccepted ? 'opacity-50 pointer-events-none grayscale' : ''
                                }`}
                            >
                                <h3 className="text-xl font-bold text-white flex items-center gap-2">
                                    <span className="w-1 h-6 bg-[#A6D936] rounded-full" />
                                    Step 3: Payment
                                </h3>

                                <div className="flex flex-col md:flex-row gap-8 items-center justify-between bg-black/30 p-6 rounded-xl border border-white/5">
                                    <div className="text-center md:text-left space-y-2">
                                        <p className="text-gray-400 text-sm uppercase tracking-wider">
                                            Total Registration Fee
                                        </p>
                                        <p className="text-5xl font-mono font-bold text-[#A6D936]">₹{calculateFee()}</p>
                                        <div className="text-xs text-gray-400 space-y-1 pt-1">
                                            {attendees.map((a, idx) => {
                                                const fee = getAttendeeFee(a);
                                                if (fee === 0) return null;
                                                const parts = [];
                                                if (collegeType !== 'ceg' && a.events.length > 0) parts.push(`${a.events.length} event(s): ₹150`);
                                                if ((a.workshops?.length || 0) > 0) parts.push('Workshop: ₹150');
                                                return (
                                                    <div key={a.id}>
                                                        {a.fullName?.trim() || `Attendee #${idx + 1}`}: {parts.join(' + ')} = <span className="text-white font-mono">₹{fee}</span>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                    <div className="flex flex-col items-center">
                                        <div className="bg-white p-2 rounded-xl w-40 h-40 mb-2">
                                            <img src={qrCode} alt="UPI QR Code" className="w-full h-full object-contain" />
                                        </div>
                                        <p className="text-white font-mono font-bold text-sm bg-white/10 px-3 py-1 rounded-lg mb-4">
                                            mathrix.ceg@okaxis
                                        </p>

                                        <div className="text-left text-xs text-gray-400 bg-white/5 p-3 rounded-lg border border-white/10 w-full max-w-xs">
                                            <p className="font-bold text-gray-200 mb-1 border-b border-white/10 pb-1">
                                                Alternative: Bank Transfer
                                            </p>
                                            <p>
                                                <span className="text-gray-500">Acc No:</span>{' '}
                                                <span className="text-white font-mono">10496975761</span>
                                            </p>
                                            <p>
                                                <span className="text-gray-500">Name:</span>{' '}
                                                <span className="text-white">Mathematics Colloquim</span>
                                            </p>
                                            <p>
                                                <span className="text-gray-500">Branch:</span>{' '}
                                                <span className="text-white">Anna University, Chennai</span>
                                            </p>
                                            <p>
                                                <span className="text-gray-500">IFSC:</span>{' '}
                                                <span className="text-white font-mono">SBIN0006463</span>
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <label className="text-gray-300 text-sm font-medium ml-1">Transaction ID</label>
                                        <input
                                            required
                                            type="text"
                                            value={transactionId}
                                            onChange={(e) => setTransactionId(e.target.value)}
                                            className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#A6D936]/60 font-mono"
                                            placeholder="txn_1234567890"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-gray-300 text-sm font-medium ml-1">Payment Screenshot</label>
                                        <div className="relative">
                                            <input
                                                type="file"
                                                accept="image/*"
                                                onChange={handleFileChange}
                                                className="hidden"
                                                id="file-upload"
                                            />
                                            <label
                                                htmlFor="file-upload"
                                                className={`w-full flex items-center justify-center gap-2 bg-black/30 border border-dashed ${
                                                    file ? 'border-[#A6D936] text-[#C4E875]' : 'border-white/20 text-gray-400'
                                                } rounded-xl px-4 py-3 cursor-pointer hover:bg-white/5 h-[50px]`}
                                            >
                                                <Upload size={20} />
                                                <span className="truncate max-w-[200px]">
                                                    {file ? file.name : 'Upload Screenshot (Required)'}
                                                </span>
                                            </label>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {registrationSummary.length > 0 && (
                            <div className="bg-[#151B11]/80 border border-[#A6D936]/25 rounded-2xl p-5 space-y-3">
                                <h3 className="text-sm font-bold uppercase tracking-wider text-[#A6D936]">
                                    Registration Summary
                                </h3>
                                <ol className="space-y-1.5 text-sm text-gray-200">
                                    {registrationSummary.map((item, idx) => (
                                        <li key={item.key} className="flex items-start gap-2">
                                            <span className="font-mono text-[#C4E875] font-bold">{idx + 1}.</span>
                                            <span>
                                                <span className="font-semibold text-white">{item.eventName}</span>
                                                {item.badge && (
                                                    <span className="ml-1.5 text-[11px] font-medium px-1.5 py-0.5 rounded bg-[#A6D936]/15 text-[#C4E875] border border-[#A6D936]/30">
                                                        {item.badge}
                                                    </span>
                                                )}
                                                <span className="text-gray-400"> — {item.members.join(', ')}</span>
                                            </span>
                                        </li>
                                    ))}
                                </ol>
                            </div>
                        )}

                        {status === 'error' && (
                            <div className="flex items-center gap-2 text-red-400 bg-red-400/10 p-4 rounded-xl border border-red-400/20">
                                <AlertCircle size={20} className="shrink-0" />
                                <p>{message}</p>
                            </div>
                        )}

                        <button
                            disabled={status === 'uploading' || status === 'submitting' || !rulesAccepted}
                            type="submit"
                            className="w-full btn btn-primary py-4 text-xl font-bold shadow-[0_0_24px_rgba(166,217,54,0.22)] disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none hover:scale-[1.01] active:scale-[0.99]"
                        >
                            {status === 'uploading' ? (
                                <span className="flex items-center justify-center gap-2">
                                    <Loader className="loading-spin" /> Submitting Registration...
                                </span>
                            ) : calculateFee() === 0 ? (
                                'Register for Free'
                            ) : (
                                `Pay ₹${calculateFee()} & Register`
                            )}
                        </button>
                    </form>
                )}
            </div>
        </div>
    );
};

export default Register;
