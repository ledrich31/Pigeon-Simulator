import { SimSettings } from '../simulation/types';
import { Users, Bird, Pizza } from 'lucide-react';

interface Props {
  settings: SimSettings;
  onChange: (settings: SimSettings) => void;
}

export default function ControlPanel({ settings, onChange }: Props) {
  const handleChange = (key: keyof SimSettings, value: number) => {
    onChange({ ...settings, [key]: value });
  };

  return (
    <div className="flex flex-col gap-6 p-6 bg-white border-l border-gray-100 h-full w-80">
      <div className="space-y-1">
        <h2 className="text-xl font-medium tracking-tight text-gray-900">Settings</h2>
        <p className="text-xs text-gray-400">Environment Controls</p>
      </div>

      <div className="space-y-6">
        <div className="space-y-3">
          <label className="text-sm font-medium flex items-center gap-2 text-gray-700">
            <Users size={16} className="text-blue-500" />
            Human Population
          </label>
          <input
            type="range"
            min="1"
            max="30"
            value={settings.humanDensity}
            onChange={(e) => handleChange('humanDensity', parseInt(e.target.value))}
            className="w-full h-1.5 bg-gray-100 rounded-lg appearance-none cursor-pointer accent-blue-500"
          />
        </div>

        <div className="space-y-3">
          <label className="text-sm font-medium flex items-center gap-2 text-gray-700">
            <Bird size={16} className="text-gray-400" />
            Pigeon Population
          </label>
          <input
            type="range"
            min="1"
            max="80"
            value={settings.pigeonDensity}
            onChange={(e) => handleChange('pigeonDensity', parseInt(e.target.value))}
            className="w-full h-1.5 bg-gray-100 rounded-lg appearance-none cursor-pointer accent-gray-500"
          />
        </div>

        <div className="space-y-3">
          <label className="text-sm font-medium flex items-center gap-2 text-gray-700">
            <Pizza size={16} className="text-amber-500" />
            Food Spawn Rate
          </label>
          <input
            type="range"
            min="0"
            max="0.1"
            step="0.01"
            value={settings.foodSpawnRate}
            onChange={(e) => handleChange('foodSpawnRate', parseFloat(e.target.value))}
            className="w-full h-1.5 bg-gray-100 rounded-lg appearance-none cursor-pointer accent-amber-500"
          />
        </div>
      </div>
    </div>
  );
}
