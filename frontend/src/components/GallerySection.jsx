import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, Images, X } from 'lucide-react';

import GALLERY_IMAGES from '../generated-gallery';

const GallerySection = () => {
    const [activeIndex, setActiveIndex] = useState(null);

    useEffect(() => {
        if (activeIndex === null) return;
        const onKeyDown = (e) => {
            if (e.key === 'Escape') setActiveIndex(null);
            if (e.key === 'ArrowRight') setActiveIndex((i) => (i + 1) % GALLERY_IMAGES.length);
            if (e.key === 'ArrowLeft') setActiveIndex((i) => (i - 1 + GALLERY_IMAGES.length) % GALLERY_IMAGES.length);
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [activeIndex]);

    return (
        <section className="py-20 relative z-10">
            <div className="container mx-auto px-4">
                <div data-reveal className="flex flex-wrap items-end justify-between gap-4 mb-10">
                    <div>
                        <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#C4E875] bg-[#A6D936]/15 border border-[#A6D936]/30 px-3 py-1 rounded-full mb-3">
                            <Images size={13} className="text-[#A6D936]" /> Gallery
                        </span>
                        <h2 className="text-4xl md:text-5xl font-bold text-white">
                            Moments from Mathrix
                        </h2>
                    </div>
                    <p className="text-gray-400 text-sm max-w-md">
                        Highlights from past editions — click any photo to view full screen.
                    </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                    {GALLERY_IMAGES.map(([src, large], idx) => (
                        <button
                            key={src}
                            type="button"
                            onClick={() => setActiveIndex(idx)}
                            className="group relative aspect-[4/3] overflow-hidden rounded-2xl border border-white/10 hover:border-[#A6D936]/60 bg-[#151B11] focus:outline-none cursor-pointer transition-all"
                        >
                            <img
                                src={src}
                                srcSet={`${src} 360w, ${large} 720w`}
                                sizes="auto, (min-width: 1024px) calc(25vw - 20px), (min-width: 640px) calc(33.33vw - 22px), calc(50vw - 24px)"
                                decoding="async"
                                alt={`Mathrix highlight ${idx + 1}`}
                                loading="lazy"
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                        </button>
                    ))}
                </div>
            </div>

            {activeIndex !== null && createPortal(
                <div
                    className="fixed inset-0 z-[9999] bg-black/95 flex items-center justify-center p-4"
                    data-lenis-prevent
                    role="dialog"
                    aria-modal="true"
                >
                    <div
                        className="absolute inset-0"
                        onClick={() => setActiveIndex(null)}
                    />

                    <button
                        type="button"
                        onClick={() => setActiveIndex(null)}
                        aria-label="Close gallery"
                        className="absolute top-4 right-4 z-20 p-2.5 rounded-full bg-[#151B11]/90 text-white hover:bg-[#A6D936] hover:text-[#080A07] border border-[#A6D936]/40 transition-colors cursor-pointer"
                    >
                        <X size={22} />
                    </button>

                    <button
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation();
                            setActiveIndex((activeIndex - 1 + GALLERY_IMAGES.length) % GALLERY_IMAGES.length);
                        }}
                        aria-label="Previous photo"
                        className="absolute left-3 sm:left-6 z-20 p-3 rounded-full bg-[#151B11]/85 text-white hover:bg-[#A6D936] hover:text-[#080A07] border border-white/15 transition-colors cursor-pointer"
                    >
                        <ChevronLeft size={24} />
                    </button>

                    <div className="relative z-10 max-w-5xl max-h-[85vh] flex flex-col items-center">
                        <img
                            src={GALLERY_IMAGES[activeIndex][2]}
                            srcSet={`${GALLERY_IMAGES[activeIndex][1]} 720w, ${GALLERY_IMAGES[activeIndex][2]} 1600w`}
                            sizes="(max-width: 1056px) calc(100vw - 32px), 1024px"
                            decoding="async"
                            alt={`Mathrix highlight ${activeIndex + 1}`}
                            className="max-w-full max-h-[78vh] object-contain rounded-2xl border border-white/15 shadow-2xl"
                        />
                        <div className="mt-3 text-xs font-mono text-[#C4E875] bg-[#151B11]/90 border border-[#A6D936]/30 px-3 py-1 rounded-full">
                            {activeIndex + 1} / {GALLERY_IMAGES.length}
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation();
                            setActiveIndex((activeIndex + 1) % GALLERY_IMAGES.length);
                        }}
                        aria-label="Next photo"
                        className="absolute right-3 sm:right-6 z-20 p-3 rounded-full bg-[#151B11]/85 text-white hover:bg-[#A6D936] hover:text-[#080A07] border border-white/15 transition-colors cursor-pointer"
                    >
                        <ChevronRight size={24} />
                    </button>
                </div>,
                document.body
            )}
        </section>
    );
};

export default GallerySection;
