import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home';
import Events from './pages/Events';
import Schedule from './pages/Schedule';
import Workshops from './pages/Workshops';
import Sponsors from './pages/Sponsors';
import Members from './pages/Members';
import Gallery from './pages/Gallery';
import Acknowledgement from './pages/Acknowledgement';
import Register from './pages/Register';
import Contact from './pages/Contact';

const Admin = React.lazy(() => import('./pages/Admin'));

function App() {
  return (
    <Router>
      <Layout>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/events" element={<Events />} />
          <Route path="/schedule" element={<Schedule />} />
          <Route path="/workshops" element={<Workshops />} />
          <Route path="/sponsors" element={<Sponsors />} />
          <Route path="/members" element={<Members />} />
          <Route path="/gallery" element={<Gallery />} />
          <Route path="/register/acknowledgement" element={<Acknowledgement />} />
          <Route path="/register" element={<Register />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/admin" element={<React.Suspense fallback={<div className="route-wait" aria-busy="true" />}><Admin /></React.Suspense>} />
        </Routes>
      </Layout>
    </Router>
  );
}

export default App;
