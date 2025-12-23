import React, { useState, useEffect, useRef } from 'react';
import { 
  Plus, 
  Save, 
  Trash2, 
  ChevronRight, 
  DollarSign,
  Search,
  PieChart,
  Copy,
  Pencil, 
  X,
  MessageCircle, // Icono para WhatsApp
  FileText,      // Icono para PDF
  Download,      // Icono Descargar
  Upload         // Icono Subir
} from 'lucide-react';

// --- UTILIDADES Y LÓGICA DE NEGOCIO ---

const UNITS = ["Kilo", "Litro", "Gramo", "Mililitro"];

const generateId = () => Math.random().toString(36).substr(2, 9);

const calculateRealCost = (basePrice, baseUnit, usageAmount, usageUnit) => {
  const ub = baseUnit.toLowerCase();
  const uu = usageUnit.toLowerCase();
  let factor = 1.0;

  if ((ub === "kilo" || ub === "kg") && (uu === "gramo" || uu === "gr" || uu === "g")) {
    factor = 0.001;
  } else if ((ub === "gramo" || ub === "gr" || ub === "g") && (uu === "kilo" || uu === "kg")) {
    factor = 1000.0;
  }
  else if ((ub === "litro" || ub === "l" || ub === "lt") && (uu === "mililitro" || uu === "ml")) {
    factor = 0.001;
  } else if ((ub === "mililitro" || ub === "ml") && (ub === "litro" || ub === "l" || ub === "lt")) {
    factor = 1000.0;
  }
  else if (((ub === "kilo" || ub === "kg") && (uu === "mililitro" || uu === "ml")) || 
           ((ub === "litro" || ub === "l") && (uu === "gramo" || uu === "gr"))) {
    factor = 0.001;
  }

  return basePrice * (usageAmount * factor);
};

// --- COMPONENTES UI ---

const Button = ({ children, onClick, variant = 'primary', className = '', icon: Icon }) => {
  const baseStyle = "w-full py-3 px-4 rounded-xl font-bold flex items-center justify-center gap-2 transition-all active:scale-95 shadow-sm";
  const variants = {
    primary: "bg-slate-400 text-white hover:bg-slate-500", 
    secondary: "bg-slate-100 text-slate-600 hover:bg-slate-200", 
    success: "bg-green-500 text-white hover:bg-green-600",
    danger: "bg-red-50 text-red-500 hover:bg-red-100",
    ghost: "bg-transparent text-slate-400 hover:bg-slate-50",
    outline: "border-2 border-slate-200 text-slate-500 hover:bg-slate-50"
  };

  return (
    <button onClick={onClick} className={`${baseStyle} ${variants[variant]} ${className}`}>
      {Icon && <Icon size={18} />}
      {children}
    </button>
  );
};

const Input = ({ label, value, onChange, type = "text", placeholder, icon: Icon }) => (
  <div className="flex flex-col gap-1 w-full">
    {label && <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider ml-1">{label}</label>}
    <div className="relative">
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`w-full bg-slate-50 border border-slate-200 rounded-xl py-3 text-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-300 focus:bg-white transition-all placeholder-slate-300 ${Icon ? 'pl-10 pr-4' : 'px-4'}`}
      />
      {Icon && (
        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
          <Icon size={18} />
        </div>
      )}
    </div>
  </div>
);

const Select = ({ label, value, onChange, options }) => (
  <div className="flex flex-col gap-1 min-w-[100px]">
    <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider ml-1">{label}</label>
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-300 focus:bg-white appearance-none cursor-pointer"
      >
        {options.map(opt => (
          <option key={opt} value={opt}>{opt}</option>
        ))}
      </select>
      <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
        <ChevronRight className="rotate-90" size={16} />
      </div>
    </div>
  </div>
);

const Card = ({ children, className = "" }) => (
  <div className={`bg-white rounded-2xl shadow-sm border border-slate-100 p-4 ${className}`}>
    {children}
  </div>
);

// --- COMPONENTE PRINCIPAL ---

export default function App() {
  const [activeTab, setActiveTab] = useState(0);
  const fileInputRef = useRef(null); // Referencia para el input de archivo
  
  // Persistencia
  const [materials, setMaterials] = useState(() => {
    const saved = localStorage.getItem('materials');
    return saved ? JSON.parse(saved) : [];
  });
  
  const [formulas, setFormulas] = useState(() => {
    const saved = localStorage.getItem('formulas');
    return saved ? JSON.parse(saved) : [];
  });

  // Estados Insumos
  const [matName, setMatName] = useState("");
  const [matPrice, setMatPrice] = useState("");
  const [matUnit, setMatUnit] = useState("Kilo");
  const [searchTerm, setSearchTerm] = useState("");
  const [editingMaterialId, setEditingMaterialId] = useState(null); 
  const [selectedInventoryId, setSelectedInventoryId] = useState(""); 

  // Estados Formulador
  const [formulaName, setFormulaName] = useState("");
  const [selectedMatId, setSelectedMatId] = useState("");
  const [useAmount, setUseAmount] = useState("");
  const [useUnit, setUseUnit] = useState("Gramo");
  const [currentIngredients, setCurrentIngredients] = useState([]);
  const [ingredientSearch, setIngredientSearch] = useState("");
  const [profitMargin, setProfitMargin] = useState(100);

  // Estados Vista Fórmulas
  const [selectedFormulaId, setSelectedFormulaId] = useState("");

  // Efectos
  useEffect(() => { localStorage.setItem('materials', JSON.stringify(materials)); }, [materials]);
  useEffect(() => { localStorage.setItem('formulas', JSON.stringify(formulas)); }, [formulas]);

  // --- GESTIÓN DE DATOS (IMPORTAR/EXPORTAR) ---
  const handleExportData = () => {
    const data = { materials, formulas };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `haz-tu-negocio-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleImportData = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target.result);
        if (data.materials && data.formulas) {
          if(confirm("⚠️ IMPORTANTE: Esto reemplazará todos tus datos actuales con los del archivo. ¿Estás seguro?")) {
            setMaterials(data.materials);
            setFormulas(data.formulas);
            alert("¡Datos restaurados con éxito!");
          }
        } else {
          alert("El archivo no parece ser una copia de seguridad válida de esta app.");
        }
      } catch (error) {
        alert("Error al leer el archivo. Asegúrate de que es un archivo .json válido.");
      }
    };
    reader.readAsText(file);
    // Limpiar input para permitir subir el mismo archivo de nuevo si es necesario
    event.target.value = null; 
  };

  const triggerFileInput = () => {
    fileInputRef.current.click();
  };

  // Handlers Insumos
  const handleAddMaterial = () => {
    if (!matName || !matPrice) return alert("Por favor completa nombre y precio");
    
    const upperName = matName.toUpperCase(); 

    if (editingMaterialId) {
        setMaterials(materials.map(m => 
            m.id === editingMaterialId 
                ? { ...m, name: upperName, price: parseFloat(matPrice), unit: matUnit } 
                : m
        ));
        setEditingMaterialId(null);
        alert("Insumo actualizado correctamente");
    } 
    else {
        const newMat = {
          id: generateId(),
          name: upperName,
          price: parseFloat(matPrice),
          unit: matUnit
        };
        setMaterials([...materials, newMat]);
        setSelectedInventoryId(newMat.id); 
    }

    setMatName("");
    setMatPrice("");
    setMatUnit("Kilo");
  };

  const handleEditMaterial = (material) => {
    setMatName(material.name);
    setMatPrice(material.price.toString());
    setMatUnit(material.unit);
    setEditingMaterialId(material.id);
    document.querySelector('main').scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancelEdit = () => {
    setMatName("");
    setMatPrice("");
    setMatUnit("Kilo");
    setEditingMaterialId(null);
  };

  const handleDeleteMaterial = (id) => {
    if(confirm("¿Eliminar insumo?")) {
        setMaterials(materials.filter(m => m.id !== id));
        if(editingMaterialId === id) handleCancelEdit();
        if(selectedInventoryId === id) setSelectedInventoryId("");
    }
  };

  // Handlers Formulador
  const handleAddIngredient = () => {
    if (!selectedMatId || !useAmount) return alert("Selecciona un insumo y cantidad");
    const material = materials.find(m => m.id === selectedMatId);
    if (!material) return;

    const cost = calculateRealCost(material.price, material.unit, parseFloat(useAmount), useUnit);
    const newIngredient = {
      id: generateId(),
      name: material.name,
      quantity: parseFloat(useAmount),
      unit: useUnit,
      cost: cost
    };

    setCurrentIngredients([...currentIngredients, newIngredient]);
    setUseAmount("");
    setIngredientSearch(""); 
    setSelectedMatId("");
  };

  const handleSaveFormula = () => {
    if (!formulaName || currentIngredients.length === 0) return alert("Faltan datos");
    
    const totalCost = currentIngredients.reduce((sum, item) => sum + item.cost, 0);
    const newFormula = {
      id: generateId(),
      name: formulaName,
      ingredients: currentIngredients,
      totalCost: totalCost,
      margin: parseFloat(profitMargin),
      date: new Date().toLocaleDateString()
    };

    setFormulas([...formulas, newFormula]);
    setFormulaName("");
    setCurrentIngredients([]);
    setProfitMargin(100);
    setActiveTab(2);
    setSelectedFormulaId(newFormula.id);
  };

  const handleDeleteIngredient = (index) => {
    const newIngs = [...currentIngredients];
    newIngs.splice(index, 1);
    setCurrentIngredients(newIngs);
  };

  const handleDeleteFormula = (id) => {
    if(confirm("¿Eliminar fórmula?")) {
        setFormulas(formulas.filter(f => f.id !== id));
        if (selectedFormulaId === id) setSelectedFormulaId("");
    }
  };

  // --- COMPARTIR ---
  
  const generateShareText = (formula) => {
    const margin = formula.margin !== undefined ? formula.margin : 100;
    const price = formula.totalCost * (1 + margin / 100);
    
    return `📋 *${formula.name}*\n\n` +
      `🧪 *Ingredientes:*\n` +
      formula.ingredients.map(i => `- ${i.quantity} ${i.unit} ${i.name}`).join('\n') +
      `\n\n💰 *Costo Lote:* $${formula.totalCost.toFixed(2)}` +
      `\n🏷️ *Precio Venta Sugerido:* $${price.toFixed(2)}`;
  };

  const handleWhatsApp = (formula) => {
    const text = generateShareText(formula);
    const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  };

  const handleCopy = (formula) => {
    const text = generateShareText(formula);
    
    const textArea = document.createElement("textarea");
    textArea.value = text;
    textArea.style.position = "fixed";
    textArea.style.left = "-9999px";
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    
    try {
      document.execCommand('copy');
      alert("¡Texto copiado! Listo para pegar.");
    } catch (err) {
      alert("No se pudo copiar automáticamente.");
    }
    document.body.removeChild(textArea);
  };

  const handlePDF = () => {
    window.print();
  };

  const filteredMaterials = materials.filter(m => 
    m.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredOptions = materials.filter(m => 
    m.name.toLowerCase().includes(ingredientSearch.toLowerCase())
  );

  const provisionalTotal = currentIngredients.reduce((sum, item) => sum + item.cost, 0);

  const currentViewFormula = formulas.find(f => f.id === selectedFormulaId);
  const currentViewMaterial = materials.find(m => m.id === selectedInventoryId);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans flex justify-center">
      <div className="w-full max-w-md bg-white shadow-2xl min-h-screen flex flex-col relative print:shadow-none print:w-full print:max-w-none">
        
        {/* Header - Oculto en impresión */}
        <header className="bg-slate-400 text-white p-4 pt-6 shadow-md z-10 sticky top-0 print:hidden">
          <div className="flex items-center justify-between mb-2">
            <span className="text-3xl filter drop-shadow-md">🧮</span>
            <h1 className="text-xl font-extrabold tracking-tight text-center leading-tight text-slate-900">
              Formulador Haz tu negocio by Folkenslp
            </h1>
            <div className="w-6"></div> 
          </div>
          <p className="text-slate-100 text-xs text-center opacity-90">Calculadora de Costos Profesional</p>
        </header>

        <main className="flex-1 overflow-y-auto pb-24 scrollbar-hide print:overflow-visible print:h-auto">
          
          {/* TAB 1: INSUMOS */}
          {activeTab === 0 && (
            <div className="p-5 space-y-6 animate-fadeIn print:hidden">
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 transition-colors duration-300">
                <h2 className={`font-bold mb-4 flex items-center gap-2 ${editingMaterialId ? 'text-sky-500' : 'text-slate-500'}`}>
                  <span className="text-2xl">{editingMaterialId ? '✏️' : '📦'}</span> 
                  {editingMaterialId ? 'Modificar Insumo' : 'Alta de Materia Prima'}
                </h2>
                <div className="space-y-3">
                  <Input 
                    label="Nombre" 
                    placeholder="Ej. HARINA" 
                    value={matName} 
                    onChange={(val) => setMatName(val.toUpperCase())} 
                  />
                  <div className="flex gap-3">
                    <Input label="Precio ($)" type="number" placeholder="0.00" value={matPrice} onChange={setMatPrice} />
                    <Select label="Unidad" value={matUnit} onChange={setMatUnit} options={UNITS} />
                  </div>
                  
                  <div className="flex gap-2 mt-2">
                    <Button 
                        onClick={handleAddMaterial} 
                        icon={Save} 
                        className="flex-1"
                        variant="success"
                    >
                        {editingMaterialId ? "Actualizar" : "Guardar"}
                    </Button>
                    {editingMaterialId && (
                        <Button 
                            onClick={handleCancelEdit} 
                            variant="ghost" 
                            className="w-auto border border-slate-200"
                            icon={X}
                        >
                            Cancelar
                        </Button>
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex justify-between items-end mb-2">
                   <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider">Inventario Actual</h3>
                </div>
                
                <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
                    <div className="mb-2">
                         <Input 
                            placeholder="Buscar en la lista..." 
                            icon={Search} 
                            value={searchTerm} 
                            onChange={setSearchTerm} 
                        />
                    </div>
                    <div className="relative">
                      <select
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-300 appearance-none font-bold"
                        value={selectedInventoryId}
                        onChange={(e) => setSelectedInventoryId(e.target.value)}
                      >
                        <option value="">-- Seleccionar Insumo ({filteredMaterials.length}) --</option>
                        {filteredMaterials.map(m => (
                          <option key={m.id} value={m.id}>{m.name}</option>
                        ))}
                      </select>
                      <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                        <ChevronRight className="rotate-90" size={16} />
                      </div>
                    </div>
                </div>

                {currentViewMaterial ? (
                    <div className="animate-slideIn">
                         <Card className={`flex justify-between items-center group transition-all ${editingMaterialId === currentViewMaterial.id ? 'border-2 border-sky-300 bg-sky-50' : 'border-slate-200 bg-slate-50'}`}>
                          <div className="flex items-center gap-3">
                            <div className={`p-2 rounded-lg text-xl ${editingMaterialId === currentViewMaterial.id ? 'bg-sky-200' : 'bg-white'}`}>
                                {editingMaterialId === currentViewMaterial.id ? '✏️' : '📦'}
                            </div>
                            <div>
                              <p className="font-bold text-slate-700 text-lg">{currentViewMaterial.name}</p>
                              <p className="text-sm text-slate-500 font-medium">${currentViewMaterial.price} / {currentViewMaterial.unit}</p>
                            </div>
                          </div>
                          <div className="flex gap-1">
                            <button 
                                onClick={() => handleEditMaterial(currentViewMaterial)} 
                                className="bg-white text-sky-500 hover:bg-sky-100 p-3 rounded-lg shadow-sm transition-colors"
                                title="Editar"
                            >
                                <Pencil size={20} />
                            </button>
                            <button 
                                onClick={() => handleDeleteMaterial(currentViewMaterial.id)} 
                                className="bg-white text-red-400 hover:bg-red-100 p-3 rounded-lg shadow-sm transition-colors"
                                title="Eliminar"
                            >
                                <Trash2 size={20} />
                            </button>
                          </div>
                        </Card>
                    </div>
                ) : (
                    <div className="text-center py-6 text-slate-300">
                        {materials.length === 0 
                            ? "Aún no has guardado insumos." 
                            : "Selecciona un insumo de la lista para ver o editar."}
                    </div>
                )}
              </div>

              {/* SECCIÓN DE COPIA DE SEGURIDAD */}
              <div className="mt-8 pt-4 border-t border-slate-100">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Gestión de Datos (Copia de Seguridad)</h3>
                <div className="flex gap-3">
                  <Button variant="outline" onClick={handleExportData} icon={Download} className="flex-1 text-xs">
                    Descargar Copia
                  </Button>
                  <Button variant="outline" onClick={triggerFileInput} icon={Upload} className="flex-1 text-xs">
                    Restaurar Copia
                  </Button>
                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    className="hidden" 
                    accept=".json" 
                    onChange={handleImportData}
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: FORMULADOR (Oculto en impresión) */}
          {activeTab === 1 && (
            <div className="p-5 space-y-6 animate-fadeIn print:hidden">
              <Input label="Nombre del Producto" placeholder="Ej. Jabón Líquido" value={formulaName} onChange={setFormulaName} />

              <div className="bg-white rounded-2xl shadow-lg border border-slate-100 p-5 relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-slate-300 to-slate-400"></div>
                <h2 className="text-slate-600 font-bold mb-4 flex items-center gap-2">
                  <span className="text-2xl">🧪</span> Mezclador
                </h2>
                
                <div className="space-y-3">
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider ml-1">Buscar Ingrediente</label>
                    <div className="relative">
                      <input 
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-sm mb-2 focus:ring-2 focus:ring-slate-300 outline-none"
                        placeholder="Filtrar lista..."
                        value={ingredientSearch}
                        onChange={(e) => setIngredientSearch(e.target.value)}
                      />
                    </div>
                    <select 
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-300"
                      value={selectedMatId}
                      onChange={(e) => setSelectedMatId(e.target.value)}
                    >
                      <option value="">Seleccionar de la lista...</option>
                      {filteredOptions.map(m => (
                        <option key={m.id} value={m.id}>{m.name} (${m.price}/{m.unit})</option>
                      ))}
                    </select>
                  </div>

                  <div className="flex gap-3">
                    <Input label="Cantidad" type="number" placeholder="0" value={useAmount} onChange={setUseAmount} />
                    <Select label="Unidad" value={useUnit} onChange={setUseUnit} options={UNITS} />
                  </div>
                  <Button onClick={handleAddIngredient} variant="secondary" icon={Plus}>Agregar</Button>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between items-end px-1">
                  <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider">Mezcla Actual</h3>
                </div>
                <div className="bg-slate-100 rounded-2xl p-2 min-h-[100px] max-h-[250px] overflow-y-auto space-y-2">
                  {currentIngredients.length === 0 ? (
                     <div className="flex flex-col items-center justify-center text-slate-400 opacity-60 mt-4">
                       <span className="text-4xl opacity-50 grayscale">🧪</span>
                       <span className="text-xs mt-2">Vacío</span>
                     </div>
                  ) : (
                    currentIngredients.map((ing, idx) => (
                      <div key={idx} className="bg-white p-3 rounded-xl flex justify-between items-center shadow-sm animate-slideIn">
                        <div>
                          <p className="font-bold text-slate-700 text-sm">{ing.name}</p>
                          <p className="text-xs text-slate-400">{ing.quantity} {ing.unit}</p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-bold text-slate-500">${ing.cost.toFixed(2)}</span>
                          <button onClick={() => handleDeleteIngredient(idx)} className="text-slate-300 hover:text-red-400"><Trash2 size={16} /></button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="bg-slate-400 text-white p-5 rounded-2xl shadow-xl space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-slate-100 text-sm font-medium">Costo Total</span>
                  <span className="text-3xl font-bold tracking-tight">${provisionalTotal.toFixed(2)}</span>
                </div>
                
                <div className="bg-white/10 p-3 rounded-xl border border-white/20">
                  <div className="flex justify-between text-xs text-white mb-1 font-bold uppercase">
                    <span>Margen de Ganancia: {profitMargin}%</span>
                    <span>Venta: ${(provisionalTotal * (1 + profitMargin/100)).toFixed(2)}</span>
                  </div>
                  <input 
                    type="range" 
                    min="0" 
                    max="500" 
                    step="5"
                    value={profitMargin} 
                    onChange={(e) => setProfitMargin(e.target.value)}
                    className="w-full accent-white h-2 bg-white/30 rounded-lg appearance-none cursor-pointer"
                  />
                </div>

                <Button onClick={handleSaveFormula} variant="success" icon={Save}>
                  FINALIZAR FÓRMULA
                </Button>
              </div>
            </div>
          )}

          {/* TAB 3: RESULTADOS */}
          {activeTab === 2 && (
            <div className="p-5 space-y-6 animate-fadeIn">
              <h2 className="text-2xl font-bold text-slate-700 mb-4 print:hidden">Mis Fórmulas</h2>
              
              {formulas.length === 0 ? (
                <div className="text-center py-12 text-slate-300 bg-white rounded-3xl border border-dashed border-slate-200">
                  <span className="text-6xl block mb-4 opacity-50 grayscale">📋</span>
                  <p>No tienes fórmulas guardadas</p>
                </div>
              ) : (
                <div className="space-y-4">
                  
                  {/* SELECTOR - Oculto en impresión */}
                  <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 print:hidden">
                    <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-2">Seleccionar Fórmula</label>
                    <div className="relative">
                      <select
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-300 appearance-none font-bold"
                        value={selectedFormulaId}
                        onChange={(e) => setSelectedFormulaId(e.target.value)}
                      >
                        <option value="">-- Elige una opción --</option>
                        {formulas.map(f => (
                          <option key={f.id} value={f.id}>{f.name}</option>
                        ))}
                      </select>
                      <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                        <ChevronRight className="rotate-90" size={16} />
                      </div>
                    </div>
                  </div>

                  {currentViewFormula ? (
                    // CLASE 'printable-content' añadida para manejo de impresión
                    <div className="printable-content bg-white rounded-2xl shadow-md overflow-hidden border border-slate-100 animate-slideIn print:shadow-none print:border-none">
                      <div className="p-4 border-b border-slate-50 flex justify-between items-start bg-gradient-to-br from-white to-slate-50 print:bg-none print:border-b-2 print:border-slate-800">
                        <div>
                          <h3 className="text-lg font-bold text-slate-700 flex items-center gap-2 print:text-2xl print:text-black">
                            <span className="text-xl print:hidden">📋</span> {currentViewFormula.name}
                          </h3>
                          <p className="text-xs text-slate-400 mt-1 print:text-slate-600">{currentViewFormula.date} • Margen: {currentViewFormula.margin || 100}%</p>
                        </div>
                        
                        {/* Botones de acción - OCULTOS AL IMPRIMIR */}
                        <div className="text-right flex gap-1 print:hidden">
                           <button 
                             onClick={() => handleWhatsApp(currentViewFormula)} 
                             className="bg-green-100 text-green-600 hover:bg-green-200 p-2 rounded-full transition-colors"
                             title="Enviar por WhatsApp"
                           >
                             <MessageCircle size={20} />
                           </button>
                           <button 
                             onClick={handlePDF} 
                             className="bg-slate-100 text-slate-600 hover:bg-slate-200 p-2 rounded-full transition-colors"
                             title="Guardar como PDF"
                           >
                             <FileText size={20} />
                           </button>
                        </div>
                      </div>
                      
                      <div className="p-4">
                        <div className="mb-4 space-y-2">
                           <p className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1 print:text-slate-600">
                             <PieChart size={10} className="print:hidden" /> Análisis de Costos
                           </p>
                           {currentViewFormula.ingredients.map((ing, i) => {
                             const percentage = (ing.cost / currentViewFormula.totalCost) * 100;
                             return (
                               <div key={i} className="relative pt-1 break-inside-avoid">
                                  <div className="flex justify-between text-xs mb-1 print:text-sm">
                                    <span className="font-medium text-slate-600 print:text-black">{ing.name} <span className="text-slate-400 print:text-slate-600">({ing.quantity}{ing.unit.substr(0,1)})</span></span>
                                    <span className="text-slate-500 print:text-black">${ing.cost.toFixed(2)}</span>
                                  </div>
                                  <div className="overflow-hidden h-1.5 text-xs flex rounded bg-slate-100 print:border print:border-slate-200">
                                    <div style={{ width: `${percentage}%` }} className="shadow-none flex flex-col text-center whitespace-nowrap text-white justify-center bg-slate-400 transition-all duration-500 print:bg-slate-600"></div>
                                  </div>
                               </div>
                             )
                           })}
                        </div>

                        <div className="bg-green-50 rounded-xl p-3 border border-green-100 flex justify-between items-center mb-3 print:bg-transparent print:border-2 print:border-slate-800">
                          <div>
                            <p className="text-[10px] font-bold text-green-600 uppercase tracking-wide flex items-center gap-1 print:text-slate-800">
                              <DollarSign size={10} className="print:hidden" /> Precio Venta
                            </p>
                            <p className="text-xs text-green-500 print:text-slate-600">Costo Lote: ${currentViewFormula.totalCost.toFixed(2)}</p>
                          </div>
                          <p className="text-2xl font-bold text-green-500 print:text-black">
                            ${(currentViewFormula.totalCost * (1 + (currentViewFormula.margin || 100) / 100)).toFixed(2)}
                          </p>
                        </div>
                        
                        <div className="flex justify-between pt-2 border-t border-slate-50 print:hidden">
                           <button onClick={() => handleDeleteFormula(currentViewFormula.id)} className="text-xs text-red-400 hover:text-red-500 flex items-center gap-1 font-medium px-2 py-1 rounded hover:bg-red-50">
                             <Trash2 size={12} /> Eliminar
                           </button>
                           <button onClick={() => handleCopy(currentViewFormula)} className="text-xs text-sky-500 hover:text-sky-600 flex items-center gap-1 font-medium px-2 py-1 rounded hover:bg-sky-50">
                             <Copy size={12} /> Copiar Texto
                           </button>
                        </div>
                        
                        {/* Footer solo para PDF */}
                        <div className="hidden print:block text-center mt-8 text-[10px] text-slate-400">
                            Generado por Formulador Haz tu Negocio
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-8 text-slate-300">
                      <p>Selecciona una fórmula arriba para ver los detalles</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

        </main>

        <nav className="bg-white border-t border-slate-100 flex justify-around p-2 pb-4 safe-area-bottom print:hidden">
          <button onClick={() => setActiveTab(0)} className={`flex flex-col items-center gap-1 p-2 rounded-xl w-20 ${activeTab === 0 ? 'bg-slate-100' : 'hover:bg-slate-50'}`}>
            <span className={`text-2xl transition-transform ${activeTab === 0 ? 'scale-110' : 'grayscale opacity-60'}`}>📦</span>
            <span className={`text-[10px] font-medium ${activeTab === 0 ? 'text-slate-600' : 'text-slate-400'}`}>Insumos</span>
          </button>
          <button onClick={() => setActiveTab(1)} className={`flex flex-col items-center gap-1 p-2 rounded-xl w-20 ${activeTab === 1 ? 'bg-slate-100' : 'hover:bg-slate-50'}`}>
            <span className={`text-2xl transition-transform ${activeTab === 1 ? 'scale-110' : 'grayscale opacity-60'}`}>🧪</span>
            <span className={`text-[10px] font-medium ${activeTab === 1 ? 'text-slate-600' : 'text-slate-400'}`}>Formular</span>
          </button>
          <button onClick={() => setActiveTab(2)} className={`flex flex-col items-center gap-1 p-2 rounded-xl w-20 ${activeTab === 2 ? 'bg-slate-100' : 'hover:bg-slate-50'}`}>
            <span className={`text-2xl transition-transform ${activeTab === 2 ? 'scale-110' : 'grayscale opacity-60'}`}>📋</span>
            <span className={`text-[10px] font-medium ${activeTab === 2 ? 'text-slate-600' : 'text-slate-400'}`}>Fórmulas</span>
          </button>
        </nav>

      </div>
      
      <style>{`
        @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes slideIn { from { opacity: 0; transform: translateX(-10px); } to { opacity: 1; transform: translateX(0); } }
        .animate-fadeIn { animation: fadeIn 0.4s ease-out forwards; }
        .animate-slideIn { animation: slideIn 0.3s ease-out forwards; }
        .scrollbar-hide::-webkit-scrollbar { display: none; }
        .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
        
        /* Estilos específicos para impresión (PDF) */
        @media print {
          body * {
            visibility: hidden;
          }
          /* Mostrar solo el contenedor principal de la App para evitar fondos extraños */
          #root, #root > div {
            background: white !important;
            height: auto !important;
            overflow: visible !important;
          }
          /* Mostrar el contenido de la fórmula seleccionada */
          .printable-content, .printable-content * {
            visibility: visible;
          }
          .printable-content {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            margin: 0;
            padding: 0;
            box-shadow: none !important;
            border: none !important;
          }
          /* Ocultar cualquier elemento con la clase no-print (o botones específicos) */
          button, nav, header, select, input {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
}