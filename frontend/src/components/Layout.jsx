import { useChangeMotion } from './useChangeMotion'
import React from 'react';
import { Instagram, Linkedin } from 'lucide-react';
import Navbar from './Navbar';
import MotionProvider from './MotionProvider';

import { useLocation, useNavigationType } from 'react-router-dom';

const RelayBeam = React.lazy(() => import('./RelayBeam'));

const Layout = ({ children }) => {
    const { pathname, key } = useLocation();
    const page = useChangeMotion(pathname, { distance: 0 });
    const scroller = React.useRef(null);
    const navigation = useNavigationType();
    React.useLayoutEffect(() => {
        // Clicking Home again replaces the current history entry with a new key.
        if (navigation === "PUSH" || (navigation === "REPLACE" && pathname === "/")) {
            if (scroller.current) scroller.current.scrollTo(0, { immediate: true });
            else window.scrollTo({ top: 0, behavior: "instant" });
        }
    }, [navigation, pathname, key]);
    return (
        <MotionProvider scroller={scroller} nativeScroll={/^\/(events|members|schedule|register)\/?$/i.test(pathname)}>
            <div className="min-h-screen flex flex-col relative" data-home={pathname === "/"} data-page={pathname.slice(1).toLowerCase().split("/")[0]}>
                <Navbar scroller={scroller} />
                <main ref={page} className="flex-grow relative">
                    <React.Suspense fallback={null}><RelayBeam /></React.Suspense>
                    {children}
                </main>
                <footer className="glass border-t border-white/10 py-8 mt-20">
                    <div className="container mx-auto px-4 text-center text-gray-400">
                        <p>Â© 2027 Mathrix. All rights reserved.</p>
                        <div className="flex justify-center gap-6 mt-4">
                            <a href="https://www.instagram.com/mathrix_official/" target="_blank" rel="noopener noreferrer" className="hover:text-pink-400" aria-label="Instagram">
                                <Instagram size={24} />
                            </a>
                            <a href="https://www.linkedin.com/company/mathrix-2025/" target="_blank" rel="noopener noreferrer" className="hover:text-blue-400" aria-label="LinkedIn">
                                <Linkedin size={24} />
                            </a>
                        </div>
                        <p className="mt-4 text-sm text-gray-500">Website developed by Nihal & Lokesh</p>

                    </div>
                </footer>
            </div >
        </MotionProvider>
    );
};

export default Layout;
