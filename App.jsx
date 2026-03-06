import React, { useState, useEffect, useMemo } from 'react';
import { 
  Truck, 
  Map as MapIcon, 
  History, 
  Wifi, 
  WifiOff, 
  Calculator, 
  AlertTriangle,
  CheckCircle,
  Plus,
  Navigation,
  Users,
  UserCheck,
  Edit2,
  Trash2,
  X,
  AlertCircle,
  Clock,
  Calendar,
  ArrowRight,
  MapPin,
  Save,
  Fuel,
  Info,
  Link as LinkIcon,
  ChevronRight
} from 'lucide-react';

// --- CONFIGURACIÓN ---
const apiKey = ""; // Yoseph, coloca aquí tu clave de Google Cloud Console

const INITIAL_PRICING = {
  dieselPrice: 0.50,
  viaticosPerDay: 40.0,
  minPricePerKm: 1.2,
  maxPricePerKm: 1.8,
  avgTollPrice: 2.5 
};

// --- COMPONENTES AUXILIARES ---

const StatusBadge = ({ isOnline }) => (
  <div className={`flex items-center gap-2 px-3 py-1 rounded-full text-[10px] font-black transition-all ${isOnline ? 'bg-green-500/20 text-green-400 border border-green-500/50' : 'bg-red-500/20 text-red-400 border border-red-500/50'}`}>
    {isOnline ? <Wifi size={12} /> : <WifiOff size={12} />}
    {isOnline ? 'SISTEMA ONLINE' : 'MODO OFFLINE'}
  </div>
);

const EmptyState = ({ msg, icon: Icon = AlertCircle }) => (
  <div className="text-center py-16 bg-white/40 rounded-3xl border-2 border-dashed border-slate-200">
    <Icon className="mx-auto text-slate-200 mb-2" size={40}/>
    <p className="font-bold text-slate-300 uppercase text-[10px] tracking-widest">{msg}</p>
  </div>
);

const App = () => {
  // --- ESTADOS DE LA APP ---
  const [activeTab, setActiveTab] = useState('quote');
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  
  // Datos Maestros (Base de Datos)
  const [pricing, setPricing] = useState(INITIAL_PRICING);
  const [vehicles, setVehicles] = useState([]);
  const [drivers, setDrivers] = useState([]);
  
  // Flujo de Trabajo (Viajes)
  const [quotes, setQuotes] = useState([]);      
  const [planned, setPlanned] = useState([]);    
  const [history, setHistory] = useState([]);    
  
  // Estado de Cotización Actual
  const [newQuote, setNewQuote] = useState({ 
    originName: '', originLink: '', destName: '', destLink: '', vehicleId: '', manualKm: '' 
  });
  const [tempCalculation, setTempCalculation] = useState(null);
  const [loading, setLoading] = useState(false);

  // Estados de Modales y Edición
  const [editItem, setEditItem] = useState(null); 
  const [itemToDelete, setItemToDelete] = useState(null);

  // --- PERSISTENCIA (LocalStorage) ---
  useEffect(() => {
    const load = (key, fallback) => {
      const saved = localStorage.getItem(key);
      try { return saved ? JSON.parse(saved) : fallback; } catch (e) { return fallback; }
    };
    setVehicles(load('tg_vehicles', []));
    setDrivers(load('tg_drivers', []));
    setQuotes(load('tg_quotes', []));
    setPlanned(load('tg_planned', []));
    setHistory(load('tg_history', []));

    const handleStatus = () => setIsOnline(navigator.onLine);
    window.addEventListener('online', handleStatus);
    window.addEventListener('offline', handleStatus);
    return () => {
      window.removeEventListener('online', handleStatus);
      window.removeEventListener('offline', handleStatus);
    };
  }, []);

  useEffect(() => {
    localStorage.setItem('tg_vehicles', JSON.stringify(vehicles));
    localStorage.setItem('tg_drivers', JSON.stringify(drivers));
    localStorage.setItem('tg_quotes', JSON.stringify(quotes));
    localStorage.setItem('tg_planned', JSON.stringify(planned));
    localStorage.setItem('tg_history', JSON.stringify(history));
  }, [vehicles, drivers, quotes, planned, history]);

  // --- FUNCIONES CRUD (CREAR, EDITAR, BORRAR) ---

  const handleSaveEdit = (e) => {
    e.preventDefault();
    if (!editItem) return;

    if (editItem.type === 'vehicle') {
      const exists = vehicles.find(v => v.id === editItem.data.id);
      if (exists) {
        setVehicles(vehicles.map(v => v.id === editItem.data.id ? editItem.data : v));
      } else {
        setVehicles([...vehicles, editItem.data]);
      }
    } else {
      const exists = drivers.find(d => d.id === editItem.data.id);
      if (exists) {
        setDrivers(drivers.map(d => d.id === editItem.data.id ? editItem.data : d));
      } else {
        setDrivers([...drivers, editItem.data]);
      }
    }
    setEditItem(null);
  };

  const confirmDelete = () => {
    if (!itemToDelete) return;
    if (itemToDelete.type === 'vehicle') {
      setVehicles(vehicles.filter(v => v.id !== itemToDelete.id));
    } else {
      setDrivers(drivers.filter(d => d.id !== itemToDelete.id));
    }
    setItemToDelete(null);
  };

  // --- LÓGICA DE COTIZACIÓN Y VIAJES ---

  const calculateCosts = (km, vehicle) => {
    const tolls = Math.ceil(km / 110); // Estimación de 1 peaje cada 110km
    const consumption = parseFloat(vehicle.consumption) || 3.5;
    const fuelLiters = (km / consumption).toFixed(2);
    const fuelCost = (fuelLiters * pricing.dieselPrice).toFixed(2);
    const tollsCost = (tolls * pricing.avgTollPrice).toFixed(2);
    
    setTempCalculation({
      km: km.toFixed(1),
      tolls,
      fuelNeeded: fuelLiters,
      fuelCost,
      tollsCost,
      vehiclePlate: vehicle.plate,
      vehicleId: vehicle.id,
      minPrice: (km * pricing.minPricePerKm + parseFloat(tollsCost)).toFixed(2),
      maxPrice: (km * pricing.maxPricePerKm + parseFloat(tollsCost)).toFixed(2)
    });
  };

  const handleCalculate = () => {
    if (!newQuote.vehicleId) return alert("Selecciona un camión de la flota primero.");
    const v = vehicles.find(x => x.id === newQuote.vehicleId);
    
    if (newQuote.manualKm) {
      calculateCosts(parseFloat(newQuote.manualKm), v);
    } else {
      // Si hubiera una API Key, aquí llamaríamos a DirectionsService
      alert("Por favor, ingresa los Kilómetros manuales (Ej: 61 km de Vitalim a Los Gilgares) para cotizar.");
    }
  };

  const saveToPending = () => {
    const q = { 
      ...newQuote, 
      ...tempCalculation, 
      id: `QT-${Date.now()}`, 
      createdAt: new Date().toLocaleDateString() 
    };
    setQuotes([...quotes, q]);
    setNewQuote({ originName: '', originLink: '', destName: '', destLink: '', vehicleId: '', manualKm: '' });
    setTempCalculation(null);
    setActiveTab('pending');
  };

  const confirmQuoteToPlanned = (quote) => {
    const trip = { ...quote, startDate: '', notes: '', status: 'Programado' };
    setPlanned([...planned, trip]);
    setQuotes(quotes.filter(x => x.id !== quote.id));
    setActiveTab('planning');
  };

  const finalizeExecution = (trip, driverId, mora) => {
    const d = drivers.find(x => x.id === driverId);
    const record = {
      ...trip,
      driverName: d?.name || 'No asignado',
      moraDays: mora,
      finalizedAt: new Date().toLocaleString(),
      finalPrice: (parseFloat(trip.minPrice) + (mora * pricing.viaticosPerDay)).toFixed(2)
    };
    setHistory([record, ...history]);
    setPlanned(planned.filter(x => x.id !== trip.id));
    setActiveTab('history');
  };

  // --- RENDERIZADO DE VISTAS ---

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-24 font-sans selection:bg-blue-100">
      
      {/* HEADER TÁCTIL */}
      <header className="bg-slate-900 text-white p-5 shadow-xl flex justify-between items-center sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="bg-blue-600 p-2 rounded-xl shadow-lg shadow-blue-500/20">
            <Truck size={24} className="text-white" />
          </div>
          <div>
            <h1 className="text-xl font-black tracking-tighter uppercase italic leading-none">Transgilgares</h1>
            <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">Logística Grupo Los Gilgares</p>
          </div>
        </div>
        <StatusBadge isOnline={isOnline} />
      </header>

      {/* NAVBAR DE ESTADOS */}
      <nav className="flex bg-white border-b border-slate-200 sticky top-[76px] z-40 overflow-x-auto no-scrollbar shadow-sm">
        {[
          { id: 'quote', icon: Calculator, label: 'Cotizar' },
          { id: 'pending', icon: Clock, label: 'Confirmar' },
          { id: 'planning', icon: Calendar, label: 'Programar' },
          { id: 'execution', icon: Navigation, label: 'Ejecutar' },
          { id: 'fleet', icon: Truck, label: 'Flota' },
          { id: 'drivers', icon: Users, label: 'Personal' },
          { id: 'history', icon: History, label: 'Historial' }
        ].map(tab => {
          const Icon = tab.icon;
          return (
            <button 
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`min-w-[80px] flex-1 flex flex-col items-center py-4 border-b-4 transition-all ${activeTab === tab.id ? 'border-blue-600 text-blue-600 bg-blue-50/50' : 'border-transparent text-slate-400'}`}
            >
              <Icon size={18} />
              <span className="text-[9px] font-black mt-1 uppercase tracking-tighter">{tab.label}</span>
            </button>
          );
        })}
      </nav>

      <main className="max-w-2xl mx-auto p-4 space-y-6">

        {/* 1. VISTA: COTIZADOR */}
        {activeTab === 'quote' && (
          <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4">
            <div className="bg-white p-6 rounded-[2.5rem] shadow-xl border border-slate-100">
              <h2 className="text-lg font-black text-slate-800 uppercase tracking-tight mb-4 flex items-center gap-2">
                <Calculator className="text-blue-600" size={20} /> Nueva Cotización
              </h2>

              <div className="space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-500 uppercase ml-1">Unidad de Los Gilgares</label>
                  <select 
                    value={newQuote.vehicleId} 
                    onChange={e => setNewQuote({...newQuote, vehicleId: e.target.value})}
                    className="w-full p-4 bg-slate-50 border-2 border-slate-100 rounded-2xl font-bold text-sm focus:border-blue-500 outline-none"
                  >
                    <option value="">-- Seleccionar Unidad --</option>
                    {vehicles.map(v => (
                      <option key={v.id} value={v.id}>{v.plate} - {v.model} ({v.consumption} KM/L)</option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-slate-50 p-4 rounded-3xl border border-slate-100 space-y-2">
                    <label className="text-[9px] font-black text-slate-400 uppercase flex items-center gap-1"><Navigation size={12}/> Origen</label>
                    <input type="text" placeholder="Ej: Vitalim" className="w-full bg-white p-3 rounded-xl text-sm font-bold border-none shadow-sm" value={newQuote.originName} onChange={e => setNewQuote({...newQuote, originName: e.target.value})} />
                    <input type="text" placeholder="Link de Google Maps" className="w-full bg-white/50 p-2 rounded-lg text-[10px] text-blue-500 border-none italic" value={newQuote.originLink} onChange={e => setNewQuote({...newQuote, originLink: e.target.value})} />
                  </div>
                  <div className="bg-slate-50 p-4 rounded-3xl border border-slate-100 space-y-2">
                    <label className="text-[9px] font-black text-slate-400 uppercase flex items-center gap-1"><MapPin size={12}/> Destino</label>
                    <input type="text" placeholder="Ej: Los Gilgares" className="w-full bg-white p-3 rounded-xl text-sm font-bold border-none shadow-sm" value={newQuote.destName} onChange={e => setNewQuote({...newQuote, destName: e.target.value})} />
                    <input type="text" placeholder="Link de Google Maps" className="w-full bg-white/50 p-2 rounded-lg text-[10px] text-blue-500 border-none italic" value={newQuote.destLink} onChange={e => setNewQuote({...newQuote, destLink: e.target.value})} />
                  </div>
                </div>

                <div className="bg-blue-600 p-6 rounded-[2rem] shadow-xl shadow-blue-100">
                    <label className="text-[10px] font-black text-blue-100 uppercase block mb-2">Kilometraje de Ruta (Ajuste Manual)</label>
                    <div className="flex items-center gap-4">
                        <input 
                            type="number" 
                            placeholder="Ej: 61" 
                            className="flex-1 bg-white/10 border-2 border-white/20 p-4 rounded-2xl font-black text-3xl text-white placeholder:text-blue-200 outline-none"
                            value={newQuote.manualKm}
                            onChange={e => setNewQuote({...newQuote, manualKm: e.target.value})}
                        />
                        <div className="text-white font-black text-sm italic">KM</div>
                    </div>
                </div>

                <button onClick={handleCalculate} className="w-full bg-slate-900 text-white font-black py-5 rounded-3xl shadow-lg active:scale-95 transition-all text-sm uppercase">
                  Generar Presupuesto
                </button>
              </div>
            </div>

            {tempCalculation && (
              <div className="bg-white p-6 rounded-[2.5rem] shadow-2xl animate-in zoom-in-95 border-2 border-blue-600">
                <div className="flex justify-between items-center mb-6 border-b border-slate-100 pb-4">
                  <div>
                    <h3 className="font-black text-2xl text-slate-800">{tempCalculation.km} KM</h3>
                    <p className="text-[10px] font-bold text-slate-400 uppercase">Costo para unidad {tempCalculation.vehiclePlate}</p>
                  </div>
                  <div className="p-3 bg-green-100 text-green-600 rounded-2xl"><CheckCircle size={24}/></div>
                </div>

                <div className="grid grid-cols-2 gap-4 mb-6">
                  <div className="bg-slate-50 p-4 rounded-3xl border border-slate-100">
                    <span className="text-[9px] font-black text-slate-400 uppercase flex items-center gap-1 mb-1"><Fuel size={12}/> Diesel</span>
                    <p className="font-black text-lg text-slate-800">{tempCalculation.fuelNeeded} Litros</p>
                    <p className="text-[10px] font-bold text-blue-600">Subtotal: ${tempCalculation.fuelCost}</p>
                  </div>
                  <div className="bg-slate-50 p-4 rounded-3xl border border-slate-100">
                    <span className="text-[9px] font-black text-slate-400 uppercase flex items-center gap-1 mb-1"><MapPin size={12}/> Peajes</span>
                    <p className="font-black text-lg text-slate-800">{tempCalculation.tolls} Peajes</p>
                    <p className="text-[10px] font-bold text-blue-600">Subtotal: ${tempCalculation.tollsCost}</p>
                  </div>
                </div>

                <div className="bg-slate-900 p-6 rounded-3xl text-center mb-6">
                    <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Precio Cotizado</p>
                    <p className="text-4xl font-black text-white">${tempCalculation.minPrice}</p>
                </div>

                <div className="flex gap-3">
                  <button onClick={saveToPending} className="flex-1 bg-green-600 text-white font-black py-4 rounded-2xl shadow-lg flex items-center justify-center gap-2 text-sm uppercase"><Save size={18}/> Guardar</button>
                  <button onClick={() => setTempCalculation(null)} className="px-6 bg-slate-100 text-slate-400 font-black py-4 rounded-2xl text-xs uppercase">Descartar</button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 2. VISTA: PENDIENTES */}
        {activeTab === 'pending' && (
          <div className="space-y-4">
            <h2 className="text-lg font-black uppercase tracking-tight px-2 flex items-center gap-2">
              <Clock className="text-amber-500" size={20}/> Cotizaciones Pendientes
            </h2>
            {quotes.map(q => (
              <div key={q.id} className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm flex justify-between items-center transition-all active:scale-[0.98]">
                <div>
                  <h3 className="font-black text-lg text-slate-700">{q.origin} ➔ {q.destination}</h3>
                  <div className="flex gap-3 text-[10px] font-bold text-slate-400 uppercase mt-1">
                      <span className="text-blue-600">{q.vehiclePlate}</span>
                      <span>{q.km} KM</span>
                      <span className="bg-green-50 text-green-700 px-2 rounded font-black">${q.minPrice}</span>
                  </div>
                </div>
                <button onClick={() => confirmQuoteToPlanned(q)} className="bg-blue-600 text-white p-3 rounded-2xl shadow-lg shadow-blue-200">
                  <ArrowRight size={20} />
                </button>
              </div>
            ))}
            {quotes.length === 0 && <EmptyState msg="No hay presupuestos en espera" icon={Clock} />}
          </div>
        )}

        {/* 3. VISTA: PROGRAMACIÓN */}
        {activeTab === 'planning' && (
          <div className="space-y-4">
            <h2 className="text-lg font-black uppercase tracking-tight px-2 flex items-center gap-2">
              <Calendar className="text-blue-600" size={20}/> Programar para Ruta
            </h2>
            {planned.map(p => (
              <div key={p.id} className="bg-white p-6 rounded-3xl border border-slate-200 shadow-lg border-l-8 border-l-blue-600">
                <div className="flex justify-between items-start mb-4">
                    <h3 className="font-black text-xl text-slate-800">{p.origin} ➔ {p.destination}</h3>
                    <div className="text-[10px] font-black text-blue-600 bg-blue-50 px-3 py-1 rounded-full uppercase">{p.vehiclePlate}</div>
                </div>
                <div className="space-y-4 mb-6">
                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-400 uppercase">Fecha Programada de Salida</label>
                    <input type="date" className="w-full p-4 bg-slate-50 border-2 border-slate-100 rounded-2xl font-black text-sm" value={p.startDate} onChange={e => setPlanned(planned.map(x => x.id === p.id ? {...x, startDate: e.target.value} : x))} />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-400 uppercase">Observaciones Logisticas</label>
                    <input type="text" placeholder="Ej: Mercancía del cliente Los Gilgares" className="w-full p-4 bg-slate-50 border-2 border-slate-100 rounded-2xl text-xs font-bold" value={p.notes} onChange={e => setPlanned(planned.map(x => x.id === p.id ? {...x, notes: e.target.value} : x))} />
                  </div>
                </div>
                <button 
                  onClick={() => setActiveTab('execution')} 
                  disabled={!p.startDate} 
                  className="w-full bg-slate-900 text-white font-black py-4 rounded-2xl disabled:bg-slate-200 uppercase text-xs tracking-widest shadow-xl"
                >
                  Pasar a Ejecución
                </button>
              </div>
            ))}
            {planned.length === 0 && <EmptyState msg="Nada programado" icon={Calendar} />}
          </div>
        )}

        {/* 4. VISTA: EJECUCIÓN */}
        {activeTab === 'execution' && (
          <div className="space-y-4">
            <h2 className="text-lg font-black uppercase tracking-tight px-2">Viajes en Ruta (Ejecución)</h2>
            {planned.filter(p => p.startDate !== '').map(p => (
              <ExecutionPanel key={p.id} trip={p} drivers={drivers} pricing={pricing} onFinalize={finalizeExecution} />
            ))}
            {planned.filter(p => p.startDate !== '').length === 0 && <EmptyState msg="No hay despachos activos" icon={Navigation} />}
          </div>
        )}

        {/* 5. VISTA: FLOTA */}
        {activeTab === 'fleet' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center px-2">
              <h2 className="text-lg font-black uppercase tracking-tighter text-slate-400">Control de Unidades</h2>
              <button 
                onClick={() => setEditItem({type: 'vehicle', data: { id: `V-${Date.now()}`, plate: '', model: '', capacity: '', consumption: '3.5' }})} 
                className="bg-blue-600 text-white p-3 rounded-2xl shadow-xl shadow-blue-200"
              >
                <Plus size={20}/>
              </button>
            </div>
            {vehicles.map(v => (
              <div key={v.id} className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm flex justify-between items-center animate-in slide-in-from-left-4">
                <div className="flex gap-4 items-center">
                  <div className="p-4 rounded-2xl bg-green-50 text-green-600 shadow-inner"><Truck size={24} /></div>
                  <div>
                    <h3 className="font-black text-slate-800 uppercase tracking-tighter">{v.plate} <span className="text-slate-300 font-normal">| {v.model}</span></h3>
                    <div className="flex gap-3 mt-1">
                      <span className="text-[10px] font-black text-slate-400 uppercase">{v.capacity} KG</span>
                      <span className="text-[10px] font-black text-blue-500 uppercase">{v.consumption} KM/L</span>
                    </div>
                  </div>
                </div>
                <div className="flex gap-1">
                  <button onClick={() => setEditItem({type: 'vehicle', data: {...v}})} className="p-3 text-slate-300 hover:text-blue-600 transition-colors"><Edit2 size={18} /></button>
                  <button onClick={() => setItemToDelete({type: 'vehicle', id: v.id, label: v.plate})} className="p-3 text-slate-300 hover:text-red-500 transition-colors"><Trash2 size={18} /></button>
                </div>
              </div>
            ))}
            {vehicles.length === 0 && <EmptyState msg="Registra camiones de la flota" icon={Truck} />}
          </div>
        )}

        {/* 6. VISTA: PERSONAL */}
        {activeTab === 'drivers' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center px-2">
              <h2 className="text-lg font-black uppercase tracking-tighter text-slate-400">Nómina de Conductores</h2>
              <button 
                onClick={() => setEditItem({type: 'driver', data: { id: `D-${Date.now()}`, name: '', license: '', status: 'Disponible' }})} 
                className="bg-blue-600 text-white p-3 rounded-2xl shadow-xl shadow-blue-200"
              >
                <Plus size={20}/>
              </button>
            </div>
            {drivers.map(d => (
              <div key={d.id} className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm flex justify-between items-center animate-in slide-in-from-left-4">
                <div className="flex gap-4 items-center">
                  <div className="p-4 rounded-2xl bg-blue-50 text-blue-600 shadow-inner"><UserCheck size={24} /></div>
                  <div>
                    <h3 className="font-black text-slate-800">{d.name}</h3>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{d.license} • {d.status}</p>
                  </div>
                </div>
                <div className="flex gap-1">
                  <button onClick={() => setEditItem({type: 'driver', data: {...d}})} className="p-3 text-slate-300 hover:text-blue-600 transition-colors"><Edit2 size={18} /></button>
                  <button onClick={() => setItemToDelete({type: 'driver', id: d.id, label: d.name})} className="p-3 text-slate-300 hover:text-red-500 transition-colors"><Trash2 size={18} /></button>
                </div>
              </div>
            ))}
            {drivers.length === 0 && <EmptyState msg="Registra a los choferes" icon={Users} />}
          </div>
        )}

        {/* 7. VISTA: HISTORIAL */}
        {activeTab === 'history' && (
          <div className="space-y-4">
            <h2 className="text-lg font-black uppercase tracking-tight px-2 flex items-center gap-2">
                <History size={20} className="text-slate-400" /> Archivo de Operaciones
            </h2>
            {history.map((h, i) => (
              <div key={i} className="bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm relative overflow-hidden group">
                <div className="absolute top-0 right-0 bg-green-500 text-white px-4 py-1.5 text-[9px] font-black uppercase rounded-bl-2xl tracking-widest">Entregado</div>
                <h3 className="font-black text-lg text-slate-800 uppercase tracking-tighter">{h.origin} ➔ {h.destination}</h3>
                <div className="flex justify-between items-end mt-6">
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold text-slate-400 uppercase">Unidad: {h.vehiclePlate}</p>
                    <p className="text-[10px] font-bold text-slate-400 uppercase">Chofer: {h.driverName}</p>
                    <p className="text-[9px] font-black text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full inline-block mt-2 uppercase">{h.finalizedAt}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-3xl font-black text-slate-900 tracking-tighter">${h.finalPrice}</p>
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none">Monto Finalizado</p>
                  </div>
                </div>
              </div>
            ))}
            {history.length === 0 && <EmptyState msg="Historial vacío" icon={History} />}
          </div>
        )}

      </main>

      {/* --- MODALES DEL SISTEMA --- */}

      {/* MODAL: EDITAR / AGREGAR */}
      {editItem && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-sm rounded-[2.5rem] p-8 shadow-2xl animate-in zoom-in-95 duration-200">
            <h3 className="font-black uppercase mb-6 tracking-tighter text-blue-900 text-center">Gestionar {editItem.type === 'vehicle' ? 'Unidad' : 'Personal'}</h3>
            <form onSubmit={handleSaveEdit} className="space-y-4">
              {editItem.type === 'vehicle' ? (
                <>
                  <div className="space-y-1">
                      <label className="text-[9px] font-black text-slate-400 uppercase ml-1">Placa / Identificador</label>
                      <input placeholder="Ej: A12B34" value={editItem.data.plate} onChange={e => setEditItem({...editItem, data: {...editItem.data, plate: e.target.value.toUpperCase()}})} className="w-full p-4 bg-slate-50 border-2 border-slate-100 rounded-2xl font-black uppercase focus:border-blue-500 outline-none" required />
                  </div>
                  <div className="space-y-1">
                      <label className="text-[9px] font-black text-slate-400 uppercase ml-1">Modelo / Marca</label>
                      <input placeholder="Mack, Iveco, etc." value={editItem.data.model} onChange={e => setEditItem({...editItem, data: {...editItem.data, model: e.target.value}})} className="w-full p-4 bg-slate-50 border-2 border-slate-100 rounded-2xl font-bold focus:border-blue-500 outline-none" required />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                        <label className="text-[9px] font-black text-slate-400 uppercase ml-1">Carga (KG)</label>
                        <input type="number" value={editItem.data.capacity} onChange={e => setEditItem({...editItem, data: {...editItem.data, capacity: e.target.value}})} className="w-full p-4 bg-slate-50 border-2 border-slate-100 rounded-2xl font-black" required />
                    </div>
                    <div className="space-y-1">
                        <label className="text-[9px] font-black text-blue-400 uppercase ml-1">KM/L</label>
                        <input type="number" step="0.1" value={editItem.data.consumption} onChange={e => setEditItem({...editItem, data: {...editItem.data, consumption: e.target.value}})} className="w-full p-4 bg-blue-50 border-2 border-blue-100 rounded-2xl font-black text-blue-700" required />
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="space-y-1">
                      <label className="text-[9px] font-black text-slate-400 uppercase ml-1">Nombre Completo</label>
                      <input placeholder="Nombre del Chofer" value={editItem.data.name} onChange={e => setEditItem({...editItem, data: {...editItem.data, name: e.target.value}})} className="w-full p-4 bg-slate-50 border-2 border-slate-100 rounded-2xl font-black focus:border-blue-500 outline-none" required />
                  </div>
                  <div className="space-y-1">
                      <label className="text-[9px] font-black text-slate-400 uppercase ml-1">Grado de Licencia</label>
                      <input placeholder="Ej: 5ta Grado" value={editItem.data.license} onChange={e => setEditItem({...editItem, data: {...editItem.data, license: e.target.value}})} className="w-full p-4 bg-slate-50 border-2 border-slate-100 rounded-2xl font-bold focus:border-blue-500 outline-none" required />
                  </div>
                </>
              )}
              <div className="flex gap-3 pt-4">
                <button type="button" onClick={() => setEditItem(null)} className="flex-1 bg-slate-100 py-4 rounded-2xl font-black text-slate-400 uppercase text-[10px] tracking-widest active:scale-95 transition-all">Cancelar</button>
                <button type="submit" className="flex-1 bg-blue-600 text-white py-4 rounded-2xl font-black uppercase text-[10px] tracking-widest shadow-xl shadow-blue-200 active:scale-95 transition-all">Guardar</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: CONFIRMAR ELIMINACIÓN */}
      {itemToDelete && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-md z-[110] flex items-center justify-center p-6 text-center">
          <div className="bg-white w-full max-w-sm rounded-[3rem] p-10 animate-in zoom-in-95 shadow-2xl">
             <div className="w-20 h-20 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner animate-pulse">
                <AlertCircle size={48} />
             </div>
             <h3 className="text-2xl font-black mb-2 text-slate-800 tracking-tight italic">¿Eliminar registro?</h3>
             <p className="text-slate-400 text-sm mb-10 leading-relaxed uppercase font-bold tracking-tighter">
                Vas a eliminar a <span className="text-slate-900 font-black underline">{itemToDelete.label}</span> del sistema.
             </p>
             <div className="flex flex-col gap-3">
                <button onClick={confirmDelete} className="w-full bg-red-600 text-white font-black py-5 rounded-2xl shadow-xl shadow-red-200 active:scale-95 transition-all text-xs tracking-widest uppercase">Sí, Borrar Unidad</button>
                <button onClick={() => setItemToDelete(null)} className="w-full bg-slate-100 text-slate-400 font-black py-4 rounded-2xl active:scale-95 transition-all text-[10px] uppercase">No, cancelar</button>
             </div>
          </div>
        </div>
      )}

    </div>
  );
};

// Panel de Ejecución de Viaje (Componente Interno)
const ExecutionPanel = ({ trip, drivers, pricing, onFinalize }) => {
  const [driverId, setDriverId] = useState('');
  const [mora, setMora] = useState(0);

  return (
    <div className="bg-white p-6 rounded-3xl border-2 border-blue-100 shadow-xl animate-in slide-in-from-right-4">
      <div className="mb-4">
        <span className="text-[9px] font-black text-blue-600 bg-blue-50 px-2 py-1 rounded-md uppercase tracking-widest">En Ejecución</span>
        <h3 className="text-xl font-black mt-1">{trip.origin} ➔ {trip.destination}</h3>
        <p className="text-xs text-slate-400 font-bold uppercase">{trip.startDate} | {trip.vehiclePlate} | {trip.km} KM</p>
      </div>

      <div className="space-y-3 mb-6">
        <label className="text-[10px] font-black text-slate-400 uppercase ml-1">Responsable del Viaje (Chofer)</label>
        <select 
          value={driverId} 
          onChange={e => setDriverId(e.target.value)} 
          className="w-full p-4 bg-slate-50 border-2 border-slate-100 rounded-2xl font-black text-sm shadow-inner"
        >
          <option value="">-- Seleccionar Chofer --</option>
          {drivers.map(dObj => <option key={dObj.id} value={dObj.id}>{dObj.name}</option>)}
        </select>
        
        <div className="flex items-center gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-100 shadow-inner">
           <label className="text-xs font-black text-slate-400 uppercase flex-1">Días de Estancia Extra (Mora):</label>
           <div className="flex items-center gap-3">
             <button onClick={() => setMora(Math.max(0, mora - 1))} className="p-2 bg-white rounded-lg border">-</button>
             <span className="font-black text-blue-600 w-8 text-center">{mora}</span>
             <button onClick={() => setMora(mora + 1)} className="p-2 bg-white rounded-lg border">+</button>
           </div>
        </div>
      </div>

      <div className="bg-slate-900 text-white p-6 rounded-3xl mb-6 shadow-lg">
        <div className="flex justify-between items-end">
          <div>
            <p className="text-[10px] font-bold text-blue-400 uppercase tracking-widest">Precio Final Sugerido</p>
            <p className="text-3xl font-black">${(parseFloat(trip.minPrice) + (mora * pricing.viaticosPerDay)).toFixed(2)}</p>
          </div>
          <div className="text-right">
             <p className="text-[8px] text-slate-500 font-bold uppercase italic tracking-tighter">Incluye peajes y mora</p>
          </div>
        </div>
      </div>

      <button 
        onClick={() => onFinalize(trip, driverId, mora)} 
        disabled={!driverId} 
        className="w-full bg-green-600 text-white font-black py-5 rounded-2xl flex items-center justify-center gap-2 disabled:bg-slate-100 disabled:text-slate-300 shadow-lg active:scale-95 transition-all uppercase tracking-tighter"
      >
        <CheckCircle size={20}/> Finalizar Viaje y Archivar
      </button>
    </div>
  );
};

export default App;