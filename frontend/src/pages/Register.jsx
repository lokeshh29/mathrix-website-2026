import { eventFees, workshopFee } from '../fees';
import EditionTitle from '../components/EditionTitle';
import PaymentStep from '../components/PaymentStep';
import { apiBase } from '../api';
import React, { useState, useEffect } from 'react';
import {
    CheckCircle,
    AlertCircle,
    AlertTriangle,
    Plus,
    Trash2,
    UserPlus,
    Users,
    Info,
    Clock,
    Bot,
} from 'lucide-react';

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

    const [collegeType, setCollegeType] = useState('other');
    const [status, setStatus] = useState('idle');
    const [rulesAccepted, setRulesAccepted] = useState(false);
    const [message, setMessage] = useState('');
    const [reviewing, setReviewing] = useState(false);
    const [responseIds, setResponseIds] = useState([]);
    const [closedEvents, setClosedEvents] = useState([]);

    useEffect(() => {
        if (reviewing || status === 'success') return;
        const controller = new AbortController();
        const fetchAvailability = async () => {
            try {
                const response = await fetch(
                    `${apiBase}/events/availability?college=${collegeType}`, { signal: controller.signal }
                );
                if (response.ok) {
                    const data = await response.json();
                    const fullEvents = Object.keys(data).filter((evt) => data[evt].isFull);
                    setClosedEvents(old => old.length === fullEvents.length && old.every(ev => fullEvents.includes(ev)) ? old : fullEvents);
                }
            } catch (error) {
                if (!controller.signal.aborted) console.error('Failed to fetch availability', error);
            }
        };

        fetchAvailability();
        const interval = setInterval(fetchAvailability, 30000);
        return () => {
            controller.abort();
            clearInterval(interval);
        };
    }, [collegeType, reviewing, status]);

    useEffect(() => {
        setAttendees((prev) =>
            prev.map((a) => ({
                ...a,
                foodPreference: collegeType === 'ceg' ? undefined : a.foodPreference,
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
                foodPreference: collegeType === 'ceg' ? undefined : '',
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
        const eventsFee = hasEvents ? eventFees[collegeType] : 0;
        return eventsFee + (hasWorkshop ? workshopFee : 0);
    };

    const calculateFee = () => {
        return attendees.reduce((sum, attendee) => sum + getAttendeeFee(attendee), 0);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        setMessage('');

        try {
            if (!rulesAccepted) throw new Error('Please accept the instructions and guidelines.');

            attendees.forEach((attendee, index) => {
                const label = `Attendee #${index + 1} (${attendee.fullName || 'Unnamed'})`;
                if (collegeType === 'other' && !attendee.foodPreference) {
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

            // Read text fields once instead of re-rendering the event list on each keystroke.
            const fields = new FormData(e.currentTarget);
            const snapshot = attendees.map(attendee => {
                const copy = { ...attendee };
                for (const field of ['fullName', 'email', 'phone', 'year', 'course', 'specialization', 'college']) {
                    const key = attendee.id + '-' + field;
                    if (fields.has(key)) copy[field] = fields.get(key).trim();
                    if (!copy[field]) throw new Error('Please complete all attendee details.');
                }
                return copy;
            });
            setAttendees(snapshot);
            setStatus('idle');
            setReviewing(true);
            window.scrollTo({ top: 0, behavior: 'instant' });
        } catch (error) {
            setStatus('error');
            setMessage(error.message);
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
        <div className="container registration">
            <EditionTitle>Event <em>registration</em></EditionTitle>
            <div className="registration-body">
                {status === 'success' ? (
                    <div className="text-center py-12">
                        <CheckCircle size={64} className="text-[#92c7aa] mx-auto mb-6" />
                        <h2 className="text-3xl font-bold text-white mb-2">Registration submitted</h2>
                        <p className="text-gray-400 mb-6">{message}</p>

                        <div className="space-y-4 mb-8">
                            <p className="text-gray-300">Your Mathrix IDs</p>
                            <div className="flex flex-wrap justify-center gap-4">
                                {responseIds.map((id) => (
                                    <div key={id} className="flex flex-col items-center gap-2">
                                        <span className="bg-[#15251e] px-4 py-2 rounded-lg font-mono text-[#92c7aa] font-bold border border-[#92c7aa]/30">
                                            {id}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {registrationSummary.length > 0 && (
                            <div className="max-w-xl mx-auto text-left bg-[#15251e]/90 border border-[#92c7aa]/25 rounded-2xl p-5 mb-8 space-y-3">
                                <h3 className="text-sm font-bold uppercase tracking-wider text-[#92c7aa]">
                                    Registration Summary
                                </h3>
                                <ol className="space-y-2 text-sm text-gray-200">
                                    {registrationSummary.map((item, idx) => (
                                        <li key={item.key} className="flex items-start gap-2">
                                            <span className="font-mono text-[#c0dacb] font-bold">{idx + 1}.</span>
                                            <span>
                                                <span className="font-semibold text-white">{item.eventName}</span>
                                                {item.badge && (
                                                    <span className="ml-1.5 text-[11px] font-medium px-1.5 py-0.5 rounded bg-[#92c7aa]/15 text-[#c0dacb] border border-[#92c7aa]/30">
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
                ) : reviewing ? (
                    <PaymentStep
                        attendees={attendees}
                        collegeType={collegeType}
                        total={calculateFee()}
                        summary={registrationSummary}
                        onEdit={() => setReviewing(false)}
                        onSubmitted={result => {
                            setResponseIds(result.ids);
                            setMessage('Transaction ' + result.transactionId + ' is awaiting verification by the organizers. Keep your Mathrix IDs and payment receipt.');
                            setStatus('success');
                            window.scrollTo({ top: 0, behavior: 'instant' });
                        }}
                    />
                ) : (
                    <form onSubmit={handleSubmit} className="space-y-8">
                        <p className="text-gray-300">Register individually or with up to two teammates. We’ll check for time clashes as you select events.</p>
                        {/* 1. College Category */}
                        <div className="registration-panel">
                            <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                                <Users className="text-[#92c7aa]" size={20} />
                                <span>Step 1: College Category</span>
                            </h3>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <label
                                    className={`p-4 rounded-xl border cursor-pointer transition-all ${collegeType === 'ceg'
                                            ? 'bg-[#92c7aa]/15 border-[#92c7aa] text-white shadow-[0_0_18px_rgba(146,199,170,0.16)]'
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
                                    <div className="text-center text-sm text-[#c0dacb] mt-1">1–3 Events: ₹{eventFees.ceg} / Person</div>
                                    <div className="text-center text-xs text-gray-300 mt-0.5">Workshop: ₹{workshopFee} / Person (Separate)</div>
                                </label>
                                <label
                                    className={`p-4 rounded-xl border cursor-pointer transition-all ${collegeType === 'other'
                                            ? 'bg-[#92c7aa]/15 border-[#92c7aa] text-white shadow-[0_0_18px_rgba(146,199,170,0.16)]'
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
                                    <div className="text-center text-sm opacity-90 mt-1">1–3 Events: ₹{eventFees.other} / Person</div>
                                    <div className="text-center text-xs text-[#c0dacb] mt-1 font-medium">
                                        Workshop: ₹{workshopFee} / Person (Separate) • Lunch Provided
                                    </div>
                                </label>
                            </div>
                        </div>

                        {/* 2. Instructions */}
                        <div className="registration-guide space-y-4">
                            <h4 className="text-pink-300 flex items-center gap-2 text-lg">
                                <AlertCircle size={20} /> Important Instructions
                            </h4>
                            <ul className="list-disc list-inside text-sm text-gray-300 space-y-2 pl-1 leading-relaxed">
                                <li>Each person can attend up to 3 events (Feb 5) + the Pre-Symposium Workshop (Jan 23).</li>
                                <li>Only 1 event can be selected per time slot (10:30–11:30, 11:45–12:45, and 2:00–3:00).</li>
                                <li>
                                    <strong>Fees:</strong> Feb 5 symposium events (1–3 events) are <strong>₹{eventFees.ceg} per person</strong> for
                                    CEG students and <strong>₹{eventFees.other} per person</strong> for other college participants. The Pre-Symposium
                                    Workshop (Jan 23) is <strong>₹{workshopFee} per person separately</strong>.
                                </li>
                                <li>
                                    <strong>Round 2 Overlap Note:</strong> Math Treasure Hunt Round 2 (2:00 – 3:00 PM) overlaps with
                                    2:00 PM events (War of Wits &amp; Fractal Factory). If you qualify for Treasure Hunt Round 2, you cannot attend the 2:00 PM event.
                                </li>
                                <li>For team events, add your teammates in Step 2 so the team size matches the event requirement.</li>
                                <li>Participation certificates will be provided to all participants.</li>
                                <li>Pay once for the entire group by QR code and enter the transaction ID. The organizers will check the payment.</li>
                                <li>Registration fee is non-refundable.</li>
                                {collegeType === 'ceg' && (
                                    <li className="text-[#c0dacb] font-bold">
                                        CEG students: ₹{eventFees.ceg} per person for 1–3 Feb 5 events (ID card verification required at the venue). Workshop fee is ₹{workshopFee} per person separately.
                                    </li>
                                )}
                            </ul>

                            <label className="flex items-center gap-3 p-4 bg-black/30 rounded-xl cursor-pointer hover:bg-black/40 border border-white/10 select-none text-white group">
                                <input
                                    type="checkbox"
                                    checked={rulesAccepted}
                                    onChange={(e) => setRulesAccepted(e.target.checked)}
                                    className="h-5 w-5 accent-[#92c7aa] rounded cursor-pointer"
                                />
                                <span className="font-medium text-sm sm:text-base">
                                    I have read the instructions and agree to follow the schedule and guidelines.
                                </span>
                            </label>
                        </div>

                        {/* 3. Attendees List */}
                        <fieldset disabled={!rulesAccepted} className="space-y-6 min-w-0 disabled:opacity-50">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <h3 className="text-xl font-bold text-white flex items-center gap-2">
                                    <UserPlus className="text-[#92c7aa]" size={20} />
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
                                        className="registration-panel relative overflow-hidden"
                                    >
                                        <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-[#92c7aa] to-[#1c382d]" />

                                        <div className="flex justify-between items-center mb-6">
                                            <div className="flex items-center gap-3">
                                                <h4 className="text-lg font-bold text-white">Attendee #{index + 1}</h4>
                                                <span className="text-xs font-mono px-2.5 py-0.5 rounded-full bg-[#92c7aa]/15 text-[#c0dacb] border border-[#92c7aa]/30">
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
                                                    name={attendee.id + '-fullName'}
                                                    defaultValue={attendee.fullName}
                                                    onBlur={(e) => handleAttendeeChange(attendee.id, 'fullName', e.target.value)}
                                                    className="w-full bg-black/30 border border-white/10 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-[#92c7aa]/60"
                                                    placeholder="John Doe"
                                                />
                                            </div>
                                            <div className="space-y-1">
                                                <label className="text-xs text-gray-400 uppercase font-bold tracking-wider ml-1">Email</label>
                                                <input
                                                    required
                                                    type="email"
                                                    name={attendee.id + '-email'}
                                                    defaultValue={attendee.email}
                                                    className="w-full bg-black/30 border border-white/10 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-[#92c7aa]/60"
                                                    placeholder="john@example.com"
                                                />
                                            </div>
                                            <div className="space-y-1">
                                                <label className="text-xs text-gray-400 uppercase font-bold tracking-wider ml-1">Phone</label>
                                                <input
                                                    required
                                                    type="tel"
                                                    name={attendee.id + '-phone'}
                                                    defaultValue={attendee.phone}
                                                    className="w-full bg-black/30 border border-white/10 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-[#92c7aa]/60"
                                                    placeholder="+91 98765 43210"
                                                />
                                            </div>
                                            <div className="space-y-1">
                                                <label className="text-xs text-gray-400 uppercase font-bold tracking-wider ml-1">Year</label>
                                                <select
                                                    required
                                                    name={attendee.id + '-year'}
                                                    defaultValue={attendee.year}
                                                    style={{ colorScheme: 'dark' }}
                                                    className="w-full bg-[#15251e] border border-white/10 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-[#92c7aa]/60 [&>option]:bg-[#15251e] [&>option]:text-white"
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
                                                    name={attendee.id + '-course'}
                                                    defaultValue={attendee.course}
                                                    className="w-full bg-black/30 border border-white/10 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-[#92c7aa]/60"
                                                    placeholder="B.E. / B.Tech / M.Sc."
                                                />
                                            </div>
                                            <div className="space-y-1">
                                                <label className="text-xs text-gray-400 uppercase font-bold tracking-wider ml-1">Specialization</label>
                                                <input
                                                    required
                                                    type="text"
                                                    name={attendee.id + '-specialization'}
                                                    defaultValue={attendee.specialization}
                                                    className="w-full bg-black/30 border border-white/10 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-[#92c7aa]/60"
                                                    placeholder="CSE / Mathematics"
                                                />
                                            </div>
                                            {collegeType === 'other' && (
                                                <div className="space-y-1 md:col-span-2">
                                                    <label className="text-xs text-gray-400 uppercase font-bold tracking-wider ml-1">College Name</label>
                                                    <input
                                                        required
                                                        type="text"
                                                        name={attendee.id + '-college'}
                                                        defaultValue={attendee.college}
                                                        className="w-full bg-black/30 border border-white/10 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-[#92c7aa]/60"
                                                        placeholder="Enter your college name"
                                                    />
                                                </div>
                                            )}
                                            {collegeType === 'other' && (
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
                                                                    className={`py-2.5 px-4 rounded-lg border text-sm font-semibold transition-all cursor-pointer ${active
                                                                            ? 'bg-[#92c7aa]/15 border-[#92c7aa] text-white'
                                                                            : 'bg-black/30 border-white/10 text-gray-400 hover:bg-white/5'
                                                                        }`}
                                                                >
                                                                    {option === 'Veg' ? 'Veg' : 'Non-Veg'}
                                                                </button>
                                                            );
                                                        })}
                                                    </div>
                                                </div>
                                            )}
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
                                                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs border ${needsMore
                                                                        ? 'bg-yellow-500/10 border-yellow-500/30 text-yellow-200'
                                                                        : 'bg-[#92c7aa]/10 border-[#92c7aa]/30 text-[#c0dacb]'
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
                                                <div className="bg-black/25 border border-[#92c7aa]/25 rounded-xl p-3.5 space-y-2.5">
                                                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/5 pb-2">
                                                        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#c0dacb]">
                                                            <Bot size={13} className="text-[#92c7aa]" />
                                                            Pre-Symposium Workshop • Jan 23, 2027
                                                        </span>
                                                        <span className="text-[11px] text-[#c0dacb] font-semibold">
                                                            ₹{workshopFee} / person (fixed) • Separate date
                                                        </span>
                                                    </div>
                                                    <div className="grid grid-cols-1 gap-2.5">
                                                        {WORKSHOP_OPTIONS.map((ws) => {
                                                            const isSelected = (attendee.workshops || []).includes(ws.name);
                                                            return (
                                                                <label
                                                                    key={ws.name}
                                                                    className={`flex items-start gap-3 p-3 rounded-xl border text-sm transition-all cursor-pointer ${isSelected
                                                                            ? 'bg-[#92c7aa]/15 border-[#92c7aa] text-white'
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
                                                                        className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 ${isSelected
                                                                                ? 'bg-[#92c7aa] border-[#92c7aa]'
                                                                                : 'border-gray-500'
                                                                            }`}
                                                                    >
                                                                        {isSelected && (
                                                                            <CheckCircle size={12} className="text-[#090e0c]" />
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
                                                            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#c0dacb]">
                                                                <Clock size={13} className="text-[#92c7aa]" />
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
                                                                        className={`flex items-start gap-3 p-3 rounded-xl border text-sm transition-all ${isSelected
                                                                                ? 'bg-[#92c7aa]/15 border-[#92c7aa] text-white cursor-pointer'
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
                                                                            className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 ${isSelected
                                                                                    ? 'bg-[#92c7aa] border-[#92c7aa]'
                                                                                    : 'border-gray-500'
                                                                                }`}
                                                                        >
                                                                            {isSelected && (
                                                                                <CheckCircle size={12} className="text-[#090e0c]" />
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
                        </fieldset>

                        {calculateFee() > 0 && (
                            <div
                                className={`bg-[#15251e]/80 p-6 sm:p-8 rounded-2xl border border-white/10 space-y-4 ${
                                    !rulesAccepted ? 'opacity-50 pointer-events-none' : ''
                                }`}
                            >
                                <h3 className="text-xl font-bold text-white flex items-center gap-2">
                                    <span className="w-1 h-6 bg-[#92c7aa] rounded-full" />
                                    Step 3: Fee Summary
                                </h3>

                                <div className="flex flex-col sm:flex-row gap-6 items-start sm:items-center justify-between bg-black/30 p-6 rounded-xl border border-white/5">
                                    <div className="space-y-2">
                                        <p className="text-gray-400 text-sm uppercase tracking-wider">
                                            Total Registration Fee
                                        </p>
                                        <p className="text-5xl font-mono font-bold text-[#92c7aa]">₹{calculateFee()}</p>
                                        <div className="text-xs text-gray-400 space-y-1 pt-1">
                                            {attendees.map((a, idx) => {
                                                const fee = getAttendeeFee(a);
                                                if (fee === 0) return null;
                                                const parts = [];
                                                if (a.events.length > 0) parts.push(`${a.events.length} event(s): ₹${eventFees[collegeType]}`);
                                                if ((a.workshops?.length || 0) > 0) parts.push(`Workshop: ₹${workshopFee}`);
                                                return (
                                                    <div key={a.id}>
                                                        {a.fullName?.trim() || `Attendee #${idx + 1}`}: {parts.join(' + ')} = <span className="text-white font-mono">₹{fee}</span>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>

                                </div>
                            </div>
                        )}

                        {registrationSummary.length > 0 && (
                            <div className="bg-[#15251e]/80 border border-[#92c7aa]/25 rounded-2xl p-5 space-y-3">
                                <h3 className="text-sm font-bold uppercase tracking-wider text-[#92c7aa]">
                                    Registration Summary
                                </h3>
                                <ol className="space-y-1.5 text-sm text-gray-200">
                                    {registrationSummary.map((item, idx) => (
                                        <li key={item.key} className="flex items-start gap-2">
                                            <span className="font-mono text-[#c0dacb] font-bold">{idx + 1}.</span>
                                            <span>
                                                <span className="font-semibold text-white">{item.eventName}</span>
                                                {item.badge && (
                                                    <span className="ml-1.5 text-[11px] font-medium px-1.5 py-0.5 rounded bg-[#92c7aa]/15 text-[#c0dacb] border border-[#92c7aa]/30">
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
                            disabled={!rulesAccepted}
                            type="submit"
                            className="w-full btn btn-primary py-4 text-xl font-bold shadow-[0_0_24px_rgba(146,199,170,0.22)] disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none hover:scale-[1.01] active:scale-[0.99]"
                        >
                            Continue to payment
                        </button>
                    </form>
                )}
            </div>
        </div>
    );
};

export default Register;
