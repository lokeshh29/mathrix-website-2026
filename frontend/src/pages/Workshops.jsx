import PageArt from '../components/PageArt';
import React from 'react';


const Workshops = () => {
    return (
        <div className="container mx-auto px-4 py-12">
            <header className="route-title"><div data-reveal
                className="text-center mb-16"
            >
                <h1 className="text-4xl md:text-6xl font-bold mb-4">Workshops</h1>
                <p className="text-gray-400 max-w-2xl mx-auto">
                    Deep dive into the world of technology and mathematics with our hands-on workshops.
                </p>
            </div><PageArt page="workshops" /></header>


        </div>
    );
};

export default Workshops;
