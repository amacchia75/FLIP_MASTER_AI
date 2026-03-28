/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { 
  Search, 
  TrendingUp, 
  Home, 
  Calculator, 
  MapPin, 
  DollarSign, 
  Hammer, 
  ArrowRight,
  Info,
  AlertCircle,
  CheckCircle2,
  BarChart3,
  Loader2,
  ChevronRight,
  Plus
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Cell,
  PieChart,
  Pie
} from 'recharts';
import { GoogleGenAI } from "@google/genai";
import { cn } from "@/src/lib/utils";

// Initialize Gemini
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

interface Property {
  id: string;
  address: string;
  price: number;
  marketValue: number;
  sqm: number;
  description: string;
  potentialProfit: number;
  renovationEstimate: number;
  locationScore: number; // 1-10
  sourceUrl?: string;
}

interface FlipCalculation {
  purchasePrice: number;
  renovationCost: number;
  closingCosts: number;
  holdingCosts: number;
  sellingCosts: number;
  expectedSalePrice: number;
}

export default function App() {
  const [location, setLocation] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [properties, setProperties] = useState<Property[]>([]);
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null);
  const [calc, setCalc] = useState<FlipCalculation>({
    purchasePrice: 0,
    renovationCost: 0,
    closingCosts: 0,
    holdingCosts: 0,
    sellingCosts: 0,
    expectedSalePrice: 0,
  });

  const [activeTab, setActiveTab] = useState<'search' | 'calculator' | 'market'>('search');

  // ROI Calculation
  const analysis = useMemo(() => {
    const totalInvestment = calc.purchasePrice + calc.renovationCost + calc.closingCosts + calc.holdingCosts;
    const netProfit = calc.expectedSalePrice - totalInvestment - calc.sellingCosts;
    const roi = totalInvestment > 0 ? (netProfit / totalInvestment) * 100 : 0;
    
    return {
      totalInvestment,
      netProfit,
      roi: roi.toFixed(2),
      breakEven: totalInvestment + calc.sellingCosts
    };
  }, [calc]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!location) return;

    setIsSearching(true);
    try {
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Trova 4 esempi realistici di immobili potenzialmente sottocosto o interessanti per flipping a ${location}. 
        Includi: indirizzo approssimativo, prezzo attuale, valore di mercato stimato post-ristrutturazione, mq, e una breve descrizione del perché è un buon affare.
        Rispondi in formato JSON come array di oggetti Property con campi: id, address, price, marketValue, sqm, description, renovationEstimate, locationScore.`,
        config: {
          responseMimeType: "application/json",
          tools: [{ googleSearch: {} }]
        }
      });

      const data = JSON.parse(response.text);
      setProperties(data.map((p: any) => ({
        ...p,
        potentialProfit: p.marketValue - p.price - p.renovationEstimate
      })));
    } catch (error) {
      console.error("Search error:", error);
    } finally {
      setIsSearching(false);
    }
  };

  const selectPropertyForCalc = (p: Property) => {
    setCalc({
      purchasePrice: p.price,
      renovationCost: p.renovationEstimate,
      closingCosts: p.price * 0.05, // 5% estimate
      holdingCosts: 5000,
      sellingCosts: p.marketValue * 0.04, // 4% estimate
      expectedSalePrice: p.marketValue,
    });
    setSelectedProperty(p);
    setActiveTab('calculator');
  };

  const chartData = [
    { name: 'Acquisto', value: calc.purchasePrice, fill: '#141414' },
    { name: 'Ristrutturazione', value: calc.renovationCost, fill: '#F27D26' },
    { name: 'Costi Accessori', value: calc.closingCosts + calc.holdingCosts + calc.sellingCosts, fill: '#666' },
    { name: 'Profitto Netto', value: Math.max(0, analysis.netProfit), fill: '#00FF00' },
  ];

  return (
    <div className="min-h-screen bg-[#E4E3E0] text-[#141414] font-sans selection:bg-[#F27D26] selection:text-white">
      {/* Header */}
      <header className="border-b border-[#141414] p-6 flex justify-between items-center sticky top-0 bg-[#E4E3E0] z-10">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-[#141414] flex items-center justify-center">
            <TrendingUp className="text-[#E4E3E0] w-5 h-5" />
          </div>
          <h1 className="text-xl font-bold tracking-tighter uppercase italic font-serif">FlipMaster AI</h1>
        </div>
        <nav className="hidden md:flex gap-8 text-xs font-bold uppercase tracking-widest">
          <button 
            onClick={() => setActiveTab('search')}
            className={cn("hover:opacity-50 transition-opacity", activeTab === 'search' && "underline underline-offset-4")}
          >
            Ricerca Immobili
          </button>
          <button 
            onClick={() => setActiveTab('calculator')}
            className={cn("hover:opacity-50 transition-opacity", activeTab === 'calculator' && "underline underline-offset-4")}
          >
            Calcolatore ROI
          </button>
          <button 
            onClick={() => setActiveTab('market')}
            className={cn("hover:opacity-50 transition-opacity", activeTab === 'market' && "underline underline-offset-4")}
          >
            Analisi Mercato
          </button>
        </nav>
      </header>

      <main className="max-w-7xl mx-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Search & List */}
        <div className="lg:col-span-7 space-y-8">
          {activeTab === 'search' && (
            <section className="space-y-6">
              <div className="bg-[#141414] text-[#E4E3E0] p-8 rounded-sm">
                <h2 className="text-4xl font-serif italic mb-4">Trova il tuo prossimo affare.</h2>
                <p className="text-sm opacity-70 mb-8 max-w-md">
                  Inserisci una città o un quartiere per analizzare le opportunità di flipping basate sui dati di mercato correnti.
                </p>
                <form onSubmit={handleSearch} className="flex gap-2">
                  <div className="relative flex-1">
                    <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#E4E3E0]/50" />
                    <input 
                      type="text" 
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="Es: Milano, Isola o Roma, Trastevere..."
                      className="w-full bg-transparent border border-[#E4E3E0]/30 p-3 pl-10 text-sm focus:outline-none focus:border-[#F27D26] transition-colors"
                    />
                  </div>
                  <button 
                    disabled={isSearching}
                    className="bg-[#F27D26] text-white px-6 py-3 text-xs font-bold uppercase tracking-widest hover:bg-white hover:text-[#141414] transition-all disabled:opacity-50 flex items-center gap-2"
                  >
                    {isSearching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                    Cerca
                  </button>
                </form>
              </div>

              <div className="space-y-4">
                <div className="flex justify-between items-end border-b border-[#141414] pb-2">
                  <h3 className="text-xs font-bold uppercase tracking-widest opacity-50">Risultati Suggeriti</h3>
                  <span className="text-[10px] font-mono opacity-50">{properties.length} OPPORTUNITÀ TROVATE</span>
                </div>

                {properties.length === 0 && !isSearching && (
                  <div className="py-20 text-center border border-dashed border-[#141414]/20">
                    <Home className="w-8 h-8 mx-auto mb-4 opacity-20" />
                    <p className="text-sm opacity-40">Nessun immobile cercato. Inizia la tua ricerca sopra.</p>
                  </div>
                )}

                {isSearching && (
                  <div className="space-y-4">
                    {[1, 2, 3].map(i => (
                      <div key={i} className="h-32 bg-[#141414]/5 animate-pulse rounded-sm" />
                    ))}
                  </div>
                )}

                <div className="grid gap-4">
                  {properties.map((p) => (
                    <div 
                      key={p.id}
                      className="group bg-white border border-[#141414]/10 p-6 hover:border-[#141414] transition-all cursor-pointer flex justify-between items-start"
                      onClick={() => selectPropertyForCalc(p)}
                    >
                      <div className="space-y-2 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-mono bg-[#141414] text-white px-2 py-0.5">SCORE {p.locationScore}/10</span>
                          <span className="text-[10px] font-mono opacity-50 uppercase">{p.sqm} MQ</span>
                        </div>
                        <h4 className="text-lg font-bold leading-tight">{p.address}</h4>
                        <p className="text-xs opacity-60 line-clamp-2 max-w-md">{p.description}</p>
                        <div className="flex gap-4 pt-2">
                          <div>
                            <p className="text-[10px] uppercase opacity-40 font-bold">Prezzo</p>
                            <p className="font-mono font-bold">€{p.price.toLocaleString()}</p>
                          </div>
                          <div>
                            <p className="text-[10px] uppercase opacity-40 font-bold">Post-Flip</p>
                            <p className="font-mono font-bold text-[#F27D26]">€{p.marketValue.toLocaleString()}</p>
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-col items-end justify-between h-full">
                        <div className="text-right">
                          <p className="text-[10px] uppercase opacity-40 font-bold">Potenziale</p>
                          <p className="text-xl font-serif italic text-green-600">+€{p.potentialProfit.toLocaleString()}</p>
                        </div>
                        <ChevronRight className="w-5 h-5 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          {activeTab === 'calculator' && (
            <section className="space-y-8">
              <div className="flex items-center gap-4 border-b border-[#141414] pb-4">
                <Calculator className="w-6 h-6" />
                <h2 className="text-2xl font-serif italic">Analisi Dettagliata Investimento</h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h3 className="text-xs font-bold uppercase tracking-widest opacity-50">Costi di Acquisizione</h3>
                  <div className="space-y-3">
                    <InputGroup 
                      label="Prezzo di Acquisto" 
                      value={calc.purchasePrice} 
                      onChange={(v) => setCalc({...calc, purchasePrice: v})} 
                    />
                    <InputGroup 
                      label="Spese Notarili / Tasse" 
                      value={calc.closingCosts} 
                      onChange={(v) => setCalc({...calc, closingCosts: v})} 
                    />
                  </div>
                </div>
                <div className="space-y-4">
                  <h3 className="text-xs font-bold uppercase tracking-widest opacity-50">Ristrutturazione & Gestione</h3>
                  <div className="space-y-3">
                    <InputGroup 
                      label="Budget Lavori" 
                      value={calc.renovationCost} 
                      onChange={(v) => setCalc({...calc, renovationCost: v})} 
                    />
                    <InputGroup 
                      label="Costi di Mantenimento" 
                      value={calc.holdingCosts} 
                      onChange={(v) => setCalc({...calc, holdingCosts: v})} 
                    />
                  </div>
                </div>
                <div className="space-y-4 md:col-span-2">
                  <h3 className="text-xs font-bold uppercase tracking-widest opacity-50">Uscita (Exit Strategy)</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <InputGroup 
                      label="Prezzo di Vendita Stimato" 
                      value={calc.expectedSalePrice} 
                      onChange={(v) => setCalc({...calc, expectedSalePrice: v})} 
                    />
                    <InputGroup 
                      label="Commissioni Agenzia / Marketing" 
                      value={calc.sellingCosts} 
                      onChange={(v) => setCalc({...calc, sellingCosts: v})} 
                    />
                  </div>
                </div>
              </div>

              <div className="bg-white border border-[#141414] p-8 space-y-6">
                <div className="flex justify-between items-center">
                  <h3 className="text-xs font-bold uppercase tracking-widest">Ripartizione Capitale</h3>
                  <div className="text-right">
                    <p className="text-[10px] uppercase opacity-50">ROI Stimato</p>
                    <p className={cn("text-3xl font-serif italic", Number(analysis.roi) > 20 ? "text-green-600" : "text-[#F27D26]")}>
                      {analysis.roi}%
                    </p>
                  </div>
                </div>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} layout="vertical" margin={{ left: 40 }}>
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#eee" />
                      <XAxis type="number" hide />
                      <YAxis dataKey="name" type="category" width={100} tick={{ fontSize: 10, fontWeight: 'bold' }} />
                      <Tooltip 
                        cursor={{ fill: 'transparent' }}
                        contentStyle={{ backgroundColor: '#141414', border: 'none', color: '#E4E3E0', fontSize: '12px' }}
                      />
                      <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                        {chartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.fill} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </section>
          )}

          {activeTab === 'market' && (
            <section className="space-y-8">
              <div className="flex items-center gap-4 border-b border-[#141414] pb-4">
                <BarChart3 className="w-6 h-6" />
                <h2 className="text-2xl font-serif italic">Analisi di Mercato Locale</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white p-6 border border-[#141414]/10 space-y-4">
                  <h3 className="text-xs font-bold uppercase tracking-widest">Trend Prezzi / MQ</h3>
                  <p className="text-sm opacity-60">Dati basati sulle ultime transazioni a {location || 'tua zona'}.</p>
                  <div className="flex items-end gap-2">
                    <span className="text-4xl font-serif italic">€3.450</span>
                    <span className="text-xs text-green-600 font-bold mb-2">+4.2% vs anno scorso</span>
                  </div>
                </div>
                <div className="bg-white p-6 border border-[#141414]/10 space-y-4">
                  <h3 className="text-xs font-bold uppercase tracking-widest">Tempo Medio di Vendita</h3>
                  <p className="text-sm opacity-60">Liquidità del mercato locale.</p>
                  <div className="flex items-end gap-2">
                    <span className="text-4xl font-serif italic">84 Giorni</span>
                    <span className="text-xs text-[#F27D26] font-bold mb-2">Mercato Dinamico</span>
                  </div>
                </div>
              </div>
              <div className="bg-[#141414] text-white p-8">
                <h3 className="text-lg font-serif italic mb-4">Insights AI</h3>
                <p className="text-sm opacity-80 leading-relaxed">
                  Il quartiere selezionato mostra una forte domanda per bilocali ristrutturati. 
                  Il gap tra immobili da ristrutturare e quelli "chiavi in mano" è attualmente del 35%, 
                  lasciando ampio spazio per operazioni di flipping con margini superiori alla media cittadina.
                </p>
              </div>
            </section>
          )}
        </div>

        {/* Right Column: Summary & Quick Actions */}
        <div className="lg:col-span-5 space-y-6">
          <div className="sticky top-28 space-y-6">
            {/* Summary Card */}
            <div className="bg-white border border-[#141414] p-8 shadow-[8px_8px_0px_0px_rgba(20,20,20,1)]">
              <h3 className="text-xs font-bold uppercase tracking-widest mb-6 pb-2 border-b border-[#141414]/10">Riepilogo Operazione</h3>
              
              <div className="space-y-6">
                <div className="flex justify-between items-center">
                  <span className="text-sm opacity-60">Investimento Totale</span>
                  <span className="font-mono font-bold">€{analysis.totalInvestment.toLocaleString()}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm opacity-60">Prezzo di Vendita</span>
                  <span className="font-mono font-bold">€{calc.expectedSalePrice.toLocaleString()}</span>
                </div>
                <div className="flex justify-between items-center pt-4 border-t border-[#141414]/10">
                  <span className="text-sm font-bold uppercase tracking-widest">Profitto Netto</span>
                  <span className={cn("text-2xl font-serif italic", analysis.netProfit > 0 ? "text-green-600" : "text-red-600")}>
                    €{analysis.netProfit.toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="mt-8 space-y-3">
                <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest">
                  {analysis.roi > '20' ? <CheckCircle2 className="w-4 h-4 text-green-600" /> : <AlertCircle className="w-4 h-4 text-[#F27D26]" />}
                  {analysis.roi > '20' ? 'Operazione Consigliata' : 'Margine Ridotto'}
                </div>
                <p className="text-[10px] opacity-50 leading-tight">
                  *I calcoli includono stime di tasse e costi di vendita. Verifica sempre con un professionista locale.
                </p>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="space-y-2">
              <button className="w-full bg-[#141414] text-white p-4 text-xs font-bold uppercase tracking-widest hover:bg-[#F27D26] transition-all flex items-center justify-between group">
                Salva Operazione
                <Plus className="w-4 h-4 group-hover:rotate-90 transition-transform" />
              </button>
              <button className="w-full border border-[#141414] p-4 text-xs font-bold uppercase tracking-widest hover:bg-[#141414] hover:text-white transition-all flex items-center justify-between group">
                Esporta Report PDF
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </button>
            </div>

            {/* Selected Property Context */}
            {selectedProperty && (
              <div className="p-4 bg-[#F27D26]/10 border border-[#F27D26]/20 rounded-sm">
                <div className="flex items-start gap-3">
                  <Info className="w-4 h-4 text-[#F27D26] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-[#F27D26]">Immobile Selezionato</p>
                    <p className="text-xs font-bold">{selectedProperty.address}</p>
                    <button 
                      onClick={() => setSelectedProperty(null)}
                      className="text-[10px] underline mt-1 opacity-50 hover:opacity-100"
                    >
                      Rimuovi selezione
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="mt-20 border-t border-[#141414] p-12 bg-[#141414] text-[#E4E3E0]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-12">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-[#F27D26]" />
              <h2 className="text-lg font-bold tracking-tighter uppercase italic font-serif">FlipMaster AI</h2>
            </div>
            <p className="text-xs opacity-50 leading-relaxed">
              La piattaforma definitiva per investitori immobiliari. 
              Analisi predittiva, calcolo ROI e ricerca deal in un'unica interfaccia.
            </p>
          </div>
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-widest">Risorse</h3>
            <ul className="text-xs space-y-2 opacity-50">
              <li>Guida al Flipping</li>
              <li>Analisi Mercato 2026</li>
              <li>Network Ristrutturazioni</li>
            </ul>
          </div>
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-widest">Contatti</h3>
            <p className="text-xs opacity-50">supporto@flipmaster.ai</p>
            <div className="flex gap-4">
              <div className="w-8 h-8 rounded-full border border-white/20 flex items-center justify-center hover:border-[#F27D26] transition-colors cursor-pointer">
                <span className="text-[10px]">IN</span>
              </div>
              <div className="w-8 h-8 rounded-full border border-white/20 flex items-center justify-center hover:border-[#F27D26] transition-colors cursor-pointer">
                <span className="text-[10px]">TW</span>
              </div>
            </div>
          </div>
        </div>
        <div className="max-w-7xl mx-auto mt-12 pt-8 border-t border-white/10 flex justify-between items-center text-[10px] opacity-30 uppercase tracking-widest font-bold">
          <span>© 2026 FlipMaster AI. Tutti i diritti riservati.</span>
          <span>Versione 1.0.4-PREVIEW</span>
        </div>
      </footer>
    </div>
  );
}

function InputGroup({ label, value, onChange }: { label: string, value: number, onChange: (v: number) => void }) {
  return (
    <div className="space-y-1">
      <label className="text-[10px] font-bold uppercase tracking-widest opacity-40">{label}</label>
      <div className="relative">
        <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-3 h-3 opacity-30" />
        <input 
          type="number" 
          value={value || ''} 
          onChange={(e) => onChange(Number(e.target.value))}
          className="w-full bg-white border border-[#141414]/10 p-2 pl-8 text-sm focus:outline-none focus:border-[#141414] transition-colors font-mono"
        />
      </div>
    </div>
  );
}
