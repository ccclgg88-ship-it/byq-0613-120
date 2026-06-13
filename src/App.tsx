import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import EntryPage from '@/pages/EntryPage';
import SalonPage from '@/pages/SalonPage';

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<EntryPage />} />
        <Route path="/room/:roomId" element={<SalonPage />} />
      </Routes>
    </Router>
  );
}
