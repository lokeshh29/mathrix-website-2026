import React, { useState } from 'react';
import { ArrowUpRight, Mail, MapPin, Phone, Send } from 'lucide-react';

const locations = ['Department of Mathematics', 'TAG Auditorium'];

const Contact = () => {
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        message: ''
    });

    const phoneContacts = [
        { name: "Lokesh Kumar R", phone: "+91 63825 10480" },
        { name: "Edwin Joyel J S", phone: "+91 91764 11211" },
        { name: "Yogasri R", phone: "+91 80723 63412" },
    ];

    const [status, setStatus] = useState("idle"); // idle, loading, success, error

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setStatus("loading");

        try {
            const BASE_URL = (import.meta.env.VITE_API_URL || (import.meta.env.DEV ? "http://127.0.0.1:8000" : "http://localhost:8000")).replace(/\/$/, "");
            const API_URL = `${BASE_URL}/send-email`;

            const response = await fetch(API_URL, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(formData),
            });

            if (response.ok) {
                setStatus("success");
                setFormData({ name: '', email: '', message: '' });
                setTimeout(() => setStatus("idle"), 5000);
            } else {
                setStatus("error");
            }
        } catch (error) {
            console.error("Email error:", error);
            setStatus("error");
        }
    };

    return (
        <div className="container mx-auto px-4 py-12">
            <header className="route-title"><div data-reveal
                className="text-center mb-16"
            >
                <h1 className="text-4xl md:text-6xl font-bold mb-4">Get In Touch</h1>
                <p className="text-gray-400 max-w-2xl mx-auto">
                    Have questions or want to collaborate? Reach out to us.
                </p>
            </div></header>

            <section aria-label="Campus locations" className="contact-layout mx-auto grid md:grid-cols-2 mb-12">
                {locations.map(name => {
                    const query = encodeURIComponent(`${name}, Anna University, Guindy, Chennai, Tamil Nadu 600025`);
                    return (
                        <article key={name} className="min-w-0">
                            <h2 className="flex items-center gap-3 text-xl font-bold">
                                <MapPin size={22} className="text-[var(--mint)] shrink-0" aria-hidden="true" />
                                {name}
                            </h2>
                            <p className="text-gray-400 mt-2 mb-4">College of Engineering Guindy, Anna University, Chennai 600025</p>
                            <iframe
                                title={`Map of ${name}`}
                                src={`https://maps.google.com/maps?q=${query}&z=17&output=embed`}
                                loading="lazy"
                                className="block w-full h-[clamp(320px,92vw,420px)] md:h-56 rounded-xl border border-white/10"
                            />
                            <a href={`https://www.google.com/maps/dir/?api=1&destination=${query}`}
                                target="_blank" rel="noopener noreferrer"
                                aria-label={`Get directions to ${name} in Google Maps`}
                                className="inline-flex items-center gap-2 mt-3 text-[var(--mint)] hover:underline">
                                Get directions <ArrowUpRight size={17} aria-hidden="true" />
                            </a>
                        </article>
                    );
                })}
            </section>

            <div className="contact-layout flex flex-col lg:flex-row gap-12 mx-auto">
                {/* Contact Info */}
                <div data-reveal
                    className="lg:w-1/2 space-y-8"
                >
                    <div className="glass-card p-8 hover:bg-white/5">
                        <div className="flex items-start gap-4">
                            <div className="p-3 bg-rose-500/20 rounded-lg text-rose-400">
                                <Mail size={24} />
                            </div>
                            <div>
                                <h3 className="text-xl font-bold mb-2">Email Us</h3>
                                <p className="text-gray-400">mathrix.ceg@gmail.com</p>
                            </div>
                        </div>
                    </div>

                    <div className="glass-card p-8 hover:bg-white/5">
                        <div className="flex items-start gap-4">
                            <div className="p-3 bg-pink-400/20 rounded-lg text-pink-300">
                                <Phone size={24} />
                            </div>
                            <div className="flex-1">
                                <h3 className="text-xl font-bold mb-3">Call Us</h3>
                                <div className="space-y-2">
                                    {phoneContacts.map((contact, index) => (
                                        <div
                                            key={index}
                                            className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-gray-400"
                                        >
                                            {contact.name && (
                                                <span className="text-white/90 font-medium">{contact.name}</span>
                                            )}
                                            <a
                                                href={`tel:${contact.phone.replace(/\s+/g, '')}`}
                                                className="hover:text-pink-300"
                                            >
                                                {contact.phone}
                                            </a>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Contact Form */}
                <div data-reveal
                    className="lg:w-1/2"
                >
                    <div className="glass-card p-8">
                        <h2 className="text-2xl font-bold mb-6">Send a Message</h2>
                        <form onSubmit={handleSubmit} className="space-y-6">
                            <div>
                                <label className="block text-sm font-medium text-gray-400 mb-2">Name</label>
                                <input
                                    type="text"
                                    name="name"
                                    value={formData.name}
                                    onChange={handleChange}
                                    className="w-full bg-black/20 border border-white/10 rounded-lg p-3 text-white focus:outline-none focus:border-purple-500"
                                    placeholder="Your Name"
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-400 mb-2">Email</label>
                                <input
                                    type="email"
                                    name="email"
                                    value={formData.email}
                                    onChange={handleChange}
                                    className="w-full bg-black/20 border border-white/10 rounded-lg p-3 text-white focus:outline-none focus:border-purple-500"
                                    placeholder="your@email.com"
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-400 mb-2">Message</label>
                                <textarea
                                    name="message"
                                    value={formData.message}
                                    onChange={handleChange}
                                    rows="4"
                                    className="w-full bg-black/20 border border-white/10 rounded-lg p-3 text-white focus:outline-none focus:border-purple-500"
                                    placeholder="How can we help you?"
                                    required
                                ></textarea>
                            </div>
                            <button
                                type="submit"
                                disabled={status === "loading"}
                                className="w-full btn btn-primary justify-center text-lg font-bold shadow-lg shadow-pink-500/20 py-4 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {status === "loading" ? "Sending..." : status === "success" ? "Message Sent! ✅" : status === "error" ? "Failed. Try Again ❌" : (
                                    <>Send Message <Send size={20} /></>
                                )}
                            </button>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Contact;
