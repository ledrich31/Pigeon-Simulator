import { useState, ReactNode } from 'react';
import SimulationCanvas from './components/SimulationCanvas';
import ControlPanel from './components/ControlPanel';
import { SimSettings } from './simulation/types';
import { LayoutDashboard, BookOpen, Settings } from 'lucide-react';
import { motion } from 'motion/react';

const INITIAL_SETTINGS: SimSettings = {
  humanDensity: 5,
  pigeonDensity: 15,
  foodSpawnRate: 0.05,
};

export default function App() {
  const [settings, setSettings] = useState<SimSettings>(INITIAL_SETTINGS);
  const [activeTab, setActiveTab] = useState<'sim' | 'notes'>('sim');

  return (
    <div className="flex h-screen bg-[#f8f8f6] font-sans text-gray-900 overflow-hidden">
      {/* Sidebar Navigation */}
      <nav className="w-16 flex flex-col items-center py-6 bg-white border-r border-gray-100 gap-8">
        <div className="w-10 h-10 bg-gray-900 rounded-xl flex items-center justify-center text-white shadow-lg">
          <BookOpen size={20} />
        </div>
        
        <div className="flex flex-col gap-4">
          <NavButton 
            active={activeTab === 'sim'} 
            onClick={() => setActiveTab('sim')}
            icon={<LayoutDashboard size={20} />} 
          />
          <NavButton 
            active={activeTab === 'notes'} 
            onClick={() => setActiveTab('notes')}
            icon={<Settings size={20} />} 
          />
        </div>
      </nav>

      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="h-20 bg-white border-b border-gray-100 px-8 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Coexist Analysis</h1>
            <p className="text-xs text-gray-400 font-mono">Pigeon-Human Behavioral Simulation v1.4.2</p>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 px-3 py-1.5 bg-gray-50 rounded-full border border-gray-100">
              <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
              <span className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Live Engine</span>
            </div>
          </div>
        </header>

        {/* Content Area */}
        <div className="flex-1 flex overflow-hidden">
          {activeTab === 'sim' ? (
            <div className="flex-1 p-8 flex flex-col gap-6 overflow-hidden">
              <div className="flex-1 min-h-0">
                <SimulationCanvas 
                  settings={settings} 
                />
              </div>
            </div>
          ) : (
            <div className="flex-1 p-12 overflow-y-auto bg-white">
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="max-w-2xl mx-auto space-y-12"
              >
                <div className="space-y-4">
                  <h2 className="text-3xl font-bold tracking-tight">Research Context</h2>
                  <p className="text-gray-600 leading-relaxed">
                    This simulation explores the ecological niche occupied by <i>Columba livia domestica</i> (pigeon) 
                    within dense human habitats. By modeling scavenging behavior alongside human activity patterns, 
                    we can observe the emergent properties of urban cohabitation.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-8">
                  <div className="space-y-3">
                    <h3 className="text-sm font-bold uppercase tracking-widest text-gray-400">Behavioral Theory</h3>
                    <p className="text-sm text-gray-600">
                      Pigeons utilize a "risk-reward" heuristic, balancing hunger levels against the perceived fear of 
                      human proximity. Friendly humans (high Social Vibe) increase positive interactions by 
                      intentionally providing food sources.
                    </p>
                  </div>
                  <div className="space-y-3">
                    <h3 className="text-sm font-bold uppercase tracking-widest text-gray-400">Sim Methodology</h3>
                    <p className="text-sm text-gray-600">
                      The engine uses a semi-authoritative state machine for each entity. Humans drop food based on 
                      state (eating) and social propensity. Pigeons toggle between searching, scavenging, and flee 
                      states based on a radial threat detection system.
                    </p>
                  </div>
                </div>

                <div className="p-8 bg-gray-50 rounded-2xl border border-gray-100 space-y-4">
                  <h3 className="font-semibold">Observation Guidelines</h3>
                  <ul className="space-y-2 text-sm text-gray-600 list-disc pl-4">
                    <li>Note the correlation between "Incidents" and "Scavenge Rate".</li>
                    <li>Observe how increasing Human Density affects average proximity more than Pigeon Density.</li>
                    <li>Friendly "Vibe" settings create centralized high-activity clusters.</li>
                  </ul>
                </div>
              </motion.div>
            </div>
          )}

          {activeTab === 'sim' && (
            <ControlPanel settings={settings} onChange={setSettings} />
          )}
        </div>
      </main>
    </div>
  );
}

function NavButton({ icon, active, onClick }: { icon: ReactNode, active?: boolean, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={`w-12 h-12 flex items-center justify-center rounded-xl transition-all duration-300 ${
        active 
          ? 'bg-blue-50 text-blue-600 shadow-sm border border-blue-100' 
          : 'text-gray-400 hover:bg-gray-50 hover:text-gray-600'
      }`}
    >
      {icon}
    </button>
  );
}

