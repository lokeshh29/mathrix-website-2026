import { eventList } from '../programme';
import { CalendarDays } from 'lucide-react';

const AnnouncementBar = () => {
    return (
        <div className="announcement">
            <div className="flex items-center gap-4 w-full">
                {/* Static Icon on the left (optional, creates a nice anchor) */}
                <div className="notice-icon">
                    <CalendarDays size={18} className="text-pink-400" />
                </div>

                {/* Scrolling Text */}
                <div className="flex-grow overflow-hidden relative flex items-center">
                    <div className="ticker">
                        {[0, 1].map(copy => (
                            <div className="min-w-screen justify-around" key={copy} aria-hidden={copy === 1}>
                                <span>
                                    Mathrix&apos;27
                                </span>
                                <span className="text-pink-500/50">•</span>
                                <span>
                                    For queries, contact: <span className="text-pink-300">mathrix.ceg@gmail.com</span>
                                </span>
                                <span className="text-pink-500/50">•</span>
                                <span>
                                    <span className="text-pink-300">February 5, 2027</span>
                                    {!eventList.length && ' \u00b7 Event details coming soon.'}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AnnouncementBar;
