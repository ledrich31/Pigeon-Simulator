import { useEffect, useRef, useState } from 'react';
import { SimulationEngine } from '../simulation/Engine';
import { SimSettings } from '../simulation/types';
import { Video, Square } from 'lucide-react';

interface Props {
  settings: SimSettings;
}

export default function SimulationCanvas({ settings }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<SimulationEngine | null>(null);
  const requestRef = useRef<number>(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const [isRecording, setIsRecording] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!engineRef.current) {
      engineRef.current = new SimulationEngine(settings);
    } else {
      engineRef.current.updateSettings(settings);
    }
  }, [settings]);

  useEffect(() => {
    const handleResize = () => {
      if (containerRef.current && canvasRef.current && engineRef.current) {
        const { width, height } = containerRef.current.getBoundingClientRect();
        canvasRef.current.width = width;
        canvasRef.current.height = height;
        engineRef.current.width = width;
        engineRef.current.height = height;
      }
    };

    window.addEventListener('resize', handleResize);
    handleResize();

    const animate = (time: number) => {
      if (engineRef.current && canvasRef.current) {
        const ctx = canvasRef.current.getContext('2d');
        if (ctx) {
          engineRef.current.update(time);
          draw(ctx, engineRef.current);
        }
      }
      requestRef.current = requestAnimationFrame(animate);
    };

    requestRef.current = requestAnimationFrame(animate);

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(requestRef.current);
    };
  }, []);

  const toggleRecording = () => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  const startRecording = () => {
    if (!canvasRef.current) return;
    
    chunksRef.current = [];
    const stream = canvasRef.current.captureStream(30);
    const recorder = new MediaRecorder(stream, {
        mimeType: 'video/webm;codecs=vp9'
    });

    recorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
            chunksRef.current.push(e.data);
        }
    };

    recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `pigeon-pov-${Date.now()}.webm`;
        a.click();
        URL.revokeObjectURL(url);
        setIsRecording(false);
    };

    recorder.start();
    recorderRef.current = recorder;
    setIsRecording(true);

    // Auto-stop after 5 minutes to keep files manageable, or allow manual stop
    timeoutRef.current = setTimeout(() => {
        if (recorderRef.current && recorderRef.current.state === 'recording') {
            stopRecording();
        }
    }, 300000);
  };

  const stopRecording = () => {
    if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
    }
    
    if (recorderRef.current && recorderRef.current.state === 'recording') {
        recorderRef.current.stop();
    }
  };

  const drawStorefronts = (ctx: CanvasRenderingContext2D, engine: SimulationEngine) => {
    const storefrontHeight = 40;
    const storeWidth = 140;
    const colors = ['#1e40af', '#991b1b', '#065f46', '#374151', '#5b21b6'];

    for (let x = 0; x < engine.width; x += storeWidth) {
        // Top Storefronts
        ctx.fillStyle = colors[(x / storeWidth) % colors.length];
        ctx.fillRect(x, 0, storeWidth, storefrontHeight);
        ctx.fillStyle = 'rgba(255,255,255,0.05)'; // Window
        ctx.fillRect(x + 10, 5, storeWidth - 20, storefrontHeight - 15);
        ctx.strokeStyle = 'rgba(0,0,0,0.2)';
        ctx.strokeRect(x + 10, 5, storeWidth - 20, storefrontHeight - 15);

        // Bottom Storefronts
        ctx.fillStyle = colors[((x / storeWidth) + 3) % colors.length];
        ctx.fillRect(x, engine.height - storefrontHeight, storeWidth, storefrontHeight);
        ctx.fillStyle = 'rgba(255,255,255,0.05)';
        ctx.fillRect(x + 10, engine.height - storefrontHeight + 10, storeWidth - 20, storefrontHeight - 15);
        ctx.strokeStyle = 'rgba(0,0,0,0.2)';
        ctx.strokeRect(x + 10, engine.height - storefrontHeight + 10, storeWidth - 20, storefrontHeight - 15);
    }
  };

  const drawEnvObject = (ctx: CanvasRenderingContext2D, obj: any) => {
    ctx.save();
    ctx.translate(obj.position.x, obj.position.y);
    
    if (obj.type === 'trashcan') {
        ctx.fillStyle = '#1f2937';
        ctx.fillRect(-10, -10, 20, 20);
        ctx.strokeStyle = '#4b5563';
        ctx.lineWidth = 1;
        ctx.strokeRect(-10, -10, 20, 20);
        // Shadow
        ctx.fillStyle = 'rgba(0,0,0,0.2)';
        ctx.beginPath();
        ctx.ellipse(0, 12, 12, 4, 0, 0, Math.PI * 2);
        ctx.fill();
    } else if (obj.type === 'bench') {
        ctx.fillStyle = '#451a03';
        ctx.fillRect(-25, -10, 50, 15); // Seat
        ctx.fillStyle = '#171717';
        ctx.fillRect(-25, -12, 50, 4); // Backrest
        // Legs
        ctx.fillRect(-22, 5, 4, 10);
        ctx.fillRect(18, 5, 4, 10);
    }
    ctx.restore();
  };

  const drawFoodItem = (ctx: CanvasRenderingContext2D, f: any) => {
    ctx.save();
    ctx.translate(f.position.x, f.position.y);
    
    if (f.foodType === 'pizza') {
        ctx.fillStyle = '#fbbf24'; // Dough
        ctx.beginPath();
        ctx.moveTo(0, -6);
        ctx.lineTo(6, 6);
        ctx.lineTo(-6, 6);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#dc2626'; // Sauce dots
        ctx.beginPath(); ctx.arc(0, 0, 1.5, 0, Math.PI*2); ctx.fill();
    } else if (f.foodType === 'bagel' || f.foodType === 'donut') {
        ctx.fillStyle = '#d97706';
        ctx.beginPath();
        ctx.arc(0, 0, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#9ca3af'; // Hole 
        ctx.beginPath();
        ctx.arc(0, 0, 2, 0, Math.PI * 2);
        ctx.fill();
    } else { // bread
        ctx.fillStyle = '#fef3c7';
        ctx.fillRect(-4, -4, 8, 8);
        ctx.strokeStyle = '#d97706';
        ctx.strokeRect(-4, -4, 8, 8);
    }
    ctx.restore();
  };

  const drawCar = (ctx: CanvasRenderingContext2D, car: any) => {
    ctx.save();
    ctx.translate(car.position.x, car.position.y);
    
    const isGoingRight = car.velocity.x > 0;
    if (!isGoingRight) ctx.scale(-1, 1);

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath();
    ctx.roundRect(-45, 15, 90, 20, 5);
    ctx.fill();

    // Wheels
    ctx.fillStyle = '#111827';
    ctx.fillRect(-35, 12, 18, 8);
    ctx.fillRect(17, 12, 18, 8);

    // Main Body (NYC Taxi Yellow or choice)
    ctx.fillStyle = car.color;
    ctx.beginPath();
    ctx.roundRect(-45, -15, 90, 30, 8);
    ctx.fill();

    // Roof / Windows
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.beginPath();
    ctx.roundRect(-20, -10, 45, 20, 4);
    ctx.fill();

    // Headlights
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(38, -12, 5, 8);
    ctx.fillRect(38, 4, 5, 8);

    // Taillights
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-45, -12, 3, 8);
    ctx.fillRect(-45, 4, 3, 8);

    ctx.restore();
  };

  const drawHuman = (ctx: CanvasRenderingContext2D, h: any, time: number) => {
    ctx.save();
    ctx.translate(h.position.x, h.position.y);
    
    // Shadow
    ctx.beginPath();
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.ellipse(0, 16, 12, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    const legSway = Math.sin(time * 0.01) * 4;

    if (h.velocity.x < 0) ctx.scale(-1, 1);

    // Legs
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-3, 8); ctx.lineTo(-3 + legSway, 16);
    ctx.moveTo(3, 8); ctx.lineTo(3 - legSway, 16);
    ctx.stroke();

    // Torso (Clothing colors)
    const colors = ['#2563eb', '#dc2626', '#16a34a', '#d97706', '#7c3aed'];
    const colorIndex = parseInt(h.id.slice(-1), 36) % colors.length || 0;
    ctx.fillStyle = colors[colorIndex];
    ctx.beginPath();
    ctx.roundRect(-6, -10, 12, 18, 4);
    ctx.fill();

    // Head
    ctx.fillStyle = '#fde047'; 
    ctx.beginPath();
    ctx.arc(0, -16, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  };

  const drawPigeon = (ctx: CanvasRenderingContext2D, p: any, time: number) => {
    ctx.save();
    ctx.translate(p.position.x, p.position.y);
    
    const speedScale = Math.sqrt(p.velocity.x**2 + p.velocity.y**2);
    const bob = Math.sin(time * 0.015 * speedScale) * 4;
    ctx.translate(0, bob);

    const facingLeft = p.velocity.x < 0;
    if (facingLeft) ctx.scale(-1, 1);

    // Legs
    ctx.strokeStyle = '#fb7185';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-4, 8); ctx.lineTo(-4, 14);
    ctx.moveTo(4, 8); ctx.lineTo(4, 14);
    ctx.stroke();

    // Body (Brightened gray)
    ctx.fillStyle = '#94a3b8'; 
    ctx.beginPath();
    ctx.ellipse(0, 0, 16, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Neck iridescence
    ctx.fillStyle = '#6366f1';
    ctx.beginPath();
    ctx.arc(8, -4, 5, 0, Math.PI * 2);
    ctx.fill();

    // Head
    ctx.fillStyle = '#64748b';
    ctx.beginPath();
    ctx.arc(12, -8, 7, 0, Math.PI * 2);
    ctx.fill();

    // Beak
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.moveTo(18, -8);
    ctx.lineTo(24, -7);
    ctx.lineTo(18, -6);
    ctx.fill();

    // Eye
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.arc(14, -10, 1.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  };

  const draw = (ctx: CanvasRenderingContext2D, engine: SimulationEngine) => {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // 1. Background: NYC Street and Sidewalks
    const sidewalkHeight = engine.height * 0.25;
    
    // Street (Middle)
    ctx.fillStyle = '#334155'; // Slightly lighter asphalt for better pigeon contrast
    ctx.fillRect(0, 0, engine.width, engine.height);

    // Sidewalks (Brighter concrete)
    ctx.fillStyle = '#e2e8f0'; 
    ctx.fillRect(0, 0, engine.width, sidewalkHeight);
    ctx.fillRect(0, engine.height - sidewalkHeight, engine.width, sidewalkHeight);

    // Realistic Street Lines (Yellow NYC Lane dividers)
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3;
    ctx.setLineDash([30, 20]);
    ctx.beginPath();
    ctx.moveTo(0, engine.height / 2 - 4);
    ctx.lineTo(engine.width, engine.height / 2 - 4);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, engine.height / 2 + 4);
    ctx.lineTo(engine.width, engine.height / 2 + 4);
    ctx.stroke();
    ctx.setLineDash([]);

    // Sidewalk Curb Detail
    ctx.strokeStyle = 'rgba(0,0,0,0.1)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, sidewalkHeight); ctx.lineTo(engine.width, sidewalkHeight); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, engine.height - sidewalkHeight); ctx.lineTo(engine.width, engine.height - sidewalkHeight); ctx.stroke();

    // Sidewalk Lines
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.05)';
    ctx.lineWidth = 1;
    for (let x = 0; x < engine.width; x += 80) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, sidewalkHeight); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x, engine.height - sidewalkHeight); ctx.lineTo(x, engine.height); ctx.stroke();
    }

    drawStorefronts(ctx, engine);

    // 2. Draw Environment Objects
    engine.envObjects.forEach(obj => drawEnvObject(ctx, obj));

    // 3. Draw Food Items
    engine.food.forEach(f => drawFoodItem(ctx, f));

    // 4. Draw Cars
    engine.cars.forEach(car => drawCar(ctx, car));

    // 5. Draw Humans & Pigeons
    const time = performance.now();
    
    engine.humans.forEach(h => drawHuman(ctx, h, time));
    
    engine.pigeons.forEach(p => {
        ctx.save();
        ctx.translate(p.position.x, p.position.y);
        ctx.beginPath(); ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.ellipse(0, 10, 8, 4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        drawPigeon(ctx, p, time);
    });
  };

  return (
    <div ref={containerRef} className="w-full h-full bg-slate-900 rounded-xl overflow-hidden relative group">
      <canvas ref={canvasRef} className="block" />
      
      {/* Dynamic Recording Controls */}
      <div className="absolute top-4 right-4 flex items-center gap-2">
        <button
          onClick={toggleRecording}
          className={`
            flex items-center gap-2 px-4 py-2 rounded-full border border-white/20 
            backdrop-blur-md transition-all active:scale-95
            ${isRecording 
              ? 'bg-red-500/20 text-red-500 border-red-500/50 hover:bg-red-500/30' 
              : 'bg-black/40 text-white hover:bg-black/60'}
          `}
        >
          {isRecording ? (
            <>
              <Square className="w-4 h-4 fill-current" />
              <span className="text-xs font-bold uppercase tracking-widest animate-pulse">Recording...</span>
            </>
          ) : (
            <>
              <Video className="w-4 h-4" />
              <span className="text-xs font-bold uppercase tracking-widest text-white/90">Export Simulation</span>
            </>
          )}
        </button>
      </div>

      {isRecording && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 px-4 py-1.5 bg-red-500 rounded-full flex items-center gap-2 animate-bounce">
              <div className="w-2 h-2 bg-white rounded-full" />
              <span className="text-[10px] text-white font-bold uppercase tracking-tighter">Live Capture Active</span>
          </div>
      )}
    </div>
  );
}
