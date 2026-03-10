import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Search, 
  Lock, 
  Unlock, 
  Shield, 
  ChevronDown, 
  ChevronUp, 
  X, 
  Plus, 
  FileText, 
  User, 
  Mail, 
  Phone, 
  MapPin, 
  Briefcase, 
  Calendar, 
  CheckCircle2, 
  AlertCircle, 
  Clock,
  Send,
  MessageSquare,
  LogOut,
  LogIn,
  Trash2,
  Edit2,
  UserPlus
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  collection, 
  onSnapshot, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  query, 
  where, 
  getDocs,
  getDocFromServer
} from 'firebase/firestore';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { db, auth, loginWithGoogle, logout } from './firebase';
import { Staff, StaffDocument, ShareCode } from './types';
import { PROP_COLORS, INITIAL_STAFF } from './constants';
import { GoogleGenAI } from "@google/genai";
import Markdown from 'react-markdown';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const CORRECT_PIN = '1234';
const WARN_DAYS = 30;

// --- Components ---

const ChatBot = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<{ role: 'user' | 'model'; text: string }[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', text: userMessage }]);
    setIsLoading(true);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
      const response = await ai.models.generateContent({
        model: "gemini-3.1-pro-preview",
        contents: [...messages, { role: 'user', text: userMessage }].map(m => ({
          role: m.role,
          parts: [{ text: m.text }]
        })),
        config: {
          systemInstruction: "You are a helpful assistant for the Portsmouth Inns Group Staff Portal. You help managers with staff information, compliance questions, and general portal usage. Be professional, concise, and helpful."
        }
      });

      const aiText = response.text || "I'm sorry, I couldn't process that.";
      setMessages(prev => [...prev, { role: 'model', text: aiText }]);
    } catch (error) {
      console.error("Chat error:", error);
      setMessages(prev => [...prev, { role: 'model', text: "Sorry, I encountered an error. Please try again." }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-[1000]">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="mb-4 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col h-[500px]"
          >
            <div className="bg-[#1a2744] p-4 flex items-center justify-between border-b border-[#c9973a]">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-[#c9973a] flex items-center justify-center">
                  <MessageSquare className="w-4 h-4 text-[#1a2744]" />
                </div>
                <div>
                  <h3 className="text-white font-bold text-sm">Staff Assistant</h3>
                  <p className="text-[#c9973a] text-[10px] uppercase tracking-widest">AI Powered</p>
                </div>
              </div>
              <button onClick={() => setIsOpen(false)} className="text-white/60 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50">
              {messages.length === 0 && (
                <div className="text-center py-8">
                  <p className="text-slate-400 text-sm">How can I help you today?</p>
                </div>
              )}
              {messages.map((m, i) => (
                <div key={i} className={cn("flex", m.role === 'user' ? "justify-end" : "justify-start")}>
                  <div className={cn(
                    "max-w-[85%] p-3 rounded-2xl text-sm",
                    m.role === 'user' 
                      ? "bg-[#1a2744] text-white rounded-tr-none" 
                      : "bg-white border border-slate-200 text-slate-700 rounded-tl-none shadow-sm"
                  )}>
                    <div className="prose prose-sm max-w-none">
                      <Markdown>{m.text}</Markdown>
                    </div>
                  </div>
                </div>
              ))}
              {isLoading && (
                <div className="flex justify-start">
                  <div className="bg-white border border-slate-200 p-3 rounded-2xl rounded-tl-none shadow-sm">
                    <div className="flex gap-1">
                      <div className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-bounce" />
                      <div className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-bounce [animation-delay:0.2s]" />
                      <div className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-bounce [animation-delay:0.4s]" />
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="p-4 border-t border-slate-100 bg-white">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                  placeholder="Ask a question..."
                  className="flex-1 bg-slate-100 border-none rounded-xl px-4 py-2 text-sm focus:ring-2 focus:ring-[#c9973a] outline-none"
                />
                <button
                  onClick={handleSend}
                  disabled={isLoading}
                  className="bg-[#1a2744] text-white p-2 rounded-xl hover:bg-[#243055] transition-colors disabled:opacity-50"
                >
                  <Send className="w-5 h-5" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-14 h-14 bg-[#1a2744] text-white rounded-full shadow-xl flex items-center justify-center hover:scale-105 active:scale-95 transition-all border-2 border-[#c9973a]"
      >
        <MessageSquare className="w-6 h-6" />
      </button>
    </div>
  );
};

export default function App() {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [staff, setStaff] = useState<Staff[]>([]);
  const [documents, setDocuments] = useState<StaffDocument[]>([]);
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [showPinOverlay, setShowPinOverlay] = useState(false);
  const [pinBuffer, setPinBuffer] = useState('');
  const [pinError, setPinError] = useState('');
  const [selectedStaffId, setSelectedStaffId] = useState<string | null>(null);
  const [currentTab, setCurrentTab] = useState('profile');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterProp, setFilterProp] = useState('all');
  const [sortMode, setSortMode] = useState<'name' | 'property'>('name');
  const [openDropdowns, setOpenDropdowns] = useState<Record<string, boolean>>({});
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState<Partial<Staff>>({});

  // Auth Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setIsAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  // Firestore Listeners
  useEffect(() => {
    if (!user) return;

    const staffUnsubscribe = onSnapshot(collection(db, 'staff'), (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Staff));
      setStaff(data);
    });

    const docsUnsubscribe = onSnapshot(collection(db, 'documents'), (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as StaffDocument));
      setDocuments(data);
    });

    return () => {
      staffUnsubscribe();
      docsUnsubscribe();
    };
  }, [user]);

  // Seed Initial Data if empty
  useEffect(() => {
    const seedData = async () => {
      if (!isAuthReady || !user) return;
      
      const q = query(collection(db, 'staff'));
      const snapshot = await getDocs(q);
      
      if (snapshot.empty) {
        console.log("Seeding initial staff data...");
        for (const s of INITIAL_STAFF) {
          const { id, ...rest } = s;
          await addDoc(collection(db, 'staff'), rest);
        }
      }
    };
    seedData();
  }, [isAuthReady, user]);

  // Derived State
  const filteredStaff = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return staff
      .filter(s => (filterProp === 'all' || s.property === filterProp) && 
                   (!q || s.name.toLowerCase().includes(q) || 
                          s.department.toLowerCase().includes(q) || 
                          s.role.toLowerCase().includes(q)))
      .sort((a, b) => sortMode === 'name' ? a.name.localeCompare(b.name) : a.property.localeCompare(b.property));
  }, [staff, searchQuery, filterProp, sortMode]);

  const selectedStaff = useMemo(() => {
    if (selectedStaffId === 'new') return editForm as Staff;
    return staff.find(s => s.id === selectedStaffId);
  }, [staff, selectedStaffId, editForm]);
  const staffDocs = useMemo(() => documents.filter(d => d.staffId === selectedStaffId), [documents, selectedStaffId]);

  const scAlerts = useMemo(() => {
    return staff.filter(s => {
      if (!s.shareCode?.expires) return false;
      const days = Math.ceil((new Date(s.shareCode.expires).getTime() - new Date().getTime()) / 86400000);
      return days <= WARN_DAYS;
    }).length;
  }, [staff]);

  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | '' } | null>(null);

  const showToast = (message: string, type: 'success' | 'error' | '' = '') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  // Handlers
  const handleSaveSc = async (id: string, code: string, expires: string) => {
    const s = staff.find(x => x.id === id);
    if (!s || !code || !expires) {
      showToast("Please enter both code and expiry.", "error");
      return;
    }

    const history = s.shareCodeHistory || [];
    if (s.shareCode?.code) {
      history.unshift({
        code: s.shareCode.code,
        issued: s.shareCode.issued,
        expires: s.shareCode.expires
      });
    }

    const newSc: ShareCode = {
      code,
      issued: new Date().toISOString().split('T')[0],
      expires,
      status: 'active'
    };

    await updateDoc(doc(db, 'staff', id), {
      shareCode: newSc,
      shareCodeHistory: history
    });

    showToast("Share code updated", "success");
  };

  const handleSendScEmail = (id: string) => {
    const s = staff.find(x => x.id === id);
    if (!s || !s.shareCode) return;

    const subject = `Share Code Reminder: ${s.name} (${s.employeeId})`;
    const body = `Dear Accounts Team,\n\nThe share code for ${s.name} is ${s.shareCode.status.toUpperCase()}.\nCode: ${isUnlocked ? s.shareCode.code : '[RESTRICTED]'}\nExpires: ${s.shareCode.expires}\n\nPlease ask staff to renew via gov.uk/prove-right-to-work.\n\nSent from Portsmouth HR Portal.`;
    
    window.open(`mailto:accounts@acornlodgecare.co.uk?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`, '_blank');
    showToast("Opened in Email Client", "success");
  };

  const handleSaveStaff = async () => {
    if (!editForm.name || !editForm.role || !editForm.property) {
      showToast("Name, Role, and Property are required.", "error");
      return;
    }

    try {
      const dataToSave = { ...editForm };
      // Ensure arrays are initialized if they don't exist
      if (!dataToSave.compliance) dataToSave.compliance = [];
      if (!dataToSave.training) dataToSave.training = [];
      if (!dataToSave.skills) dataToSave.skills = [];
      if (!dataToSave.proofIds) dataToSave.proofIds = [];

      if (selectedStaffId && selectedStaffId !== 'new') {
        await updateDoc(doc(db, 'staff', selectedStaffId), dataToSave);
        showToast("Staff record updated", "success");
      } else {
        const docRef = await addDoc(collection(db, 'staff'), {
          ...dataToSave,
          status: dataToSave.status || 'active',
          joinDate: dataToSave.joinDate || new Date().toLocaleDateString('en-GB'),
        });
        showToast("New staff member added", "success");
        setSelectedStaffId(docRef.id);
      }
      setIsEditing(false);
    } catch (error) {
      console.error("Error saving staff:", error);
      showToast("Failed to save staff record", "error");
    }
  };

  const handleDeleteStaff = async (id: string) => {
    if (!window.confirm("Are you sure you want to remove this staff member? This action cannot be undone.")) return;
    
    try {
      await deleteDoc(doc(db, 'staff', id));
      showToast("Staff member removed", "success");
      setSelectedStaffId(null);
    } catch (error) {
      console.error("Error deleting staff:", error);
      showToast("Failed to remove staff member", "error");
    }
  };

  const startEditing = (s?: Staff) => {
    if (s) {
      setEditForm({ ...s });
      setSelectedStaffId(s.id);
    } else {
      setEditForm({
        name: '',
        role: '',
        department: '',
        property: filterProp !== 'all' ? filterProp : 'Inn by the Sea',
        employeeId: '',
        email: '',
        phone: '',
        photo: 'https://i.pravatar.cc/400?img=' + Math.floor(Math.random() * 70),
        bio: '',
        skills: [],
        status: 'active',
        dob: '',
        address: '',
        location: '',
        manager: '',
        niNumber: '',
        emergencyPhone: '',
        emergencyRelation: '',
        rightToWork: '',
        shareCode: {
          code: '',
          status: 'active',
          issued: new Date().toLocaleDateString('en-GB'),
          expires: ''
        }
      });
      setSelectedStaffId('new');
    }
    setIsEditing(true);
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      setEditForm(prev => ({ ...prev, photo: dataUrl }));
      showToast("Photo uploaded successfully", "success");
    };
    reader.readAsDataURL(file);
  };

  const handlePinInput = (n: string) => {
    if (pinBuffer.length >= 4) return;
    const newBuffer = pinBuffer + n;
    setPinBuffer(newBuffer);
    setPinError('');

    if (newBuffer.length === 4) {
      setTimeout(() => {
        if (newBuffer === CORRECT_PIN) {
          setIsUnlocked(true);
          setShowPinOverlay(false);
          setPinBuffer('');
        } else {
          setPinError('Incorrect PIN');
          setPinBuffer('');
        }
      }, 150);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, category: StaffDocument['category']) => {
    if (!selectedStaffId || !e.target.files) return;

    for (const file of Array.from(e.target.files)) {
      const reader = new FileReader();
      reader.onload = async (event) => {
        const dataUrl = event.target?.result as string;
        await addDoc(collection(db, 'documents'), {
          staffId: selectedStaffId,
          category,
          name: file.name,
          size: file.size,
          type: file.type,
          data: dataUrl,
          date: new Date().toLocaleDateString('en-GB')
        });
      };
      reader.readAsDataURL(file);
    }
    e.target.value = '';
  };

  const deleteDocHandler = async (id: string) => {
    await deleteDoc(doc(db, 'documents', id));
  };

  const toggleDropdown = (id: string) => {
    setOpenDropdowns(prev => ({ ...prev, [id]: !prev[id] }));
  };

  if (!isAuthReady) return null;

  if (!user) {
    return (
      <div className="min-h-screen bg-[#faf7f2] text-[#1a2744] font-sans selection:bg-[#c9973a]/30">
        {/* Landing Nav */}
        <nav className="fixed top-0 w-full z-[500] bg-white/80 backdrop-blur-md border-b border-[#e8ddd0] px-7 py-4">
          <div className="max-w-[1300px] mx-auto flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Shield className="w-8 h-8 text-[#c9973a]" />
              <span className="font-serif text-xl font-bold tracking-tight">Portsmouth Inns Group</span>
            </div>
            <div className="hidden md:flex items-center gap-8 text-[11px] font-bold uppercase tracking-[2px] text-[#8892a4]">
              <a href="#about" className="hover:text-[#c9973a] transition-colors">About</a>
              <a href="#properties" className="hover:text-[#c9973a] transition-colors">Properties</a>
              <a href="#careers" className="hover:text-[#c9973a] transition-colors">Careers</a>
              <button 
                onClick={() => loginWithGoogle()}
                className="bg-[#1a2744] text-white px-5 py-2.5 rounded-sm hover:bg-[#243055] transition-all"
              >
                Manager Login
              </button>
            </div>
          </div>
        </nav>

        {/* Hero Section */}
        <section className="relative h-screen flex items-center justify-center overflow-hidden pt-20">
          <div className="absolute inset-0 z-0">
            <img 
              src="https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&q=80&w=2000" 
              alt="Luxury Hotel" 
              className="w-full h-full object-cover brightness-[0.4]"
            />
          </div>
          <div className="relative z-10 text-center px-6 max-w-4xl">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
            >
              <div className="inline-flex items-center gap-2 bg-[#c9973a]/20 border border-[#c9973a]/40 text-[#e8b45a] text-[10px] tracking-[4px] uppercase px-5 py-2 mb-8 font-bold backdrop-blur-sm">
                Established 1994 &nbsp;·&nbsp; Portsmouth, UK
              </div>
              <h1 className="font-serif text-5xl md:text-8xl font-bold text-white leading-[1.05] mb-8">
                Excellence in <br />
                <em className="italic text-[#e8b45a] not-italic">Hospitality</em>
              </h1>
              <p className="text-white/70 text-lg md:text-xl font-light mb-12 max-w-2xl mx-auto leading-relaxed">
                Managing a collection of Portsmouth's most distinguished inns and boutique hotels with a commitment to heritage and service.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-5">
                <button 
                  onClick={() => loginWithGoogle()}
                  className="w-full sm:w-auto bg-[#c9973a] text-[#0f1a30] px-10 py-4.5 font-bold text-[13px] tracking-[2px] uppercase hover:bg-[#e8b45a] transition-all shadow-xl"
                >
                  Access Staff Portal
                </button>
                <a 
                  href="#properties"
                  className="w-full sm:w-auto border border-white/30 text-white px-10 py-4.5 font-bold text-[13px] tracking-[2px] uppercase hover:bg-white/10 transition-all backdrop-blur-sm"
                >
                  Explore Properties
                </a>
              </div>
            </motion.div>
          </div>
          <div className="absolute bottom-10 left-1/2 -translate-x-1/2 animate-bounce text-white/40">
            <ChevronDown className="w-6 h-6" />
          </div>
        </section>

        {/* Properties Section */}
        <section id="properties" className="py-24 px-7 bg-white">
          <div className="max-w-[1300px] mx-auto">
            <div className="flex flex-col md:flex-row md:items-end justify-between mb-16 gap-6">
              <div className="max-w-xl">
                <div className="text-[11px] tracking-[3px] uppercase text-[#c9973a] font-bold mb-4">Our Portfolio</div>
                <h2 className="font-serif text-4xl md:text-5xl font-bold text-[#1a2744]">Distinguished Properties</h2>
              </div>
              <p className="text-[#8892a4] text-sm max-w-md leading-relaxed">
                From historic seaside inns to modern boutique experiences, each property in the Portsmouth Inns Group offers a unique window into local culture.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {[
                { 
                  name: 'Inn by the Sea', 
                  img: 'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&q=80&w=800',
                  desc: 'Our flagship coastal retreat featuring panoramic Solent views.'
                },
                { 
                  name: 'The Portsmouth Arms', 
                  img: 'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&q=80&w=800',
                  desc: 'A historic coaching inn restored to its former Victorian glory.'
                },
                { 
                  name: 'Southsea Boutique', 
                  img: 'https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&q=80&w=800',
                  desc: 'Contemporary luxury meets traditional charm in the heart of Southsea.'
                }
              ].map((p, i) => (
                <motion.div 
                  key={p.name}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1 }}
                  className="group cursor-pointer"
                >
                  <div className="relative h-[450px] overflow-hidden mb-6">
                    <img src={p.img} alt={p.name} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
                    <div className="absolute inset-0 bg-black/20 group-hover:bg-black/0 transition-all" />
                  </div>
                  <h3 className="font-serif text-2xl font-bold text-[#1a2744] mb-2">{p.name}</h3>
                  <p className="text-[#8892a4] text-sm leading-relaxed">{p.desc}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Values Section */}
        <section className="py-24 px-7 bg-[#0f1a30] text-white">
          <div className="max-w-[1300px] mx-auto grid grid-cols-1 lg:grid-cols-2 gap-20 items-center">
            <div className="relative">
              <img 
                src="https://images.unsplash.com/photo-1551882547-ff43c63e8c24?auto=format&fit=crop&q=80&w=1000" 
                alt="Service" 
                className="w-full h-[600px] object-cover rounded-sm"
              />
              <div className="absolute -bottom-10 -right-10 hidden lg:block w-64 h-64 bg-[#c9973a] p-10 flex flex-col justify-center">
                <div className="font-serif text-5xl font-bold mb-2">30+</div>
                <div className="text-[10px] tracking-[2px] uppercase font-bold opacity-80">Years of Excellence</div>
              </div>
            </div>
            <div>
              <div className="text-[11px] tracking-[3px] uppercase text-[#c9973a] font-bold mb-6">Our Philosophy</div>
              <h2 className="font-serif text-4xl md:text-5xl font-bold mb-8 leading-tight">Heritage, Service, and Community</h2>
              <p className="text-white/60 text-lg font-light mb-10 leading-relaxed">
                At Portsmouth Inns Group, we believe that true hospitality is an art form. We are dedicated to preserving the architectural heritage of our properties while delivering world-class service to every guest.
              </p>
              <div className="space-y-8">
                {[
                  { title: 'Authenticity', desc: 'Preserving the unique character of every historic location.' },
                  { title: 'Dedication', desc: 'Going above and beyond for our guests and our staff.' },
                  { title: 'Community', desc: 'Supporting local Portsmouth suppliers and artisans.' }
                ].map(v => (
                  <div key={v.title} className="flex gap-6">
                    <div className="w-12 h-12 rounded-full border border-[#c9973a]/30 flex items-center justify-center flex-shrink-0">
                      <div className="w-2 h-2 rounded-full bg-[#c9973a]" />
                    </div>
                    <div>
                      <h4 className="font-bold text-lg mb-1">{v.title}</h4>
                      <p className="text-white/40 text-sm leading-relaxed">{v.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="bg-white border-t border-[#e8ddd0] py-20 px-7">
          <div className="max-w-[1300px] mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-20">
              <div className="col-span-1 md:col-span-2">
                <div className="flex items-center gap-3 mb-6">
                  <Shield className="w-8 h-8 text-[#c9973a]" />
                  <span className="font-serif text-2xl font-bold tracking-tight">Portsmouth Inns Group</span>
                </div>
                <p className="text-[#8892a4] text-sm max-w-md leading-relaxed mb-8">
                  The leading hospitality management group in the South Coast, dedicated to excellence in service and property restoration.
                </p>
                <div className="flex gap-4">
                  {['Instagram', 'LinkedIn', 'Twitter'].map(s => (
                    <a key={s} href="#" className="text-[10px] tracking-[2px] uppercase font-bold text-[#1a2744] hover:text-[#c9973a] transition-colors">{s}</a>
                  ))}
                </div>
              </div>
              <div>
                <h5 className="font-bold text-sm mb-6 uppercase tracking-wider">Quick Links</h5>
                <ul className="space-y-4 text-sm text-[#8892a4]">
                  <li><a href="#" className="hover:text-[#c9973a] transition-colors">Our Properties</a></li>
                  <li><a href="#" className="hover:text-[#c9973a] transition-colors">Careers</a></li>
                  <li><a href="#" className="hover:text-[#c9973a] transition-colors">Sustainability</a></li>
                  <li><a href="#" className="hover:text-[#c9973a] transition-colors">Contact Us</a></li>
                </ul>
              </div>
              <div>
                <h5 className="font-bold text-sm mb-6 uppercase tracking-wider">Manager Access</h5>
                <p className="text-[#8892a4] text-xs leading-relaxed mb-6">
                  Authorized personnel only. Access the internal staff directory and compliance portal.
                </p>
                <button 
                  onClick={() => loginWithGoogle()}
                  className="bg-[#1a2744] text-white px-6 py-3 text-[11px] font-bold uppercase tracking-[2px] hover:bg-[#243055] transition-all"
                >
                  Portal Login
                </button>
              </div>
            </div>
            <div className="pt-10 border-t border-[#e8ddd0] flex flex-col md:flex-row justify-between items-center gap-6 text-[10px] tracking-[1px] uppercase text-[#8892a4] font-bold">
              <div>© 2026 Portsmouth Inns Group. All Rights Reserved.</div>
              <div className="flex gap-8">
                <a href="#" className="hover:text-[#1a2744]">Privacy Policy</a>
                <a href="#" className="hover:text-[#1a2744]">Terms of Service</a>
                <a href="#" className="hover:text-[#1a2744]">Cookie Policy</a>
              </div>
            </div>
          </div>
        </footer>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#faf7f2] text-[#1a2744] font-sans">
      {/* Header */}
      <header className="bg-[#0f1a30] sticky top-0 z-[200] border-b-2 border-[#c9973a]">
        <div className="bg-[#1a2744] py-2 text-center text-[11px] tracking-[2.5px] uppercase text-[#e8b45a] font-bold">
          Portsmouth Inns Group &nbsp;·&nbsp; Internal Staff Portal &nbsp;·&nbsp; Portsmouth
        </div>
        <div className="max-w-[1300px] mx-auto px-7 py-3.5 flex items-center gap-5">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-full border border-[#c9973a] bg-[#1a2744] flex items-center justify-center">
              <Shield className="w-6 h-6 text-[#c9973a]" />
            </div>
            <div>
              <div className="font-serif text-[19px] font-bold text-white leading-none">Portsmouth Inns Group</div>
              <div className="text-[10px] tracking-[3px] uppercase text-[#c9973a] font-normal mt-1">Staff Directory & Records</div>
            </div>
          </div>
          <div className="ml-auto flex items-center">
            <div className="hidden md:flex">
              <div className="text-center px-5 border-l border-white/10">
                <div className="font-serif text-[22px] text-[#e8b45a] font-semibold leading-none">{staff.length}</div>
                <div className="text-[9px] tracking-[1.5px] uppercase text-white/45 mt-0.5">Total Staff</div>
              </div>
              <div className="text-center px-5 border-l border-white/10">
                <div className="font-serif text-[22px] text-[#e8b45a] font-semibold leading-none">
                  {staff.filter(s => s.status === 'active').length}
                </div>
                <div className="text-[9px] tracking-[1.5px] uppercase text-white/45 mt-0.5">On Duty</div>
              </div>
            </div>
            <button 
              onClick={() => logout()}
              className="ml-6 p-2 text-white/60 hover:text-white transition-colors"
              title="Logout"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Security Banner */}
      <div className="bg-gradient-to-r from-[#1a2744] to-[#0f1a30] border-b border-[#c9973a]/30 py-2.5 px-7 flex items-center justify-center gap-3 text-xs text-white/60 tracking-wider">
        <Lock className="w-3.5 h-3.5 text-[#c9973a]" />
        <span>Sensitive data is protected.</span>
        <div className={cn(
          "flex items-center gap-1.5 font-bold text-[11px] uppercase tracking-[2px]",
          isUnlocked ? "text-emerald-500" : "text-rose-500"
        )}>
          {isUnlocked ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
          {isUnlocked ? 'Unlocked' : 'Locked'}
        </div>
        <button 
          onClick={() => isUnlocked ? setIsUnlocked(false) : setShowPinOverlay(true)}
          className="ml-5 bg-[#c9973a]/15 border border-[#c9973a]/40 text-[#e8b45a] font-bold text-[11px] tracking-[2px] uppercase px-4 py-1.5 hover:bg-[#c9973a]/30 transition-all"
        >
          {isUnlocked ? '🔒 Lock View' : '🔐 Unlock Secure View'}
        </button>
      </div>

      {/* Alerts */}
      {scAlerts > 0 && (
        <div className="bg-amber-500/10 border-b border-amber-500/25 py-2.5 px-7 flex items-center gap-3 text-xs text-amber-600">
          <AlertCircle className="w-4 h-4" />
          <span>{scAlerts} Share Codes Expired/Expiring —</span>
          <span className="bg-amber-500 text-[#0f1a30] text-[10px] font-bold px-2 py-0.5 tracking-wider rounded-sm">
            {scAlerts}
          </span>
        </div>
      )}

      {/* Hero */}
      <section className="bg-[#1a2744] relative overflow-hidden py-16 px-7 text-center">
        <div className="absolute inset-0 pointer-events-none opacity-5 select-none flex items-center justify-center font-serif text-[12vw] font-bold text-white tracking-[10px] whitespace-nowrap">
          PORTSMOUTH
        </div>
        <div className="relative z-10">
          <div className="inline-flex items-center gap-2 bg-[#c9973a]/15 border border-[#c9973a]/40 text-[#e8b45a] text-[10px] tracking-[3px] uppercase px-4.5 py-1.5 mb-7 font-bold">
            Portsmouth Inns Group
          </div>
          <h1 className="font-serif text-4xl sm:text-6xl font-bold text-white leading-[1.1] mb-4">
            Our <em className="italic text-[#e8b45a] not-italic">Dedicated</em><br />Team of Staff
          </h1>
          <div className="max-w-[600px] mx-auto mt-8">
            <div className="bg-white/10 border border-white/20 flex items-center gap-3 px-5 py-3 focus-within:border-[#c9973a] focus-within:bg-white/15 transition-all">
              <Search className="w-5 h-5 text-white/40" />
              <input 
                type="text" 
                placeholder="Search by name, role, department..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="flex-1 bg-transparent border-none outline-none text-white placeholder:text-white/35 text-base font-light"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Filters */}
      <div className="bg-white border-b border-[#e8ddd0] sticky top-[124px] z-[150] shadow-md">
        <div className="max-w-[1300px] mx-auto px-7 flex items-stretch overflow-x-auto no-scrollbar">
          <div className="text-[10px] tracking-[2px] uppercase text-[#8892a4] flex items-center pr-5 border-r border-[#e8ddd0] mr-1 font-bold whitespace-nowrap">
            Property
          </div>
          {['all', ...Object.keys(PROP_COLORS)].map(prop => (
            <button
              key={prop}
              onClick={() => setFilterProp(prop)}
              className={cn(
                "relative px-5 py-4.5 text-[13px] font-bold transition-all whitespace-nowrap",
                filterProp === prop ? "text-[#1a2744]" : "text-[#8892a4] hover:text-[#1a2744]"
              )}
            >
              {prop === 'all' ? 'All Properties' : (
                <span className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full" style={{ background: PROP_COLORS[prop] }} />
                  {prop}
                </span>
              )}
              {filterProp === prop && (
                <motion.div layoutId="filter-underline" className="absolute bottom-0 left-0 right-0 h-[3px] bg-[#c9973a]" />
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-[1300px] mx-auto px-7 py-10 pb-20">
        <div className="flex items-center justify-between mb-7">
          <div className="text-[13px] text-[#4a5068]">
            Showing <strong className="text-[#1a2744] font-bold">{filteredStaff.length}</strong> staff
          </div>
          <div className="flex items-center gap-4">
            <button 
              onClick={() => startEditing()}
              className="bg-[#c9973a] text-[#0f1a30] px-4 py-2 text-[11px] font-bold tracking-[1.5px] uppercase flex items-center gap-2 hover:bg-[#e8b45a] transition-all shadow-md"
            >
              <UserPlus className="w-4 h-4" />
              Add Staff
            </button>
            <div className="flex items-center gap-2 text-[12px] text-[#8892a4] uppercase">
              <span>Sort:</span>
              <button 
                onClick={() => setSortMode('name')}
                className={cn(
                  "px-3.5 py-1.5 border border-[#e8ddd0] text-[11px] font-bold transition-all",
                  sortMode === 'name' ? "bg-[#1a2744] text-white border-[#1a2744]" : "text-[#4a5068] hover:bg-slate-100"
                )}
              >
                Name
              </button>
              <button 
                onClick={() => setSortMode('property')}
                className={cn(
                  "px-3.5 py-1.5 border border-[#e8ddd0] text-[11px] font-bold transition-all",
                  sortMode === 'property' ? "bg-[#1a2744] text-white border-[#1a2744]" : "text-[#4a5068] hover:bg-slate-100"
                )}
              >
                Property
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          <AnimatePresence mode="popLayout">
            {filteredStaff.map((s) => (
              <motion.div
                key={s.id}
                layout
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                onClick={() => setSelectedStaffId(s.id)}
                className="bg-white border border-[#e8ddd0] cursor-pointer group hover:-translate-y-1.5 transition-all hover:shadow-2xl hover:border-transparent overflow-hidden"
              >
                <div className="h-1 w-full" style={{ background: PROP_COLORS[s.property] }} />
                <div className="relative h-[190px] bg-[#f5efe6] overflow-hidden">
                  <img src={s.photo} alt={s.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  <div className="absolute bottom-2.5 left-2.5 bg-[#1a2744]/90 text-[#e8b45a] text-[9px] tracking-[1.5px] uppercase px-2.5 py-1 font-bold backdrop-blur-sm border-l-2" style={{ borderLeftColor: PROP_COLORS[s.property] }}>
                    {s.property}
                  </div>
                  <div className="absolute top-2.5 right-2.5 flex items-center gap-1 bg-white/90 text-[9px] tracking-[1px] uppercase px-2 py-1 font-bold">
                    <div className="w-1.5 h-1.5 rounded-full" style={{ background: s.status === 'active' ? '#4a9e6b' : s.status === 'leave' ? '#c9973a' : '#9aa0b0' }} />
                    <span style={{ color: s.status === 'active' ? '#4a9e6b' : s.status === 'leave' ? '#c9973a' : '#9aa0b0' }}>
                      {s.status === 'active' ? 'On Duty' : s.status === 'leave' ? 'On Leave' : 'Inactive'}
                    </span>
                  </div>
                </div>
                <div className="p-5">
                  <div className="text-[10px] tracking-[2px] uppercase text-[#4a8fa8] font-bold mb-1">{s.department}</div>
                  <div className="font-serif text-xl font-bold text-[#1a2744] mb-1">{s.name}</div>
                  <div className="text-xs text-[#8892a4] font-light mb-4">{s.role}</div>
                  <div className="border-t border-[#e8ddd0] pt-3 flex items-center justify-between">
                    <div className="text-[11px] text-[#8892a4] flex items-center gap-1.5">
                      <Mail className="w-3 h-3 text-[#c9973a]" />
                      {s.email}
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </main>

      {/* Staff Modal */}
      <AnimatePresence>
        {selectedStaffId && selectedStaff && (
          <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4 sm:p-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedStaffId(null)}
              className="absolute inset-0 bg-[#0f1a30]/75 backdrop-blur-md"
            />
            <motion.div
              initial={{ opacity: 0, y: 24, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 24, scale: 0.98 }}
              className="relative w-full max-w-[980px] max-h-[92vh] bg-[#faf7f2] shadow-2xl overflow-hidden flex flex-col"
            >
              <div className="h-1.5 w-full" style={{ background: PROP_COLORS[selectedStaff.property] }} />
              <div className="flex flex-col md:flex-row flex-1 overflow-hidden">
                {/* Left Col - Photo */}
                <div className="relative w-full md:w-[280px] bg-[#f5efe6] flex-shrink-0">
                  <img src={isEditing ? editForm.photo : selectedStaff.photo} alt={selectedStaff.name} className="w-full h-full object-cover min-h-[320px]" />
                  {isEditing && (
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                      <label className="cursor-pointer bg-white/20 hover:bg-white/30 backdrop-blur-md border border-white/30 text-white px-4 py-2 text-[10px] font-bold uppercase tracking-[1px] transition-all">
                        <input type="file" className="hidden" accept="image/*" onChange={handlePhotoUpload} />
                        Change Photo
                      </label>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0f1a30]/90 via-transparent to-transparent p-6 flex flex-col justify-end">
                    <div className="text-[9px] tracking-[3px] uppercase text-[#e8b45a] font-bold flex items-center gap-1.5 mb-1">
                      <Shield className="w-3 h-3" />
                      {selectedStaff.property}
                    </div>
                    <div className="font-serif text-2xl font-bold text-white">{selectedStaff.name}</div>
                  </div>
                  <div className="absolute top-3.5 right-3.5 flex items-center gap-2">
                    {!isEditing && selectedStaffId !== 'new' && (
                      <>
                        <button 
                          onClick={() => startEditing(selectedStaff)}
                          className="w-8.5 h-8.5 bg-white/15 border border-white/25 text-white flex items-center justify-center hover:bg-[#c9973a] transition-all"
                          title="Edit Staff"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={() => handleDeleteStaff(selectedStaff.id)}
                          className="w-8.5 h-8.5 bg-white/15 border border-white/25 text-white flex items-center justify-center hover:bg-rose-600 transition-all"
                          title="Delete Staff"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    )}
                    <button 
                      onClick={() => {
                        setSelectedStaffId(null);
                        setIsEditing(false);
                      }}
                      className="w-8.5 h-8.5 bg-white/15 border border-white/25 text-white flex items-center justify-center hover:bg-rose-500/70 transition-all"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                {/* Right Col - Content */}
                <div className="flex-1 bg-white flex flex-col overflow-hidden">
                  <div className="flex border-b border-[#e8ddd0] bg-white overflow-x-auto no-scrollbar">
                    {[
                      { id: 'profile', label: 'Profile' },
                      { id: 'sensitive', label: 'NI & Sensitive' },
                      { id: 'id', label: 'Proof of ID' },
                      { id: 'compliance', label: 'Compliance' },
                      { id: 'payroll', label: 'Payroll & Docs' }
                    ].map(tab => (
                      <button
                        key={tab.id}
                        onClick={() => setCurrentTab(tab.id)}
                        className={cn(
                          "relative px-5.5 py-3.5 text-[12px] font-bold tracking-[1.5px] uppercase transition-all whitespace-nowrap",
                          currentTab === tab.id ? "text-[#1a2744]" : "text-[#8892a4] hover:text-[#1a2744]"
                        )}
                      >
                        {tab.label}
                        {currentTab === tab.id && (
                          <motion.div layoutId="tab-underline" className="absolute bottom-0 left-0 right-0 h-[3px] bg-[#c9973a]" />
                        )}
                      </button>
                    ))}
                  </div>

                  <div className="flex-1 overflow-y-auto p-7 sm:p-8">
                    {/* Profile Tab */}
                    {currentTab === 'profile' && (
                      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                        {isEditing ? (
                          <div className="space-y-6">
                            <div className="grid grid-cols-2 gap-5">
                              <div>
                                <label className="text-[9px] tracking-[1.5px] uppercase text-[#8892a4] font-bold mb-1 block">Full Name</label>
                                <input 
                                  type="text" 
                                  value={editForm.name || ''} 
                                  onChange={e => setEditForm({...editForm, name: e.target.value})}
                                  className="w-full border border-[#e8ddd0] p-2 text-sm outline-none focus:border-[#c9973a]"
                                />
                              </div>
                              <div>
                                <label className="text-[9px] tracking-[1.5px] uppercase text-[#8892a4] font-bold mb-1 block">Role</label>
                                <input 
                                  type="text" 
                                  value={editForm.role || ''} 
                                  onChange={e => setEditForm({...editForm, role: e.target.value})}
                                  className="w-full border border-[#e8ddd0] p-2 text-sm outline-none focus:border-[#c9973a]"
                                />
                              </div>
                              <div>
                                <label className="text-[9px] tracking-[1.5px] uppercase text-[#8892a4] font-bold mb-1 block">Department</label>
                                <input 
                                  type="text" 
                                  value={editForm.department || ''} 
                                  onChange={e => setEditForm({...editForm, department: e.target.value})}
                                  className="w-full border border-[#e8ddd0] p-2 text-sm outline-none focus:border-[#c9973a]"
                                />
                              </div>
                              <div>
                                <label className="text-[9px] tracking-[1.5px] uppercase text-[#8892a4] font-bold mb-1 block">Property</label>
                                <select 
                                  value={editForm.property || ''} 
                                  onChange={e => setEditForm({...editForm, property: e.target.value})}
                                  className="w-full border border-[#e8ddd0] p-2 text-sm outline-none focus:border-[#c9973a] bg-white"
                                >
                                  {Object.keys(PROP_COLORS).map(p => <option key={p} value={p}>{p}</option>)}
                                </select>
                              </div>
                              <div>
                                <label className="text-[9px] tracking-[1.5px] uppercase text-[#8892a4] font-bold mb-1 block">Email</label>
                                <input 
                                  type="email" 
                                  value={editForm.email || ''} 
                                  onChange={e => setEditForm({...editForm, email: e.target.value})}
                                  className="w-full border border-[#e8ddd0] p-2 text-sm outline-none focus:border-[#c9973a]"
                                />
                              </div>
                              <div>
                                <label className="text-[9px] tracking-[1.5px] uppercase text-[#8892a4] font-bold mb-1 block">Phone</label>
                                <input 
                                  type="text" 
                                  value={editForm.phone || ''} 
                                  onChange={e => setEditForm({...editForm, phone: e.target.value})}
                                  className="w-full border border-[#e8ddd0] p-2 text-sm outline-none focus:border-[#c9973a]"
                                />
                              </div>
                              <div>
                                <label className="text-[9px] tracking-[1.5px] uppercase text-[#8892a4] font-bold mb-1 block">Employee ID</label>
                                <input 
                                  type="text" 
                                  value={editForm.employeeId || ''} 
                                  onChange={e => setEditForm({...editForm, employeeId: e.target.value})}
                                  className="w-full border border-[#e8ddd0] p-2 text-sm outline-none focus:border-[#c9973a]"
                                />
                              </div>
                              <div>
                                <label className="text-[9px] tracking-[1.5px] uppercase text-[#8892a4] font-bold mb-1 block">Status</label>
                                <select 
                                  value={editForm.status || 'active'} 
                                  onChange={e => setEditForm({...editForm, status: e.target.value as any})}
                                  className="w-full border border-[#e8ddd0] p-2 text-sm outline-none focus:border-[#c9973a] bg-white"
                                >
                                  <option value="active">On Duty</option>
                                  <option value="leave">On Leave</option>
                                  <option value="inactive">Inactive</option>
                                </select>
                              </div>
                              <div>
                                <label className="text-[9px] tracking-[1.5px] uppercase text-[#8892a4] font-bold mb-1 block">Date of Birth</label>
                                <input 
                                  type="date" 
                                  value={editForm.dob || ''} 
                                  onChange={e => setEditForm({...editForm, dob: e.target.value})}
                                  className="w-full border border-[#e8ddd0] p-2 text-sm outline-none focus:border-[#c9973a]"
                                />
                              </div>
                              <div>
                                <label className="text-[9px] tracking-[1.5px] uppercase text-[#8892a4] font-bold mb-1 block">Location</label>
                                <input 
                                  type="text" 
                                  value={editForm.location || ''} 
                                  onChange={e => setEditForm({...editForm, location: e.target.value})}
                                  className="w-full border border-[#e8ddd0] p-2 text-sm outline-none focus:border-[#c9973a]"
                                />
                              </div>
                              <div>
                                <label className="text-[9px] tracking-[1.5px] uppercase text-[#8892a4] font-bold mb-1 block">Reporting Manager</label>
                                <input 
                                  type="text" 
                                  value={editForm.manager || ''} 
                                  onChange={e => setEditForm({...editForm, manager: e.target.value})}
                                  className="w-full border border-[#e8ddd0] p-2 text-sm outline-none focus:border-[#c9973a]"
                                />
                              </div>
                              <div className="col-span-2">
                                <label className="text-[9px] tracking-[1.5px] uppercase text-[#8892a4] font-bold mb-1 block">Address</label>
                                <input 
                                  type="text" 
                                  value={editForm.address || ''} 
                                  onChange={e => setEditForm({...editForm, address: e.target.value})}
                                  className="w-full border border-[#e8ddd0] p-2 text-sm outline-none focus:border-[#c9973a]"
                                />
                              </div>
                              <div>
                                <label className="text-[9px] tracking-[1.5px] uppercase text-[#8892a4] font-bold mb-1 block">Emergency Phone</label>
                                <input 
                                  type="text" 
                                  value={editForm.emergencyPhone || ''} 
                                  onChange={e => setEditForm({...editForm, emergencyPhone: e.target.value})}
                                  className="w-full border border-[#e8ddd0] p-2 text-sm outline-none focus:border-[#c9973a]"
                                />
                              </div>
                              <div>
                                <label className="text-[9px] tracking-[1.5px] uppercase text-[#8892a4] font-bold mb-1 block">Emergency Relation</label>
                                <input 
                                  type="text" 
                                  value={editForm.emergencyRelation || ''} 
                                  onChange={e => setEditForm({...editForm, emergencyRelation: e.target.value})}
                                  className="w-full border border-[#e8ddd0] p-2 text-sm outline-none focus:border-[#c9973a]"
                                />
                              </div>
                            </div>
                            <div>
                              <label className="text-[9px] tracking-[1.5px] uppercase text-[#8892a4] font-bold mb-1 block">Biography</label>
                              <textarea 
                                rows={4}
                                value={editForm.bio || ''} 
                                onChange={e => setEditForm({...editForm, bio: e.target.value})}
                                className="w-full border border-[#e8ddd0] p-2 text-sm outline-none focus:border-[#c9973a] resize-none"
                              />
                            </div>
                            <div className="flex gap-3 pt-4">
                              <button 
                                onClick={handleSaveStaff}
                                className="flex-1 bg-[#1a2744] text-white font-bold text-[11px] tracking-[2px] uppercase py-3 hover:bg-[#243055] transition-all"
                              >
                                Save Changes
                              </button>
                              <button 
                                onClick={() => {
                                  setIsEditing(false);
                                  if (selectedStaffId === 'new') setSelectedStaffId(null);
                                }}
                                className="flex-1 border border-[#e8ddd0] text-[#8892a4] font-bold text-[11px] tracking-[2px] uppercase py-3 hover:bg-slate-50 transition-all"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div className="text-[11px] tracking-[2.5px] uppercase text-[#4a8fa8] font-bold mb-1">{selectedStaff.department}</div>
                            <div className="font-serif text-xl text-[#1a2744] font-bold mb-1.5">{selectedStaff.role}</div>
                            <div className="flex items-center gap-2 text-xs text-[#8892a4] uppercase tracking-wider mb-6">
                              <div className="w-1.5 h-1.5 rounded-full" style={{ background: selectedStaff.status === 'active' ? '#4a9e6b' : selectedStaff.status === 'leave' ? '#c9973a' : '#9aa0b0' }} />
                              {selectedStaff.status === 'active' ? 'On Duty' : selectedStaff.status === 'leave' ? 'On Leave' : 'Inactive'}
                            </div>

                            <div className="space-y-6">
                              <div>
                                <div className="text-[9px] tracking-[3px] uppercase text-[#8892a4] font-bold flex items-center gap-2.5 mb-3.5 after:content-[''] after:flex-1 after:h-px after:bg-[#e8ddd0]">
                                  Contact & Employment
                                </div>
                                <div className="grid grid-cols-2 gap-x-5 gap-y-3.5">
                                  {[
                                    { label: 'Email', value: selectedStaff.email },
                                    { label: 'Phone', value: selectedStaff.phone },
                                    { label: 'Property', value: selectedStaff.property },
                                    { label: 'Location', value: selectedStaff.location },
                                    { label: 'Employee ID', value: selectedStaff.employeeId },
                                    { label: 'Joined', value: selectedStaff.joinDate },
                                    { label: 'Date of Birth', value: isUnlocked ? selectedStaff.dob : '🔒 Restricted' },
                                    { label: 'Address', value: isUnlocked ? selectedStaff.address : '🔒 Restricted' }
                                  ].map(d => (
                                    <div key={d.label}>
                                      <div className="text-[9px] tracking-[1.5px] uppercase text-[#8892a4] font-bold mb-1">{d.label}</div>
                                      <div className="text-sm text-[#1a2744]">{d.value}</div>
                                    </div>
                                  ))}
                                </div>
                              </div>

                              <div>
                                <div className="text-[9px] tracking-[3px] uppercase text-[#8892a4] font-bold flex items-center gap-2.5 mb-3.5 after:content-[''] after:flex-1 after:h-px after:bg-[#e8ddd0]">
                                  Skills & Expertise
                                </div>
                                <div className="flex flex-wrap gap-1.5">
                                  {selectedStaff.skills.map(sk => (
                                    <div key={sk} className="bg-[#f5efe6] border border-[#e8ddd0] text-[#1a2744] text-[11px] px-3 py-1.5 font-bold tracking-wider">
                                      {sk}
                                    </div>
                                  ))}
                                </div>
                              </div>

                              <div>
                                <div className="text-[9px] tracking-[3px] uppercase text-[#8892a4] font-bold flex items-center gap-2.5 mb-3.5 after:content-[''] after:flex-1 after:h-px after:bg-[#e8ddd0]">
                                  About
                                </div>
                                <p className="text-sm text-[#4a5068] leading-relaxed font-light">{selectedStaff.bio}</p>
                              </div>
                            </div>
                          </>
                        )}
                      </motion.div>
                    )}

                    {/* Sensitive Tab */}
                    {currentTab === 'sensitive' && (
                      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                        {isEditing ? (
                          <div className="space-y-6">
                            <div>
                              <label className="text-[9px] tracking-[1.5px] uppercase text-[#8892a4] font-bold mb-1 block">National Insurance Number</label>
                              <input 
                                type="text" 
                                value={editForm.niNumber || ''} 
                                onChange={e => setEditForm({...editForm, niNumber: e.target.value})}
                                className="w-full border border-[#e8ddd0] p-2 text-sm outline-none focus:border-[#c9973a] font-mono"
                                placeholder="QQ 12 34 56 A"
                              />
                            </div>
                            <div className="space-y-4">
                              <div className="text-[9px] tracking-[3px] uppercase text-[#8892a4] font-bold flex items-center gap-2.5 mb-3.5 after:content-[''] after:flex-1 after:h-px after:bg-[#e8ddd0]">
                                Right to Work Details
                              </div>
                              <div className="grid grid-cols-2 gap-4">
                                <div>
                                  <label className="text-[9px] tracking-[1.5px] uppercase text-[#8892a4] font-bold mb-1 block">Share Code</label>
                                  <input 
                                    type="text" 
                                    value={editForm.shareCode?.code || ''} 
                                    onChange={e => setEditForm({
                                      ...editForm, 
                                      shareCode: { ...(editForm.shareCode || { status: 'active', issued: '', expires: '' }), code: e.target.value }
                                    })}
                                    className="w-full border border-[#e8ddd0] p-2 text-sm outline-none focus:border-[#c9973a] font-mono"
                                  />
                                </div>
                                <div>
                                  <label className="text-[9px] tracking-[1.5px] uppercase text-[#8892a4] font-bold mb-1 block">Status</label>
                                  <select 
                                    value={editForm.shareCode?.status || 'active'} 
                                    onChange={e => setEditForm({
                                      ...editForm, 
                                      shareCode: { ...(editForm.shareCode || { code: '', issued: '', expires: '' }), status: e.target.value as any }
                                    })}
                                    className="w-full border border-[#e8ddd0] p-2 text-sm outline-none focus:border-[#c9973a] bg-white"
                                  >
                                    <option value="active">Active</option>
                                    <option value="expiring">Expiring</option>
                                    <option value="expired">Expired</option>
                                  </select>
                                </div>
                                <div>
                                  <label className="text-[9px] tracking-[1.5px] uppercase text-[#8892a4] font-bold mb-1 block">Issued Date</label>
                                  <input 
                                    type="date" 
                                    value={editForm.shareCode?.issued || ''} 
                                    onChange={e => setEditForm({
                                      ...editForm, 
                                      shareCode: { ...(editForm.shareCode || { code: '', status: 'active', expires: '' }), issued: e.target.value }
                                    })}
                                    className="w-full border border-[#e8ddd0] p-2 text-sm outline-none focus:border-[#c9973a]"
                                  />
                                </div>
                                <div>
                                  <label className="text-[9px] tracking-[1.5px] uppercase text-[#8892a4] font-bold mb-1 block">Expiry Date</label>
                                  <input 
                                    type="date" 
                                    value={editForm.shareCode?.expires || ''} 
                                    onChange={e => setEditForm({
                                      ...editForm, 
                                      shareCode: { ...(editForm.shareCode || { code: '', status: 'active', issued: '' }), expires: e.target.value }
                                    })}
                                    className="w-full border border-[#e8ddd0] p-2 text-sm outline-none focus:border-[#c9973a]"
                                  />
                                </div>
                              </div>
                              <div>
                                <label className="text-[9px] tracking-[1.5px] uppercase text-[#8892a4] font-bold mb-1 block">Right to Work Status</label>
                                <input 
                                  type="text" 
                                  value={editForm.rightToWork || ''} 
                                  onChange={e => setEditForm({...editForm, rightToWork: e.target.value})}
                                  className="w-full border border-[#e8ddd0] p-2 text-sm outline-none focus:border-[#c9973a]"
                                  placeholder="e.g. British Citizen, Skilled Worker Visa"
                                />
                              </div>
                              <div className="grid grid-cols-2 gap-4">
                                <div>
                                  <label className="text-[9px] tracking-[1.5px] uppercase text-[#8892a4] font-bold mb-1 block">Date of Birth</label>
                                  <input 
                                    type="date" 
                                    value={editForm.dob || ''} 
                                    onChange={e => setEditForm({...editForm, dob: e.target.value})}
                                    className="w-full border border-[#e8ddd0] p-2 text-sm outline-none focus:border-[#c9973a]"
                                  />
                                </div>
                                <div>
                                  <label className="text-[9px] tracking-[1.5px] uppercase text-[#8892a4] font-bold mb-1 block">Address</label>
                                  <input 
                                    type="text" 
                                    value={editForm.address || ''} 
                                    onChange={e => setEditForm({...editForm, address: e.target.value})}
                                    className="w-full border border-[#e8ddd0] p-2 text-sm outline-none focus:border-[#c9973a]"
                                    placeholder="Full address"
                                  />
                                </div>
                              </div>
                            </div>
                            <div className="flex gap-3 pt-4">
                              <button 
                                onClick={handleSaveStaff}
                                className="flex-1 bg-[#1a2744] text-white font-bold text-[11px] tracking-[2px] uppercase py-3 hover:bg-[#243055] transition-all"
                              >
                                Save Changes
                              </button>
                              <button 
                                onClick={() => setIsEditing(false)}
                                className="flex-1 border border-[#e8ddd0] text-[#8892a4] font-bold text-[11px] tracking-[2px] uppercase py-3 hover:bg-slate-50 transition-all"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            {!isUnlocked && (
                          <div className="bg-[#4a8fa8]/10 border border-[#4a8fa8]/20 border-l-[3px] border-l-[#4a8fa8] p-3 px-4 text-xs text-[#4a5068] mb-4 leading-relaxed">
                            <strong>🔐 Restricted Access</strong> — NI numbers, share codes and personal identifiers are protected.
                          </div>
                        )}

                        <div className="text-[9px] tracking-[3px] uppercase text-[#8892a4] font-bold flex items-center gap-2.5 mb-3.5 after:content-[''] after:flex-1 after:h-px after:bg-[#e8ddd0]">
                          National Insurance Number
                        </div>
                        <div className="bg-gradient-to-br from-[#f0f4ff] to-[#e8f0fe] border border-[#c5d3f0] border-l-4 border-l-[#1a2744] p-4 px-5 mb-6 flex items-center justify-between gap-3">
                          <div>
                            <div className="text-[9px] tracking-[2px] uppercase text-[#4a6fa8] font-bold mb-1">NI Number</div>
                            <div className={cn(
                              "font-mono text-xl font-bold text-[#1a2744] tracking-[4px]",
                              !isUnlocked && "text-[#8892a4] tracking-[3px]"
                            )}>
                              {isUnlocked ? selectedStaff.niNumber : '●● ●● ●● ●●'}
                            </div>
                          </div>
                          {!isUnlocked && (
                            <button 
                              onClick={() => setShowPinOverlay(true)}
                              className="flex items-center gap-1.5 border border-[#e8ddd0] text-[#8892a4] text-[10px] tracking-[1px] uppercase px-2.5 py-1 font-bold hover:border-[#1a2744] hover:text-[#1a2744] transition-all"
                            >
                              <Lock className="w-3 h-3" /> Unlock to View
                            </button>
                          )}
                        </div>

                        <div className="text-[9px] tracking-[3px] uppercase text-[#8892a4] font-bold flex items-center gap-2.5 mb-3.5 after:content-[''] after:flex-1 after:h-px after:bg-[#e8ddd0]">
                          Right to Work Share Code
                        </div>
                        {selectedStaff.shareCode ? (
                          <div className="bg-gradient-to-br from-[#0f1a30] to-[#1a2744] border border-[#c9973a]/30 border-l-4 border-l-[#c9973a] p-4.5 px-5 mb-6">
                            <div className="text-[9px] tracking-[3px] uppercase text-[#c9973a] font-bold mb-3.5 flex items-center gap-2">
                              UKVI Right to Work Share Code
                            </div>
                            <div className="flex items-center justify-between gap-3 mb-3.5">
                              <div className={cn(
                                "font-mono text-2xl font-bold text-white tracking-[4px]",
                                !isUnlocked && "text-white/25 tracking-[3px] text-base"
                              )}>
                                {isUnlocked ? selectedStaff.shareCode.code : '●●●●●●●●●'}
                              </div>
                              <div className={cn(
                                "flex items-center gap-1.5 text-[9px] tracking-[1.5px] uppercase font-bold px-2.5 py-1.5",
                                selectedStaff.shareCode.status === 'active' ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/35" :
                                selectedStaff.shareCode.status === 'expiring' ? "bg-amber-500/20 text-amber-400 border border-amber-500/35" :
                                "bg-rose-500/20 text-rose-400 border border-rose-500/35"
                              )}>
                                <div className={cn(
                                  "w-1.5 h-1.5 rounded-full",
                                  selectedStaff.shareCode.status === 'active' ? "bg-emerald-400" :
                                  selectedStaff.shareCode.status === 'expiring' ? "bg-amber-400" : "bg-rose-400"
                                )} />
                                {selectedStaff.shareCode.status}
                              </div>
                            </div>
                            <div className="grid grid-cols-3 gap-2.5 mb-3.5">
                              <div>
                                <div className="text-[9px] tracking-[1.5px] uppercase text-white/40 font-bold mb-1">Expires</div>
                                <div className="text-xs text-white/80">{selectedStaff.shareCode.expires}</div>
                              </div>
                              <div>
                                <div className="text-[9px] tracking-[1.5px] uppercase text-white/40 font-bold mb-1">Issued</div>
                                <div className="text-xs text-white/80">{selectedStaff.shareCode.issued}</div>
                              </div>
                            </div>
                            {isUnlocked ? (
                              <div className="space-y-3">
                                <input 
                                  id="newScCode" 
                                  className="w-full bg-white/10 border border-white/20 text-white font-mono text-sm p-2.5 outline-none focus:border-[#c9973a]" 
                                  placeholder="Enter new 9-char code" 
                                />
                                <input 
                                  id="newScExp" 
                                  type="date" 
                                  className="w-full bg-white/10 border border-white/20 text-white text-sm p-2.5 outline-none focus:border-[#c9973a]" 
                                />
                                <div className="flex gap-2">
                                  <button 
                                    onClick={() => {
                                      const code = (document.getElementById('newScCode') as HTMLInputElement).value;
                                      const exp = (document.getElementById('newScExp') as HTMLInputElement).value;
                                      handleSaveSc(selectedStaff.id, code, exp);
                                    }}
                                    className="flex-1 bg-[#c9973a] text-[#0f1a30] font-bold text-[10px] tracking-[1.5px] uppercase py-2.5 hover:bg-[#e8b45a] transition-all"
                                  >
                                    Save Code
                                  </button>
                                  <button 
                                    onClick={() => handleSendScEmail(selectedStaff.id)}
                                    className="flex-1 border border-white/20 text-white/70 font-bold text-[10px] tracking-[1.5px] uppercase py-2.5 hover:bg-white/10 transition-all"
                                  >
                                    Email Reminder
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <div className="flex gap-2">
                                <button 
                                  onClick={() => setShowPinOverlay(true)}
                                  className="flex-1 border border-white/20 text-white/70 font-bold text-[10px] tracking-[1.5px] uppercase py-2.5 hover:bg-white/10 transition-all"
                                >
                                  Unlock to Edit Code
                                </button>
                                <button 
                                  onClick={() => handleSendScEmail(selectedStaff.id)}
                                  className="flex-1 border border-white/20 text-white/70 font-bold text-[10px] tracking-[1.5px] uppercase py-2.5 hover:bg-white/10 transition-all"
                                >
                                  Email Reminder
                                </button>
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="text-xs text-slate-400 italic mb-6">No share code recorded.</div>
                        )}

                        <div className="text-[9px] tracking-[3px] uppercase text-[#8892a4] font-bold flex items-center gap-2.5 mb-3.5 after:content-[''] after:flex-1 after:h-px after:bg-[#e8ddd0]">
                          Personal Identifiers
                        </div>
                        <div className="grid grid-cols-2 gap-x-5 gap-y-3.5">
                          <div>
                            <div className="text-[9px] tracking-[1.5px] uppercase text-[#8892a4] font-bold mb-1">Date of Birth</div>
                            <div className="text-sm text-[#1a2744]">{isUnlocked ? selectedStaff.dob : '🔒 Restricted'}</div>
                          </div>
                          <div>
                            <div className="text-[9px] tracking-[1.5px] uppercase text-[#8892a4] font-bold mb-1">Address</div>
                            <div className="text-sm text-[#1a2744]">{isUnlocked ? selectedStaff.address : '🔒 Restricted'}</div>
                          </div>
                        </div>
                      </>
                      )}
                    </motion.div>
                  )}

                  {/* ID Tab */}
                    {currentTab === 'id' && (
                      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                        <div className="text-[9px] tracking-[3px] uppercase text-[#8892a4] font-bold flex items-center gap-2.5 mb-3.5 after:content-[''] after:flex-1 after:h-px after:bg-[#e8ddd0]">
                          Verified ID Documents
                        </div>
                        {isEditing ? (
                          <div className="space-y-4 mb-6">
                            {(editForm.proofIds || []).map((d, i) => (
                              <div key={i} className="border border-[#e8ddd0] p-4 bg-white space-y-3">
                                <div className="grid grid-cols-2 gap-3">
                                  <div>
                                    <label className="text-[9px] tracking-[1.5px] uppercase text-[#8892a4] font-bold mb-1 block">Document Type</label>
                                    <input 
                                      type="text" 
                                      value={d.type} 
                                      onChange={e => {
                                        const newIds = [...(editForm.proofIds || [])];
                                        newIds[i] = { ...newIds[i], type: e.target.value };
                                        setEditForm({ ...editForm, proofIds: newIds });
                                      }}
                                      className="w-full border border-[#e8ddd0] p-2 text-sm outline-none focus:border-[#c9973a]"
                                    />
                                  </div>
                                  <div>
                                    <label className="text-[9px] tracking-[1.5px] uppercase text-[#8892a4] font-bold mb-1 block">Document Number</label>
                                    <input 
                                      type="text" 
                                      value={d.number} 
                                      onChange={e => {
                                        const newIds = [...(editForm.proofIds || [])];
                                        newIds[i] = { ...newIds[i], number: e.target.value };
                                        setEditForm({ ...editForm, proofIds: newIds });
                                      }}
                                      className="w-full border border-[#e8ddd0] p-2 text-sm outline-none focus:border-[#c9973a] font-mono"
                                    />
                                  </div>
                                  <div>
                                    <label className="text-[9px] tracking-[1.5px] uppercase text-[#8892a4] font-bold mb-1 block">Status</label>
                                    <select 
                                      value={d.status} 
                                      onChange={e => {
                                        const newIds = [...(editForm.proofIds || [])];
                                        newIds[i] = { ...newIds[i], status: e.target.value as any };
                                        setEditForm({ ...editForm, proofIds: newIds });
                                      }}
                                      className="w-full border border-[#e8ddd0] p-2 text-sm outline-none focus:border-[#c9973a] bg-white"
                                    >
                                      <option value="verified">Verified</option>
                                      <option value="pending">Pending</option>
                                      <option value="rejected">Rejected</option>
                                    </select>
                                  </div>
                                  <div className="flex items-end">
                                    <button 
                                      onClick={() => {
                                        const newIds = (editForm.proofIds || []).filter((_, idx) => idx !== i);
                                        setEditForm({ ...editForm, proofIds: newIds });
                                      }}
                                      className="w-full border border-rose-200 text-rose-500 text-[10px] font-bold uppercase py-2 hover:bg-rose-50 transition-all"
                                    >
                                      Remove
                                    </button>
                                  </div>
                                </div>
                              </div>
                            ))}
                            <button 
                              onClick={() => {
                                const newIds = [...(editForm.proofIds || []), { type: '', number: '', status: 'pending' as const, issueDate: '', expiry: '' }];
                                setEditForm({ ...editForm, proofIds: newIds });
                              }}
                              className="w-full border-2 border-dashed border-[#e8ddd0] p-3 text-[11px] font-bold uppercase text-[#8892a4] hover:border-[#c9973a] hover:text-[#c9973a] transition-all"
                            >
                              + Add Document Record
                            </button>
                            <div className="flex gap-3 pt-4">
                              <button 
                                onClick={handleSaveStaff}
                                className="flex-1 bg-[#1a2744] text-white font-bold text-[11px] tracking-[2px] uppercase py-3 hover:bg-[#243055] transition-all"
                              >
                                Save Changes
                              </button>
                              <button 
                                onClick={() => setIsEditing(false)}
                                className="flex-1 border border-[#e8ddd0] text-[#8892a4] font-bold text-[11px] tracking-[2px] uppercase py-3 hover:bg-slate-50 transition-all"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div className="grid grid-cols-2 gap-3 mb-5">
                              {selectedStaff.proofIds.map((d, i) => (
                                <div key={i} className="border border-[#e8ddd0] p-3.5 flex flex-col gap-2">
                                  <div className="text-[11px] font-bold text-[#1a2744]">{d.type}</div>
                                  <div className="text-[10px] text-slate-400 font-mono">{isUnlocked ? d.number : '●●●●●●●●'}</div>
                                  <div className={cn(
                                    "text-[9px] tracking-[1.5px] uppercase font-bold px-2 py-1 self-start",
                                    d.status === 'verified' ? "bg-emerald-500/10 text-emerald-600 border border-emerald-500/30" : "bg-amber-500/10 text-amber-600 border border-amber-500/30"
                                  )}>
                                    {d.status}
                                  </div>
                                </div>
                              ))}
                            </div>

                        <div className="text-[9px] tracking-[3px] uppercase text-[#8892a4] font-bold flex items-center gap-2.5 mb-3.5 after:content-[''] after:flex-1 after:h-px after:bg-[#e8ddd0]">
                          Additional ID Documents
                        </div>
                        <div className="mb-4">
                          <button 
                            onClick={() => toggleDropdown('id_doc')}
                            className="w-full bg-[#f5efe6] border border-[#e8ddd0] p-3.5 text-left font-bold text-[13px] text-[#1a2744] flex justify-between items-center hover:bg-[#e8ddd0] transition-colors"
                          >
                            <span>Additional ID Documents ({staffDocs.filter(d => d.category === 'id_doc').length})</span>
                            {openDropdowns['id_doc'] ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                          </button>
                          {openDropdowns['id_doc'] && (
                            <div className="border border-[#e8ddd0] border-t-0 p-2 bg-white space-y-1.5">
                              {staffDocs.filter(d => d.category === 'id_doc').length > 0 ? (
                                staffDocs.filter(d => d.category === 'id_doc').map(d => (
                                  <div key={d.id} className="bg-[#f5efe6] border border-[#e8ddd0] p-2.5 px-3.5 flex items-center gap-2.5">
                                    <FileText className="w-4 h-4 text-[#c9973a]" />
                                    <div className="flex-1 text-xs font-bold text-[#1a2744] truncate">{d.name}</div>
                                    <div className="text-[10px] text-[#8892a4]">{d.date}</div>
                                    <button 
                                      onClick={() => window.open(d.data, '_blank')}
                                      className="border border-[#e8ddd0] text-[10px] font-bold uppercase px-3 py-1.5 hover:bg-[#1a2744] hover:text-white transition-all"
                                    >
                                      View
                                    </button>
                                    <button 
                                      onClick={() => deleteDocHandler(d.id)}
                                      className="text-[#8892a4] hover:text-rose-500 p-1"
                                    >
                                      <X className="w-4 h-4" />
                                    </button>
                                  </div>
                                ))
                              ) : (
                                <div className="text-[11px] text-slate-400 p-2">No documents uploaded.</div>
                              )}
                            </div>
                          )}
                        </div>

                        <label className="border-2 border-dashed border-[#e8ddd0] p-6 text-center cursor-pointer hover:bg-slate-50 transition-colors block">
                          <div className="text-[13px] font-bold text-[#1a2744] mb-1">Drop files here or click to browse</div>
                          <div className="text-[11px] text-[#8892a4]">Accepted: PDF, JPG, PNG</div>
                          <input 
                            type="file" 
                            className="hidden" 
                            accept=".pdf,.jpg,.png" 
                            multiple 
                            onChange={(e) => handleFileUpload(e, 'id_doc')}
                          />
                        </label>
                      </>
                    )}
                  </motion.div>
                )}

                    {/* Compliance Tab */}
                    {currentTab === 'compliance' && (
                      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                        {isEditing ? (
                          <div className="space-y-8">
                            <div>
                              <div className="text-[9px] tracking-[3px] uppercase text-[#8892a4] font-bold flex items-center gap-2.5 mb-3.5 after:content-[''] after:flex-1 after:h-px after:bg-[#e8ddd0]">
                                Right to Work & Legal
                              </div>
                              <div className="space-y-2">
                                {(editForm.compliance || []).map((c, i) => (
                                  <div key={i} className="flex items-center justify-between p-3 border border-[#e8ddd0] bg-white">
                                    <input 
                                      type="text" 
                                      value={c.item} 
                                      onChange={e => {
                                        const newComp = [...(editForm.compliance || [])];
                                        newComp[i] = { ...newComp[i], item: e.target.value };
                                        setEditForm({ ...editForm, compliance: newComp });
                                      }}
                                      className="flex-1 text-[13px] text-[#1a2744] outline-none bg-transparent"
                                    />
                                    <button 
                                      onClick={() => {
                                        const newComp = [...(editForm.compliance || [])];
                                        newComp[i] = { ...newComp[i], status: newComp[i].status === 'yes' ? 'no' : 'yes' };
                                        setEditForm({ ...editForm, compliance: newComp });
                                      }}
                                      className={cn(
                                        "w-10 h-6 rounded-full relative transition-all",
                                        c.status === 'yes' ? "bg-emerald-500" : "bg-slate-300"
                                      )}
                                    >
                                      <div className={cn(
                                        "absolute top-1 w-4 h-4 bg-white rounded-full transition-all",
                                        c.status === 'yes' ? "right-1" : "left-1"
                                      )} />
                                    </button>
                                  </div>
                                ))}
                              </div>
                            </div>

                            <div>
                              <div className="text-[9px] tracking-[3px] uppercase text-[#8892a4] font-bold flex items-center gap-2.5 mb-3.5 after:content-[''] after:flex-1 after:h-px after:bg-[#e8ddd0]">
                                Training & Certifications
                              </div>
                              <div className="space-y-2">
                                {(editForm.training || []).map((c, i) => (
                                  <div key={i} className="flex items-center justify-between p-3 border border-[#e8ddd0] bg-white">
                                    <input 
                                      type="text" 
                                      value={c.item} 
                                      onChange={e => {
                                        const newTrain = [...(editForm.training || [])];
                                        newTrain[i] = { ...newTrain[i], item: e.target.value };
                                        setEditForm({ ...editForm, training: newTrain });
                                      }}
                                      className="flex-1 text-[13px] text-[#1a2744] outline-none bg-transparent"
                                    />
                                    <button 
                                      onClick={() => {
                                        const newTrain = [...(editForm.training || [])];
                                        newTrain[i] = { ...newTrain[i], status: newTrain[i].status === 'yes' ? 'no' : 'yes' };
                                        setEditForm({ ...editForm, training: newTrain });
                                      }}
                                      className={cn(
                                        "w-10 h-6 rounded-full relative transition-all",
                                        c.status === 'yes' ? "bg-emerald-500" : "bg-slate-300"
                                      )}
                                    >
                                      <div className={cn(
                                        "absolute top-1 w-4 h-4 bg-white rounded-full transition-all",
                                        c.status === 'yes' ? "right-1" : "left-1"
                                      )} />
                                    </button>
                                  </div>
                                ))}
                              </div>
                            </div>

                            <div className="flex gap-3 pt-4">
                              <button 
                                onClick={handleSaveStaff}
                                className="flex-1 bg-[#1a2744] text-white font-bold text-[11px] tracking-[2px] uppercase py-3 hover:bg-[#243055] transition-all"
                              >
                                Save Changes
                              </button>
                              <button 
                                onClick={() => setIsEditing(false)}
                                className="flex-1 border border-[#e8ddd0] text-[#8892a4] font-bold text-[11px] tracking-[2px] uppercase py-3 hover:bg-slate-50 transition-all"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div className="text-[9px] tracking-[3px] uppercase text-[#8892a4] font-bold flex items-center gap-2.5 mb-3.5 after:content-[''] after:flex-1 after:h-px after:bg-[#e8ddd0]">
                              Right to Work & Legal
                            </div>
                            <div className="space-y-0.5 mb-6">
                              {selectedStaff.compliance.map((c, i) => (
                                <div key={i} className="flex items-center justify-between py-3 border-b border-[#e8ddd0]">
                                  <div className="text-[13px] text-[#1a2744] flex items-center gap-2">
                                    {c.item}
                                  </div>
                                  {c.status === 'yes' && (
                                    <div className="w-5.5 h-5.5 rounded-full bg-emerald-500/15 text-emerald-600 flex items-center justify-center">
                                      <CheckCircle2 className="w-4 h-4" />
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>

                        <div className="text-[9px] tracking-[3px] uppercase text-[#8892a4] font-bold flex items-center gap-2.5 mb-3.5 after:content-[''] after:flex-1 after:h-px after:bg-[#e8ddd0]">
                          Training & Certifications
                        </div>
                        <div className="space-y-0.5">
                          {selectedStaff.training.map((c, i) => (
                            <div key={i} className="flex items-center justify-between py-3 border-b border-[#e8ddd0]">
                              <div className="text-[13px] text-[#1a2744] flex items-center gap-2">
                                {c.item}
                              </div>
                              {c.status === 'yes' && (
                                <div className="w-5.5 h-5.5 rounded-full bg-emerald-500/15 text-emerald-600 flex items-center justify-center">
                                  <CheckCircle2 className="w-4 h-4" />
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </>
                    )}
                  </motion.div>
                )}

                    {/* Payroll Tab */}
                    {currentTab === 'payroll' && (
                      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                        <div className="bg-[#4a8fa8]/10 border border-[#4a8fa8]/20 border-l-[3px] border-l-[#4a8fa8] p-3 px-4 text-xs text-[#4a5068] mb-6 leading-relaxed">
                          <strong>ℹ Cloud Storage Active</strong> — Files uploaded here are saved securely in Firestore.
                        </div>

                        <div className="space-y-1.5 mb-8">
                          {['payslip', 'invoice', 'attendance'].map(cat => (
                            <div key={cat}>
                              <button 
                                onClick={() => toggleDropdown(cat)}
                                className="w-full bg-[#f5efe6] border border-[#e8ddd0] p-3.5 text-left font-bold text-[13px] text-[#1a2744] flex justify-between items-center hover:bg-[#e8ddd0] transition-colors"
                              >
                                <span className="capitalize">{cat}s ({staffDocs.filter(d => d.category === cat).length})</span>
                                {openDropdowns[cat] ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                              </button>
                              {openDropdowns[cat] && (
                                <div className="border border-[#e8ddd0] border-t-0 p-2 bg-white space-y-1.5">
                                  {staffDocs.filter(d => d.category === cat).length > 0 ? (
                                    staffDocs.filter(d => d.category === cat).map(d => (
                                      <div key={d.id} className="bg-[#f5efe6] border border-[#e8ddd0] p-2.5 px-3.5 flex items-center gap-2.5">
                                        <FileText className="w-4 h-4 text-[#c9973a]" />
                                        <div className="flex-1 text-xs font-bold text-[#1a2744] truncate">{d.name}</div>
                                        <div className="text-[10px] text-[#8892a4]">{d.date}</div>
                                        <button 
                                          onClick={() => window.open(d.data, '_blank')}
                                          className="border border-[#e8ddd0] text-[10px] font-bold uppercase px-3 py-1.5 hover:bg-[#1a2744] hover:text-white transition-all"
                                        >
                                          View
                                        </button>
                                        <button 
                                          onClick={() => deleteDocHandler(d.id)}
                                          className="text-[#8892a4] hover:text-rose-500 p-1"
                                        >
                                          <X className="w-4 h-4" />
                                        </button>
                                      </div>
                                    ))
                                  ) : (
                                    <div className="text-[11px] text-slate-400 p-2">No documents uploaded.</div>
                                  )}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>

                        <div className="text-[9px] tracking-[3px] uppercase text-[#8892a4] font-bold flex items-center gap-2.5 mb-3.5 after:content-[''] after:flex-1 after:h-px after:bg-[#e8ddd0]">
                          Upload New Document
                        </div>
                        <div className="space-y-3">
                          <select 
                            id="payrollDocSelector"
                            className="w-full p-2.5 border border-[#e8ddd0] font-sans text-sm text-[#1a2744] outline-none bg-white"
                          >
                            <option value="payslip">Payslip</option>
                            <option value="invoice">Invoice</option>
                            <option value="attendance">Signing / Attendance Sheet</option>
                          </select>
                          <label className="border-2 border-dashed border-[#e8ddd0] p-6 text-center cursor-pointer hover:bg-slate-50 transition-colors block">
                            <div className="text-[13px] font-bold text-[#1a2744] mb-1">Click to browse or drop file</div>
                            <input 
                              type="file" 
                              className="hidden" 
                              multiple 
                              onChange={(e) => {
                                const selector = document.getElementById('payrollDocSelector') as HTMLSelectElement;
                                handleFileUpload(e, selector.value as StaffDocument['category']);
                              }}
                            />
                          </label>
                        </div>
                      </motion.div>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* PIN Overlay */}
      <AnimatePresence>
        {showPinOverlay && (
          <div className="fixed inset-0 z-[2000] flex items-center justify-center">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowPinOverlay(false)}
              className="absolute inset-0 bg-[#0f1a30]/90 backdrop-blur-xl"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-[360px] bg-white p-10 text-center shadow-2xl rounded-3xl"
            >
              <div className="font-serif text-[22px] font-bold text-[#1a2744] mb-1.5">Secure Access</div>
              <div className="text-xs text-[#8892a4] mb-7">Enter your manager PIN to view restricted information</div>
              
              <div className="text-xs text-rose-500 font-bold min-h-[18px] mb-1">{pinError}</div>
              
              <div className="flex justify-center gap-3 mb-6">
                {[0, 1, 2, 3].map(i => (
                  <div 
                    key={i} 
                    className={cn(
                      "w-3.5 h-3.5 rounded-full transition-all duration-200",
                      i < pinBuffer.length ? "bg-[#1a2744] scale-110" : "bg-[#e8ddd0]"
                    )} 
                  />
                ))}
              </div>

              <div className="grid grid-cols-3 gap-2 mb-4">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => (
                  <button 
                    key={n}
                    onClick={() => handlePinInput(n.toString())}
                    className="bg-[#f5efe6] border border-[#e8ddd0] font-bold text-xl text-[#1a2744] p-4 hover:bg-[#e8ddd0] active:scale-95 transition-all"
                  >
                    {n}
                  </button>
                ))}
                <div />
                <button 
                  onClick={() => handlePinInput('0')}
                  className="bg-[#f5efe6] border border-[#e8ddd0] font-bold text-xl text-[#1a2744] p-4 hover:bg-[#e8ddd0] active:scale-95 transition-all"
                >
                  0
                </button>
                <button 
                  onClick={() => setPinBuffer(prev => prev.slice(0, -1))}
                  className="bg-[#f5efe6] border border-[#e8ddd0] font-bold text-xs text-[#1a2744] p-4 hover:bg-[#e8ddd0] active:scale-95 transition-all uppercase"
                >
                  Del
                </button>
              </div>

              <button 
                onClick={() => setShowPinOverlay(false)}
                className="text-xs text-[#8892a4] font-bold uppercase hover:text-[#1a2744] transition-colors"
              >
                Cancel
              </button>
              <div className="text-[10px] mt-4 text-slate-300">Demo PIN: 1234</div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ y: 80, x: '-50%', opacity: 0 }}
            animate={{ y: 0, x: '-50%', opacity: 1 }}
            exit={{ y: 80, x: '-50%', opacity: 0 }}
            className={cn(
              "fixed bottom-7 left-1/2 -translate-x-1/2 bg-[#0f1a30] border border-[#c9973a] text-white px-6 py-3.5 text-[13px] font-bold z-[9999] flex items-center gap-2.5 shadow-2xl",
              toast.type === 'success' && "border-emerald-400"
            )}
          >
            {toast.message}
          </motion.div>
        )}
      </AnimatePresence>

      <ChatBot />

      {/* Footer */}
      <footer className="bg-white border-t border-[#e8ddd0] py-16 px-7 mt-20">
        <div className="max-w-[1300px] mx-auto">
          <div className="flex flex-col md:flex-row justify-between items-center gap-8">
            <div className="flex items-center gap-3">
              <Shield className="w-6 h-6 text-[#c9973a]" />
              <span className="font-serif text-lg font-bold tracking-tight text-[#1a2744]">Portsmouth Inns Group</span>
            </div>
            <div className="flex gap-10 text-[10px] tracking-[2px] uppercase text-[#8892a4] font-bold">
              <a href="#" className="hover:text-[#1a2744]">Internal Portal</a>
              <a href="#" className="hover:text-[#1a2744]">Support</a>
              <a href="#" className="hover:text-[#1a2744]">Legal</a>
            </div>
            <div className="text-[10px] tracking-[1px] uppercase text-[#8892a4] font-bold">
              © 2026 Portsmouth Inns Group
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
