import Dropdown from '../components/Dropdown'
import { useChangeMotion } from '../components/useChangeMotion'
import EnrollmentAdmin from './EnrollmentAdmin';
import { apiBase } from '../api';
import PageArt from '../components/PageArt';
import { useState } from 'react';
import PaymentReview from './PaymentReview';
import './admin.css';
import { Search, Download, RefreshCw, Trash2, ChevronDown, Mail, Users } from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

function emailLabel(person) {
    const when = person.emailUpdatedAt ? new Date(person.emailUpdatedAt).toLocaleString() : '';
    switch (person.emailStatus) {
        case 'sent': return 'Email sent · ' + when;
        case 'sending': return 'Sending since ' + when;
        case 'unknown': return 'Delivery uncertain · Check mail log';
        case 'failed': return 'Email failed · Retry available';
        default: return 'No email recorded';
    }
}

const Admin = () => {
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [password, setPassword] = useState('');
    const [registrations, setRegistrations] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedEvent, setSelectedEvent] = useState('All');
    const [sortOrder, setSortOrder] = useState('desc');

    const [activeTab, setActiveTab] = useState('registrations');
    const [messages, setMessages] = useState([]);
    const [messageSearch, setMessageSearch] = useState('');

    const [review, setReview] = useState(null);
    const [statusFilter, setStatusFilter] = useState('all');
    const [deleteId, setDeleteId] = useState(null);
    const [deletePasswordInput, setDeletePasswordInput] = useState("");
    const panel = useChangeMotion([activeTab, sortOrder, selectedEvent].join(':'))
    const deleteMotion = useChangeMotion(deleteId, { distance: 0 })
    const [showExportMenu, setShowExportMenu] = useState(false);
    const [showExcelMenu, setShowExcelMenu] = useState(false);

    const exportMenu = useChangeMotion(showExportMenu)
    const excelMenu = useChangeMotion(showExcelMenu)

    // Extract unique events for the filter dropdown
    const allEvents = ['All', ...new Set(registrations.flatMap(reg => reg.events || []))];

    const handleLogin = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            // Verify password by attempting to fetch data
            await Promise.all([
                fetchRegistrations(password),
                fetchMessages(password)
            ]);
            setIsAuthenticated(true);
        } catch {
            setError('Invalid Password or Server Error');
            setIsAuthenticated(false);
        } finally {
            setLoading(false);
        }
    };

    const fetchRegistrations = async (secret = password) => {
        setLoading(true);
        try {
            const res = await fetch(`${apiBase}/registrations`, {headers: {'X-Admin-Secret': secret}});
            if (res.status === 401) throw new Error('Invalid Password');
            if (!res.ok) throw new Error('Failed to fetch data');
            const data = await res.json();
            setRegistrations(data.registrations);
        } catch (err) {
            setError(err.message);
            throw err; // Propagate error to handleLogin
        } finally {
            setLoading(false);
        }
    };

    const fetchMessages = async (secret = password) => {
        try {
            const res = await fetch(`${apiBase}/messages`, {headers: {'X-Admin-Secret': secret}});
            if (res.status === 401) throw new Error('Invalid Password');
            if (!res.ok) throw new Error('Failed to fetch messages');
            const data = await res.json();
            setMessages(data.messages || []);
        } catch (err) {
            setError(err.message);
            throw err;
        }
    };

    const handleDeleteMessage = async (messageId) => {
        if (!window.confirm("Delete this message permanently?")) return;
        try {
            const res = await fetch(`${apiBase}/messages/${encodeURIComponent(messageId)}`, { headers: {'X-Admin-Secret': password},
                method: 'DELETE'
            });
            if (!res.ok) throw new Error('Failed to delete message');
            setMessages(prev => prev.filter(m => m.id !== messageId));
        } catch (err) {
            alert("Error deleting message: " + err.message);
        }
    };

    const filteredMessages = messages.filter(msg =>
        (msg.name || '').toLowerCase().includes(messageSearch.toLowerCase()) ||
        (msg.email || '').toLowerCase().includes(messageSearch.toLowerCase()) ||
        (msg.message || '').toLowerCase().includes(messageSearch.toLowerCase())
    );

    const filteredRegistrations = registrations.filter(reg => {
        const matchesSearch = [reg.fullName, reg.email, reg.phone, reg.transactionId, reg.mathrixId]
            .some(value => String(value || '').toLowerCase().includes(searchTerm.trim().toLowerCase()));
        if (statusFilter !== 'all' && reg.paymentStatus !== statusFilter) return false;

        const matchesEvent = selectedEvent === 'All' || (reg.events || []).includes(selectedEvent);

        return matchesSearch && matchesEvent;
    }).sort((a, b) => {
        const dateA = new Date(a.timestamp || 0);
        const dateB = new Date(b.timestamp || 0);
        return sortOrder === 'desc' ? dateB - dateA : dateA - dateB;
    });

    const groups = new Map();
    for (const reg of filteredRegistrations) {
        const key = reg.groupId || reg;
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(reg);
    }

    const handleExportCSV = (start, end) => {
        const fields = ['mathrixId', 'fullName', 'email', 'phone', 'college', 'course', 'year',
            'specialization', 'foodPreference', 'events', 'workshops', 'transactionId', 'groupId',
            'amountDue', 'paymentStatus'];
        const quote = value => {
            const text = String(value ?? '').replaceAll('"', '""');
            const prefix = /^[=+@\-\s]/.test(text) ? "'" : '';
            return '"' + prefix + text + '"';
        };
        const rows = filteredRegistrations.slice(start, end).map(reg =>
            fields.map(key => quote(reg[key])).join(','));
        const headers = fields.map(key => key === 'transactionId' ? 'UPI Reference Number' : key);
        const file = new Blob(['\uFEFF', [headers.join(','), ...rows].join('\r\n')], {type: 'text/csv;charset=utf-8'});
        const link = document.createElement('a');
        link.href = URL.createObjectURL(file);
        link.download = `mathrix_${start + 1}_${end}.csv`;
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 1000);
        setShowExcelMenu(false);
    };

    const handleExport = (targetEvent) => {
        let exportData = [];
        let title = "Mathrix Registrations";
        let filename = "mathrix_registrations.pdf";

        if (targetEvent === "current") {
            exportData = filteredRegistrations;
            title = "Mathrix Registrations (Filtered View)";
        } else {
            // Filter all registrations for the specific event
            exportData = registrations.filter(reg => (reg.events || []).includes(targetEvent));
            title = `Mathrix Registrations - ${targetEvent}`;
            filename = `mathrix_${targetEvent.replace(/\s+/g, '_')}.pdf`;
        }

        // Use Landscape orientation
        const doc = new jsPDF({ orientation: 'landscape' });

        // Add Title
        doc.setFontSize(18);
        doc.text(title, 14, 22);

        // Add Date
        doc.setFontSize(11);
        doc.setTextColor(100);
        const dateStr = new Date().toLocaleString();
        doc.text(`Generated on: ${dateStr}`, 14, 28);

        // Define Columns
        const columns = [
            { header: 'S.No', dataKey: 'sno' },
            { header: 'MID', dataKey: 'mathrixId' },
            { header: 'Full Name', dataKey: 'fullName' },
            { header: 'Email', dataKey: 'email' },
            { header: 'Phone', dataKey: 'phone' },
            { header: 'College', dataKey: 'college' },
            { header: 'Course', dataKey: 'course' },
            { header: 'Year', dataKey: 'year' },
            { header: 'Specialization', dataKey: 'specialization' },
            { header: 'Food', dataKey: 'foodPreference' },
            { header: 'UPI Ref. No.', dataKey: 'transactionId' },
            { header: 'Events', dataKey: 'events' },
        ];

        // Format Data Rows
        const rows = exportData.map((reg, index) => ({
            sno: index + 1,
            mathrixId: reg.mathrixId || '-',
            fullName: reg.fullName,
            email: reg.email,
            phone: reg.phone,
            college: reg.college,
            course: reg.course || '-',
            year: reg.year || '-',
            specialization: reg.specialization,
            foodPreference: reg.foodPreference || '-',
            transactionId: [reg.transactionId, reg.paymentStatus].filter(Boolean).join(' '),
            events: [...(reg.events || []), ...(reg.workshops || [])].join(', ')
        }));

        // Generate Table
        autoTable(doc, {
            head: [columns.map(col => col.header)],
            body: rows.map(row => columns.map(col => row[col.dataKey])),
            startY: 35,
            styles: { fontSize: 7, cellPadding: 2, overflow: 'linebreak' },
            headStyles: { fillColor: [236, 72, 153], textColor: 255, fontStyle: 'bold' },
            alternateRowStyles: { fillColor: [245, 245, 245] },
            columnStyles: {
                0: { cellWidth: 8, halign: 'center' },  // S.No
                1: { cellWidth: 15, halign: 'center' }, // MID
                2: { cellWidth: 25 },                   // Full Name
                3: { cellWidth: 35 },                   // Email
                4: { cellWidth: 22 },                   // Phone
                5: { cellWidth: 30 },                   // College
                6: { cellWidth: 12 },                   // Course
                7: { cellWidth: 8, halign: 'center' },  // Year
                8: { cellWidth: 15 },                   // Specialization
                9: { cellWidth: 14, halign: 'center' }, // Food
                10: { cellWidth: 26 },                  // UPI Ref. No.
                11: { cellWidth: 'auto' }               // Events
            },
            margin: { top: 35, left: 10, right: 10 }
        });

        // Save PDF
        doc.save(filename);
        setShowExportMenu(false);
    };

    const [sendingGroup, setSendingGroup] = useState(null);
    // Count the entire payment, even when a filter hides some attendees.
    const emailGroups = new Map();
    for (const person of registrations) {
        if (!person.groupId || person.paymentStatus !== 'verified' || !person.mathrixId) continue;
        if (!emailGroups.has(person.groupId)) emailGroups.set(person.groupId, { total: 0, sent: 0, recipients: [] });
        const group = emailGroups.get(person.groupId);
        group.total++;
        if (person.emailStatus === 'sent') group.sent++;
        if (!person.emailStatus || person.emailStatus === 'failed') group.recipients.push(person);
    }

    const sendAcknowledgements = async (groupId) => {
        const { recipients } = emailGroups.get(groupId);
        const list = recipients.map(person => `${person.fullName} · ${person.email}`).join('\n');
        const action = recipients.every(p => p.emailStatus === 'failed') ? 'Retry failed emails for' : 'Send individual acknowledgement PDFs to';
        if (!recipients.length || !window.confirm(`${action} these recipients?\n\n${list}`)) return;

        setSendingGroup(groupId);
        const results = [];
        try {
            for (const person of recipients) {
                try {
                    const res = await fetch(`${apiBase}/acknowledgements/email`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json', 'X-Admin-Secret': password },
                        body: JSON.stringify({ mid: person.mathrixId })
                    });
                    const result = await res.json();
                    if (!res.ok) throw new Error(result.detail || 'Email failed.');
                    results.push(result.status === 'preview'
                        ? `Demo preview · No email sent to ${person.email}\n${result.body}`
                        : `Sent to ${person.email}`);
                } catch (err) {
                    results.push(`${person.email} · ${err.message}`);
                }
            }
            try {
                await fetchRegistrations();
            } catch {
                results.push('Could not refresh email counts. Refresh registrations before retrying.');
            }
            alert(results.join('\n\n'));
        } finally {
            setSendingGroup(null);
        }
    };

    const verifyPayment = async (reg) => {
        const res = await fetch(`${apiBase}/registration-groups/${reg.groupId}/verify`, {
            method: 'PUT', headers: { 'X-Admin-Secret': password }
        });
        if (!res.ok) throw new Error('Registration could not be verified. Refresh registrations and check its status.');
        setReview(null);
        await fetchRegistrations();
    };

    const initiateDelete = (reg) => {
        setDeleteId(reg.paymentStatus
            ? '/registration-groups/' + reg.groupId + '/' + reg.mathrixId
            : '/registrations/' + encodeURIComponent(reg.transactionId));
        setDeletePasswordInput("");
    };

    const confirmDelete = async () => {
        try {
            const res = await fetch(`${apiBase}${deleteId}`, { headers: {'X-Admin-Secret': deletePasswordInput},
                method: 'DELETE'
            });

            if (!res.ok) {
                const errorText = await res.text();
                try {
                    const errorJson = JSON.parse(errorText);
                    throw new Error(errorJson.detail || 'Failed to delete');
                } catch {
                    throw new Error(errorText || `Failed to delete (Status: ${res.status})`);
                }
            }

            // Refresh list
            fetchRegistrations(password);
            alert("Registration deleted successfully");
            setDeleteId(null);
        } catch (err) {
            alert("Error deleting registration: " + err.message);
        } finally {
            setDeletePasswordInput('');
        }
    };


    if (!isAuthenticated) {
        return (
            <div className="container mx-auto px-4 py-32 min-h-screen flex justify-center items-center">
                <div data-reveal
                    className="glass-card p-10 max-w-md w-full text-center"
                >
                    <PageArt page="admin" />
                    <h2 className="text-2xl font-bold text-white mb-6">Admin Access</h2>
                    <form onSubmit={handleLogin} className="space-y-4">
                        <input
                            type="password"
                            placeholder="Enter Admin Password"
                            className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-emerald-300"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                        />
                        {error && <p className="text-red-400 text-sm">{error}</p>}
                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full btn btn-primary py-3 flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
                        >
                            {loading ? (
                                <>
                                    <RefreshCw className="loading-spin" size={20} />
                                    <span>Verifying...</span>
                                </>
                            ) : (
                                "Login"
                            )}
                        </button>
                    </form>
                </div>
            </div>
        );
    }


    return (
        <div className="admin-workspace">
            {review && <PaymentReview reg={review} password={password}
                members={review.groupId ? registrations.filter(r => r.groupId === review.groupId) : [review]}
                onVerify={verifyPayment} onClose={() => setReview(null)} />}
            {/* Delete Confirmation Modal */}
            {deleteId && (
                <div ref={deleteMotion} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-sm">
                    <div className="bg-[#15251e] border border-red-500/30 p-8 rounded-2xl max-w-sm w-full shadow-2xl">
                        <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                            <Trash2 className="text-red-500" /> Confirm Delete
                        </h3>
                        <p className="text-gray-400 mb-6 text-sm">
                            Re-enter the admin password to permanently remove this registration. This action cannot be undone.
                        </p>
                        <input
                            type="password"
                            placeholder="Admin password"
                            className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-red-500/50 mb-6"
                            value={deletePasswordInput}
                            onChange={(e) => setDeletePasswordInput(e.target.value)}
                        />
                        <div className="flex gap-4">
                            <button
                                onClick={() => { setDeletePasswordInput(''); setDeleteId(null) }}
                                className="flex-1 py-3 rounded-xl border border-white/10 text-gray-300 hover:bg-white/5 font-medium"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={confirmDelete}
                                className="flex-1 py-3 rounded-xl bg-red-500/20 text-red-400 hover:bg-red-500/30 border border-red-500/30 font-bold"
                            >
                                Delete
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <div className="admin-tabs">
                <button aria-pressed={activeTab === 'registrations'} onClick={() => setActiveTab('registrations')}>
                    <Users size={16}/> Registrations ({registrations.length})
                </button>
                <button aria-pressed={activeTab === 'messages'} onClick={() => setActiveTab('messages')}>
                    <Mail size={16}/> Messages ({messages.length})
                </button>
                <button aria-pressed={activeTab === 'enrollments'} onClick={() => setActiveTab('enrollments')}>Event enrollments</button>
                <button onClick={() => window.location.reload()}>Sign out</button>
            </div>
            {error && <p role="alert">{error}</p>}
            <div ref={panel}>
            {activeTab === "enrollments" ? <EnrollmentAdmin password={password}/> : activeTab === 'messages' ? (
                <div>
                    <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
                        <h1 className="text-3xl font-bold text-white">Contact Messages <span className="text-pink-400 text-lg tracking-normal ml-2">({messages.length})</span></h1>
                        <button onClick={() => fetchMessages(password)} className="p-3 bg-white/5 hover:bg-white/10 rounded-xl text-white" title="Refresh Messages">
                            <RefreshCw size={20} className={loading ? "loading-spin" : ""} />
                        </button>
                    </div>

                    <div className="glass-card p-6 mb-8">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                            <input
                                type="text"
                                placeholder="Search by name, email, or message..."
                                className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-white focus:outline-none focus:border-pink-400/50"
                                value={messageSearch}
                                onChange={(e) => setMessageSearch(e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="space-y-4">
                        {filteredMessages.map((msg) => (
                            <div key={msg.id} className="glass-card p-6 flex flex-col md:flex-row justify-between gap-4">
                                <div className="space-y-2 flex-1 min-w-0">
                                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                                        <h3 className="text-lg font-bold text-white">{msg.name}</h3>
                                        <a href={`mailto:${msg.email}`} className="text-sm text-pink-400 hover:underline font-mono">{msg.email}</a>
                                        {msg.timestamp && (
                                            <span className="text-xs text-gray-500 font-mono">
                                                {new Date(msg.timestamp).toLocaleString()}
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-gray-300 whitespace-pre-wrap break-words">{msg.message}</p>
                                </div>
                                <div className="flex items-start justify-end">
                                    <button
                                        onClick={() => handleDeleteMessage(msg.id)}
                                        className="text-red-400 hover:text-red-300 p-2 rounded-lg hover:bg-red-500/10"
                                        title="Delete Message"
                                    >
                                        <Trash2 size={18} />
                                    </button>
                                </div>
                            </div>
                        ))}
                        {filteredMessages.length === 0 && (
                            <div className="glass-card p-10 text-center text-gray-500">
                                No contact messages found.
                            </div>
                        )}
                    </div>
                </div>
            ) : (
            <>
            <div className="admin-title">
                <h1>Registration review</h1>
                <div className="admin-tools">
                    <button onClick={() => fetchRegistrations()} className="p-3 bg-white/5 hover:bg-white/10 rounded-xl text-white" title="Refresh">
                        <RefreshCw size={20} className={loading ? "loading-spin" : ""} />
                    </button>
                    <div className="relative ml-2">
                        <button
                            onClick={() => setShowExcelMenu(!showExcelMenu)}
                            className="btn bg-blue-500/20 text-blue-400 hover:bg-blue-500/30 border-blue-500/30 flex items-center gap-2"
                        >
                            <Download size={18} /> CSV <ChevronDown size={16} />
                        </button>
                        {showExcelMenu && (
                            <div ref={excelMenu} className="absolute right-0 mt-2 w-56 bg-[#15251e] border border-white/10 rounded-xl shadow-xl z-50 overflow-hidden max-h-60 overflow-y-auto">
                                {(() => {
                                    const batchSize = 60;
                                    const total = filteredRegistrations.length;
                                    const batches = [];
                                    if (total === 0) {
                                        return <div className="px-4 py-3 text-sm text-gray-500">No records</div>;
                                    }
                                    for (let i = 0; i < total; i += batchSize) {
                                        const end = Math.min(i + batchSize, total);
                                        batches.push(
                                            <button
                                                key={i}
                                                onClick={() => handleExportCSV(i, end)}
                                                className="w-full text-left px-4 py-2 text-sm text-gray-400 hover:bg-white/5 hover:text-white"
                                            >
                                                Rows {i + 1} - {end}
                                            </button>
                                        );
                                    }
                                    return batches;
                                })()}
                            </div>
                        )}
                    </div>
                    <div className="relative">
                        <button
                            onClick={() => setShowExportMenu(!showExportMenu)}
                            className="btn bg-green-500/20 text-green-400 hover:bg-green-500/30 border-green-500/30 flex items-center gap-2"
                        >
                            <Download size={18} /> PDF <ChevronDown size={16} />
                        </button>

                        {showExportMenu && (
                            <div ref={exportMenu} className="absolute right-0 mt-2 w-56 bg-[#15251e] border border-white/10 rounded-xl shadow-xl z-50 overflow-hidden">
                                <button
                                    onClick={() => handleExport('current')}
                                    className="w-full text-left px-4 py-3 text-sm text-gray-300 hover:bg-white/5 hover:text-white"
                                >
                                    Current View
                                </button>
                                <div className="h-px bg-white/10 my-1"></div>
                                <div className="max-h-60 overflow-y-auto">
                                    {allEvents.filter(e => e !== 'All').map((event, index) => (
                                        <button
                                            key={index}
                                            onClick={() => handleExport(event)}
                                            className="w-full text-left px-4 py-2 text-sm text-gray-400 hover:bg-white/5 hover:text-white"
                                        >
                                            {event}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <div className="admin-filters">
                <div className="relative flex-1">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                    <input
                        type="text"
                        placeholder="Name, MID, email, phone or UPI ref"
                        className="w-full bg-black/20 border border-white/10 rounded-xl pl-12 pr-4 py-3 text-white focus:outline-none focus:border-emerald-300"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                <div className="relative w-full md:w-48">
                    <Dropdown label="Sort registrations" value={sortOrder} onChange={setSortOrder}
                        options={[{value:'desc',label:'Newest first'},{value:'asc',label:'Oldest first'}]} />
                </div>
                <div className="relative w-full md:w-64">
                    <Dropdown label="Filter by event" value={selectedEvent} onChange={setSelectedEvent}
                        options={allEvents.map(value => ({value, label:value}))} />
                </div>
            </div>

            <div className="admin-status">
                {['all', 'pending', 'verified'].map(value => <button key={value}
                    aria-pressed={statusFilter === value} onClick={() => setStatusFilter(value)}>{value}</button>)}
                <span>{groups.size} {groups.size === 1 ? 'group' : 'groups'} · {filteredRegistrations.length} {filteredRegistrations.length === 1 ? 'attendee' : 'attendees'}</span>
            </div>
            {Array.from(groups.values(), people => {
                const reg = people[0]
                const emails = emailGroups.get(reg.groupId)
                return <section className="payment-card" key={reg.groupId || reg.transactionId}>
                    <div className="payment-head">
                        <span className="payment-state" data-state={reg.paymentStatus}>{reg.paymentStatus || 'Legacy'}</span>
                        {reg.amountDue === 0 ? <span>Free CEG entry</span> : <span>UPI ref <strong>{reg.transactionId}</strong></span>}
                        {reg.amountDue != null && <span>Group total <strong>₹{reg.amountDue}</strong></span>}
                        <div className="payment-actions">
                            {(reg.paymentStatus || reg.screenshotUrl) && <button onClick={() => setReview(reg)}>
                                {reg.paymentStatus === 'pending' ? 'Review' : 'View'} {reg.amountDue === 0 ? 'registration' : 'payment'}
                            </button>}
                            {emails && <button disabled={!!sendingGroup || !emails.recipients.length}
                                onClick={() => sendAcknowledgements(reg.groupId)}>
                                <Mail size={16} />
                                {sendingGroup === reg.groupId ? 'Sending…' :
                                    emails.sent === emails.total ? 'All emailed' :
                                    !emails.recipients.length ? 'Check email status' :
                                    emails.recipients.every(p => p.emailStatus === 'failed') ? 'Retry failed emails' :
                                    'Email acknowledgement'}
                                <span>{emails.sent}/{emails.total} sent</span>
                            </button>}
                        </div>
                    </div>
                    {people.map(person => <div key={person.mathrixId || person.email} className="admin-person">
                        <div><strong>{person.fullName}</strong><p>MID {person.mathrixId || '—'}</p>
                            <p>{person.email}</p><p>{person.phone}</p></div>
                        <div>{person.college}<p>{[person.course, person.specialization, person.year && 'Year ' + person.year].filter(Boolean).join(' · ')}</p>
                            <p>{person.foodPreference}</p></div>
                        <div>{[...(person.events || []), ...(person.workshops || [])].map(name => <p key={name}>{name}</p>)}</div>
                        <div className="admin-actions">
                            {emails && <span className="email-status" data-status={person.emailStatus}>{emailLabel(person)}</span>}
                            <button aria-label={`Delete ${person.fullName}`} onClick={() => initiateDelete(person)}><Trash2 size={16}/></button>
                        </div>
                    </div>)}
                </section>
            })}
            {!groups.size && <p className="py-8 text-center">No matching registrations.</p>}
            </>
            )}
            </div>
        </div >
    );
};

export default Admin;
