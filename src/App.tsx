import { useState, useEffect, type FormEvent } from 'react';
import { 
  LayoutDashboard, 
  Server, 
  Webhook, 
  Settings, 
  Plus, 
  Trash2, 
  Play, 
  Square, 
  RefreshCw,
  CheckCircle2,
  XCircle,
  Activity,
  MoreVertical,
  LogOut,
  Users,
  CreditCard,
  Edit,
  LifeBuoy,
  MessageSquare,
  Calendar,
  CreditCard as PaymentIcon,
  AlertTriangle,
  Clock,
  CheckCircle,
  BrainCircuit
} from 'lucide-react';
import { SidebarItem } from '@/components/SidebarItem';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/Card';
import { Instance, Webhook as WebhookType, AVAILABLE_EVENTS, Plan, User, Ticket } from '@/types';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '@/lib/utils';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import LoginPage from '@/pages/LoginPage';
import QRCode from "react-qr-code";

function AuthenticatedApp() {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<'dashboard' | 'instances' | 'webhooks' | 'settings' | 'team' | 'plans' | 'users' | 'support' | 'admin_support'>('dashboard');
  const [instances, setInstances] = useState<Instance[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchInstances();
  }, []);

  const fetchInstances = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/instances', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.status === 401) {
        logout();
        return;
      }
      const data = await res.json();
      setInstances(data);
    } catch (error) {
      console.error('Failed to fetch instances', error);
    } finally {
      setLoading(false);
    }
  };

  const createInstance = async (name: string, description: string, status: string) => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/instances', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ name, description, status }),
      });
      
      if (!res.ok) {
        const error = await res.json();
        alert(error.error || 'Erro ao criar instância');
        return;
      }

      const newInstance = await res.json();
      setInstances([newInstance, ...instances]);
    } catch (error) {
      console.error('Failed to create instance', error);
    }
  };

  const deleteInstance = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir esta instância?')) return;
    try {
      const token = localStorage.getItem('token');
      await fetch(`/api/instances/${id}`, { 
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      setInstances(instances.filter(i => i.id !== id));
    } catch (error) {
      console.error('Failed to delete instance', error);
    }
  };

  const toggleInstanceStatus = async (id: string, currentStatus: string) => {
    const newStatus = currentStatus === 'active' ? 'stopped' : 'active';
    try {
      const token = localStorage.getItem('token');
      await fetch(`/api/instances/${id}`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status: newStatus }),
      });
      setInstances(instances.map(i => i.id === id ? { ...i, status: newStatus as any } : i));
    } catch (error) {
      console.error('Failed to update status', error);
    }
  };

  const updateInstanceEvents = async (id: string, events: string[]) => {
    try {
      const token = localStorage.getItem('token');
      await fetch(`/api/instances/${id}`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ events }),
      });
      setInstances(instances.map(i => i.id === id ? { ...i, events } : i));
    } catch (error) {
      console.error('Failed to update events', error);
    }
  };

  return (
    <div className="flex h-screen bg-slate-50 text-slate-900 font-sans">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-slate-200 flex flex-col">
        <div className="p-6 border-b border-slate-100">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-emerald-600 rounded-lg flex items-center justify-center">
              <Activity className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold text-slate-900 tracking-tight">WoozAPI</span>
          </div>
        </div>
        
        <nav className="flex-1 p-4 space-y-1">
          <SidebarItem 
            icon={LayoutDashboard} 
            label="Dashboard" 
            active={activeTab === 'dashboard'} 
            onClick={() => setActiveTab('dashboard')} 
          />
          <SidebarItem 
            icon={Server} 
            label="Instâncias" 
            active={activeTab === 'instances'} 
            onClick={() => setActiveTab('instances')} 
          />
          <SidebarItem 
            icon={Webhook} 
            label="Webhooks" 
            active={activeTab === 'webhooks'} 
            onClick={() => setActiveTab('webhooks')} 
          />
          
          {user?.role === 'super_admin' && (
            <>
              <div className="pt-4 pb-2 px-3 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Administração
              </div>
              <SidebarItem 
                icon={CreditCard} 
                label="Planos" 
                active={activeTab === 'plans'} 
                onClick={() => setActiveTab('plans')} 
              />
              <SidebarItem 
                icon={Users} 
                label="Clientes" 
                active={activeTab === 'users'} 
                onClick={() => setActiveTab('users')} 
              />
              <SidebarItem 
                icon={LifeBuoy} 
                label="Suporte Admin" 
                active={activeTab === 'admin_support'} 
                onClick={() => setActiveTab('admin_support')} 
              />
            </>
          )}

          {user?.role === 'admin' && (
            <>
              <SidebarItem 
                icon={Users} 
                label="Equipe" 
                active={activeTab === 'team'} 
                onClick={() => setActiveTab('team')} 
              />
              <SidebarItem 
                icon={LifeBuoy} 
                label="Suporte" 
                active={activeTab === 'support'} 
                onClick={() => setActiveTab('support')} 
              />
            </>
          )}

          <SidebarItem 
            icon={Settings} 
            label="Configurações" 
            active={activeTab === 'settings'} 
            onClick={() => setActiveTab('settings')} 
          />
        </nav>

        <div className="p-4 border-t border-slate-100">
          <div className="flex items-center justify-between px-2">
            <div className="flex items-center space-x-3 min-w-0">
              <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center text-slate-600 font-medium text-xs shrink-0">
                {user?.name.substring(0, 2).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-900 truncate">{user?.name}</p>
                <p className="text-xs text-slate-500 truncate capitalize">{user?.role.replace('_', ' ')}</p>
              </div>
            </div>
            <button onClick={logout} className="text-slate-400 hover:text-red-500 transition-colors">
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto">
        <div className="max-w-7xl mx-auto p-8">
          {activeTab === 'dashboard' && <DashboardView instances={instances} />}
          {activeTab === 'instances' && (
            <InstancesView 
              instances={instances} 
              onCreate={createInstance} 
              onDelete={deleteInstance}
              onToggleStatus={toggleInstanceStatus}
              onUpdateEvents={updateInstanceEvents}
            />
          )}
          {activeTab === 'webhooks' && <WebhooksView instances={instances} />}
          {activeTab === 'settings' && <SettingsView />}
          {activeTab === 'plans' && <PlansView />}
          {activeTab === 'users' && <UsersView />}
          {activeTab === 'team' && <TeamView />}
          {activeTab === 'support' && <SupportView />}
          {activeTab === 'admin_support' && <AdminSupportView />}
        </div>
      </main>
    </div>
  );
}

function DashboardView({ instances }: { instances: Instance[] }) {
  const { user } = useAuth();
  const activeInstances = instances.filter(i => i.status === 'active').length;
  const stoppedInstances = instances.filter(i => i.status === 'stopped').length;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Dashboard</h1>
        <p className="text-slate-500 mt-1">Visão geral do sistema.</p>
      </div>

      {user?.role !== 'super_admin' && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          <h2 className="text-lg font-semibold mb-4">Meu Plano</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-indigo-100 text-indigo-600 rounded-lg">
                <CreditCard className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-slate-500 uppercase font-semibold">Plano Atual</p>
                <p className="text-sm font-medium">{user?.plan_name || 'Nenhum'}</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-blue-100 text-blue-600 rounded-lg">
                <Server className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-slate-500 uppercase font-semibold">Instâncias</p>
                <p className="text-sm font-medium">{instances.length} / {user?.max_instances || '∞'}</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-amber-100 text-amber-600 rounded-lg">
                <Calendar className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-slate-500 uppercase font-semibold">Vencimento</p>
                <p className="text-sm font-medium">
                  {user?.subscription_expires_at 
                    ? new Date(user.subscription_expires_at).toLocaleDateString() 
                    : 'N/A'}
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-emerald-100 text-emerald-600 rounded-lg">
                <PaymentIcon className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-slate-500 uppercase font-semibold">Pagamento</p>
                <p className="text-sm font-medium">{user?.payment_method || 'Manual'}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardContent className="p-6 flex items-center space-x-4">
            <div className="p-3 bg-blue-100 text-blue-600 rounded-lg">
              <Server className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">Total de Instâncias</p>
              <h3 className="text-2xl font-bold text-slate-900">{instances.length}</h3>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6 flex items-center space-x-4">
            <div className="p-3 bg-emerald-100 text-emerald-600 rounded-lg">
              <Play className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">Instâncias Ativas</p>
              <h3 className="text-2xl font-bold text-slate-900">{activeInstances}</h3>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6 flex items-center space-x-4">
            <div className="p-3 bg-amber-100 text-amber-600 rounded-lg">
              <Square className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">Instâncias Paradas</p>
              <h3 className="text-2xl font-bold text-slate-900">{stoppedInstances}</h3>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function SupportView() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [isCreating, setIsCreating] = useState(false);
  const [formData, setFormData] = useState({ subject: '', message: '' });

  useEffect(() => {
    fetchTickets();
  }, []);

  const fetchTickets = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/tickets', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      setTickets(data);
    } catch (error) {
      console.error('Failed to fetch tickets', error);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    
    try {
      await fetch('/api/tickets', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData),
      });
      
      fetchTickets();
      setIsCreating(false);
      setFormData({ subject: '', message: '' });
    } catch (error) {
      console.error('Failed to create ticket', error);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Suporte Técnico</h1>
          <p className="text-slate-500 mt-1">Abra chamados para resolver problemas.</p>
        </div>
        <Button onClick={() => setIsCreating(true)}>
          <Plus className="w-4 h-4 mr-2" />
          Novo Ticket
        </Button>
      </div>

      {isCreating && (
        <Card>
          <CardHeader>
            <CardTitle>Novo Ticket</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">Assunto</label>
                <Input 
                  value={formData.subject} 
                  onChange={(e) => setFormData({ ...formData, subject: e.target.value })} 
                  placeholder="Ex: Problema na conexão"
                  required 
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">Mensagem</label>
                <textarea 
                  className="flex min-h-[100px] w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                  value={formData.message} 
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })} 
                  placeholder="Descreva seu problema em detalhes..."
                  required 
                />
              </div>
              <div className="flex justify-end gap-3">
                <Button type="button" variant="ghost" onClick={() => setIsCreating(false)}>Cancelar</Button>
                <Button type="submit">Enviar Ticket</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="space-y-4">
        {tickets.length === 0 && !isCreating ? (
          <div className="text-center py-12 bg-white rounded-xl border border-slate-200 border-dashed text-slate-400">
            <LifeBuoy className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>Nenhum ticket aberto.</p>
          </div>
        ) : (
          tickets.map(ticket => (
            <Card key={ticket.id}>
              <CardContent className="p-6">
                <div className="flex justify-between items-start">
                  <div className="space-y-1">
                    <div className="flex items-center space-x-2">
                      <h3 className="font-semibold text-lg text-slate-900">{ticket.subject}</h3>
                      <span className={cn(
                        "text-xs px-2 py-0.5 rounded-full font-medium border",
                        ticket.status === 'open' ? "bg-emerald-50 text-emerald-700 border-emerald-100" : "bg-slate-100 text-slate-600 border-slate-200"
                      )}>
                        {ticket.status === 'open' ? 'Aberto' : ticket.status === 'answered' ? 'Respondido' : 'Fechado'}
                      </span>
                      {ticket.priority && (
                        <span className={cn(
                          "text-xs px-2 py-0.5 rounded-full font-medium border uppercase",
                          ticket.priority === 'critical' ? "bg-red-50 text-red-700 border-red-100" :
                          ticket.priority === 'high' ? "bg-orange-50 text-orange-700 border-orange-100" :
                          ticket.priority === 'medium' ? "bg-yellow-50 text-yellow-700 border-yellow-100" :
                          "bg-blue-50 text-blue-700 border-blue-100"
                        )}>
                          {ticket.priority}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-slate-600">{ticket.message}</p>
                    {ticket.admin_response && (
                      <div className="mt-3 p-3 bg-slate-50 rounded-lg border border-slate-100">
                        <p className="text-xs font-semibold text-slate-500 mb-1">Resposta do Suporte:</p>
                        <p className="text-sm text-slate-700">{ticket.admin_response}</p>
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col items-end space-y-1">
                    <span className="text-xs text-slate-400">
                      {new Date(ticket.created_at).toLocaleDateString()}
                    </span>
                    {ticket.sla_deadline && (
                      <span className={cn(
                        "text-xs font-medium flex items-center",
                        new Date(ticket.sla_deadline) < new Date() && ticket.status === 'open' ? "text-red-500" : "text-slate-400"
                      )}>
                        <Clock className="w-3 h-3 mr-1" />
                        SLA: {new Date(ticket.sla_deadline).toLocaleDateString()} {new Date(ticket.sla_deadline).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                      </span>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}


function AdminSupportView() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [response, setResponse] = useState('');

  useEffect(() => {
    fetchTickets();
  }, []);

  const fetchTickets = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/admin/tickets', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      setTickets(data);
    } catch (error) {
      console.error('Failed to fetch tickets', error);
    }
  };

  const handleResponse = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedTicket) return;

    try {
      const token = localStorage.getItem('token');
      await fetch(`/api/admin/tickets/${selectedTicket.id}`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ 
          status: 'answered',
          admin_response: response 
        }),
      });
      
      fetchTickets();
      setSelectedTicket(null);
      setResponse('');
    } catch (error) {
      console.error('Failed to respond to ticket', error);
    }
  };

  const closeTicket = async (id: string) => {
    try {
      const token = localStorage.getItem('token');
      await fetch(`/api/admin/tickets/${id}`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status: 'closed' }),
      });
      fetchTickets();
    } catch (error) {
      console.error('Failed to close ticket', error);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Suporte Admin</h1>
        <p className="text-slate-500 mt-1">Gerencie todos os tickets de suporte.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-4">
          {tickets.map(ticket => (
            <Card 
              key={ticket.id} 
              className={cn(
                "cursor-pointer transition-all hover:shadow-md",
                selectedTicket?.id === ticket.id ? "ring-2 ring-emerald-500" : ""
              )}
              onClick={() => setSelectedTicket(ticket)}
            >
              <CardContent className="p-4">
                <div className="flex justify-between items-start mb-2">
                  <span className={cn(
                    "text-xs px-2 py-0.5 rounded-full font-medium border uppercase",
                    ticket.priority === 'critical' ? "bg-red-50 text-red-700 border-red-100" :
                    ticket.priority === 'high' ? "bg-orange-50 text-orange-700 border-orange-100" :
                    ticket.priority === 'medium' ? "bg-yellow-50 text-yellow-700 border-yellow-100" :
                    "bg-blue-50 text-blue-700 border-blue-100"
                  )}>
                    {ticket.priority}
                  </span>
                  <span className="text-xs text-slate-400">
                    {new Date(ticket.created_at).toLocaleDateString()}
                  </span>
                </div>
                <h3 className="font-semibold text-sm text-slate-900 mb-1 truncate">{ticket.subject}</h3>
                <p className="text-xs text-slate-500 truncate">{ticket.user_name} ({ticket.user_email})</p>
                <div className="mt-2 flex items-center justify-between">
                  <span className={cn(
                    "text-xs font-medium",
                    ticket.status === 'open' ? "text-emerald-600" : "text-slate-500"
                  )}>
                    {ticket.status === 'open' ? 'Aberto' : ticket.status === 'answered' ? 'Respondido' : 'Fechado'}
                  </span>
                  {ticket.sla_deadline && new Date(ticket.sla_deadline) < new Date() && ticket.status === 'open' && (
                    <span className="text-xs text-red-500 font-bold flex items-center">
                      <AlertTriangle className="w-3 h-3 mr-1" /> SLA Vencido
                    </span>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="lg:col-span-2">
          {selectedTicket ? (
            <Card className="h-full flex flex-col">
              <CardHeader className="border-b border-slate-100 pb-4">
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-xl">{selectedTicket.subject}</CardTitle>
                    <p className="text-sm text-slate-500 mt-1">
                      Aberto por <span className="font-medium text-slate-900">{selectedTicket.user_name}</span> em {new Date(selectedTicket.created_at).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex space-x-2">
                    {selectedTicket.status !== 'closed' && (
                      <Button variant="outline" size="sm" onClick={() => closeTicket(selectedTicket.id)}>
                        <CheckCircle className="w-4 h-4 mr-2" />
                        Fechar Ticket
                      </Button>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="flex-1 p-6 space-y-6 overflow-y-auto">
                <div className="space-y-2">
                  <h4 className="text-sm font-semibold text-slate-900">Mensagem do Cliente</h4>
                  <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 text-sm text-slate-700 whitespace-pre-wrap">
                    {selectedTicket.message}
                  </div>
                </div>

                {selectedTicket.ai_analysis && (
                  <div className="space-y-2">
                    <h4 className="text-sm font-semibold text-slate-900 flex items-center">
                      <BrainCircuit className="w-4 h-4 mr-2 text-purple-500" />
                      Análise da IA
                    </h4>
                    <div className="p-4 bg-purple-50 rounded-xl border border-purple-100 text-sm text-purple-900">
                      <div className="flex gap-4 mb-2">
                        <span className="font-medium">Tipo: <span className="uppercase">{selectedTicket.type}</span></span>
                        <span className="font-medium">Prioridade: <span className="uppercase">{selectedTicket.priority}</span></span>
                      </div>
                      <p>{selectedTicket.ai_analysis}</p>
                    </div>
                  </div>
                )}

                {selectedTicket.admin_response && (
                  <div className="space-y-2">
                    <h4 className="text-sm font-semibold text-slate-900">Sua Resposta</h4>
                    <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-100 text-sm text-emerald-900 whitespace-pre-wrap">
                      {selectedTicket.admin_response}
                    </div>
                  </div>
                )}

                {selectedTicket.status !== 'closed' && (
                  <form onSubmit={handleResponse} className="space-y-4 pt-4 border-t border-slate-100">
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-slate-700">Responder</label>
                      <textarea 
                        className="flex min-h-[100px] w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                        value={response} 
                        onChange={(e) => setResponse(e.target.value)} 
                        placeholder="Digite sua resposta..."
                        required 
                      />
                    </div>
                    <div className="flex justify-end">
                      <Button type="submit">Enviar Resposta</Button>
                    </div>
                  </form>
                )}
              </CardContent>
            </Card>
          ) : (
            <div className="h-full flex items-center justify-center text-slate-400 bg-slate-50 rounded-xl border border-slate-200 border-dashed">
              <p>Selecione um ticket para visualizar os detalhes.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function InstancesView({ 
  instances, 
  onCreate, 
  onDelete, 
  onToggleStatus,
  onUpdateEvents
}: { 
  instances: Instance[], 
  onCreate: (name: string, description: string, status: string) => void,
  onDelete: (id: string) => void,
  onToggleStatus: (id: string, status: string) => void,
  onUpdateEvents: (id: string, events: string[]) => void
}) {
  const [isCreating, setIsCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newStatus, setNewStatus] = useState('stopped');
  const [editingInstance, setEditingInstance] = useState<Instance | null>(null);
  const [qrCodeInstance, setQrCodeInstance] = useState<Instance | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (newName.trim()) {
      onCreate(newName, newDescription, newStatus);
      setNewName('');
      setNewDescription('');
      setNewStatus('stopped');
      setIsCreating(false);
    }
  };

  const toggleEvent = (eventId: string) => {
    if (!editingInstance) return;
    
    const currentEvents = editingInstance.events || [];
    const newEvents = currentEvents.includes(eventId)
      ? currentEvents.filter(e => e !== eventId)
      : [...currentEvents, eventId];
    
    setEditingInstance({ ...editingInstance, events: newEvents });
  };

  const saveEvents = () => {
    if (editingInstance) {
      onUpdateEvents(editingInstance.id, editingInstance.events);
      setEditingInstance(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* QR Code Modal */}
      <AnimatePresence>
        {qrCodeInstance && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/20 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-xl shadow-xl w-full max-w-sm overflow-hidden"
            >
              <div className="p-6 border-b border-slate-100 flex justify-between items-center">
                <h3 className="font-semibold text-lg">Conectar {qrCodeInstance.name}</h3>
                <button onClick={() => setQrCodeInstance(null)} className="text-slate-400 hover:text-slate-600">
                  <XCircle className="w-5 h-5" />
                </button>
              </div>
              <div className="p-8 flex flex-col items-center space-y-6">
                <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100">
                  <QRCode 
                    value={`woozapi:${qrCodeInstance.id}`}
                    size={200}
                    level="H"
                  />
                </div>
                <p className="text-center text-sm text-slate-500">
                  Abra o WhatsApp no seu celular, vá em Aparelhos Conectados {'>'} Conectar Aparelho e escaneie este código.
                </p>
              </div>
              <div className="p-4 bg-slate-50 flex justify-center">
                <Button variant="ghost" onClick={() => setQrCodeInstance(null)}>Fechar</Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Event Configuration Modal */}
      <AnimatePresence>
        {editingInstance && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/20 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden"
            >
              <div className="p-6 border-b border-slate-100 flex justify-between items-center">
                <h3 className="font-semibold text-lg">Configurar Eventos</h3>
                <button onClick={() => setEditingInstance(null)} className="text-slate-400 hover:text-slate-600">
                  <XCircle className="w-5 h-5" />
                </button>
              </div>
              <div className="p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-slate-500">Selecione os eventos:</p>
                  <div className="flex gap-3">
                    <button 
                      onClick={() => {
                        if (editingInstance && !editingInstance.events?.includes('onMessage')) {
                          setEditingInstance({
                            ...editingInstance,
                            events: [...(editingInstance.events || []), 'onMessage']
                          });
                        }
                      }}
                      className="text-xs font-medium text-emerald-600 hover:text-emerald-700 hover:underline transition-colors"
                    >
                      + onMessage
                    </button>
                    <button 
                      onClick={() => {
                        if (editingInstance && !editingInstance.events?.includes('onQrCode')) {
                          setEditingInstance({
                            ...editingInstance,
                            events: [...(editingInstance.events || []), 'onQrCode']
                          });
                        }
                      }}
                      className="text-xs font-medium text-emerald-600 hover:text-emerald-700 hover:underline transition-colors"
                    >
                      + onQrCode
                    </button>
                  </div>
                </div>
                <div className="space-y-2">
                  {AVAILABLE_EVENTS.map(event => (
                    <label key={event.id} className="flex items-center space-x-3 p-3 rounded-lg border border-slate-100 hover:bg-slate-50 cursor-pointer transition-colors">
                      <div className={cn(
                        "w-5 h-5 rounded border flex items-center justify-center transition-colors",
                        editingInstance.events?.includes(event.id) 
                          ? "bg-emerald-600 border-emerald-600" 
                          : "border-slate-300 bg-white"
                      )}>
                        {editingInstance.events?.includes(event.id) && <CheckCircle2 className="w-3.5 h-3.5 text-white" />}
                      </div>
                      <input 
                        type="checkbox" 
                        className="hidden"
                        checked={editingInstance.events?.includes(event.id) || false}
                        onChange={() => toggleEvent(event.id)}
                      />
                      <span className="text-sm font-medium text-slate-700">{event.label}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="p-6 bg-slate-50 flex justify-end gap-3">
                <Button variant="ghost" onClick={() => setEditingInstance(null)}>Cancelar</Button>
                <Button onClick={saveEvents}>Salvar Alterações</Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Instâncias</h1>
          <p className="text-slate-500 mt-1">Gerencie suas conexões do WhatsApp.</p>
        </div>
        <Button onClick={() => setIsCreating(true)}>
          <Plus className="w-4 h-4 mr-2" />
          Nova Instância
        </Button>
      </div>

      {isCreating && (
        <motion.div 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm"
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">Nome da Instância</label>
                <Input 
                  value={newName} 
                  onChange={(e) => setNewName(e.target.value)} 
                  placeholder="Ex: Suporte Vendas" 
                  autoFocus
                  required
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">Status Inicial</label>
                <select 
                  className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value)}
                >
                  <option value="stopped">Parado (Padrão)</option>
                  <option value="active">Ativo</option>
                </select>
              </div>
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Descrição (Opcional)</label>
              <Input 
                value={newDescription} 
                onChange={(e) => setNewDescription(e.target.value)} 
                placeholder="Ex: Instância utilizada para atendimento ao cliente via WhatsApp" 
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <Button type="button" variant="ghost" onClick={() => setIsCreating(false)}>Cancelar</Button>
              <Button type="submit">Criar Instância</Button>
            </div>
          </form>
        </motion.div>
      )}

      {instances.length === 0 && !isCreating ? (
        <div className="text-center py-12 bg-white rounded-xl border border-slate-200 border-dashed text-slate-400">
          <Server className="w-12 h-12 mx-auto mb-3 opacity-50" />
          <p>Nenhuma instância criada. Comece criando uma nova instância.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {instances.map(instance => (
            <Card key={instance.id} className="overflow-hidden">
              <CardContent className="p-0">
                <div className="p-6 space-y-4">
                  <div className="flex justify-between items-start">
                    <div className="flex items-center space-x-2">
                      <div className={cn(
                        "w-10 h-10 rounded-lg flex items-center justify-center",
                        instance.status === 'active' ? "bg-emerald-100 text-emerald-600" : "bg-slate-100 text-slate-500"
                      )}>
                        <Server className="w-5 h-5" />
                      </div>
                      <div className="flex flex-col">
                        <h3 className="font-semibold text-lg">{instance.name}</h3>
                        <div className="flex items-center space-x-2 text-xs">
                          <span className={cn(
                            "inline-flex items-center px-2 py-0.5 rounded-full font-medium",
                            instance.status === 'active' 
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-100" 
                              : "bg-slate-100 text-slate-600 border border-slate-200"
                          )}>
                            {instance.status === 'active' ? 'Conectado' : 'Parado'}
                          </span>
                          <span className="text-slate-400">ID: {instance.id}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex space-x-1">
                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={() => setQrCodeInstance(instance)}
                        title="Gerar QR Code"
                      >
                        <RefreshCw className="w-4 h-4" />
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={() => setEditingInstance(instance)}
                      >
                        <Settings className="w-4 h-4" />
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="text-red-500 hover:text-red-600 hover:bg-red-50"
                        onClick={() => onDelete(instance.id)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                  <div>
                    {instance.description && (
                      <p className="text-xs text-slate-500 mb-1 max-w-[200px] truncate" title={instance.description}>
                        {instance.description}
                      </p>
                    )}
                  </div>
                </div>
                <div className="bg-slate-50 px-6 py-3 border-t border-slate-100 flex justify-between items-center">
                  <div className="flex -space-x-2">
                    {instance.events?.slice(0, 3).map((event, i) => (
                      <div key={i} className="w-6 h-6 rounded-full bg-white border border-slate-200 flex items-center justify-center text-[10px] text-slate-500" title={event}>
                        {event[2]}
                      </div>
                    ))}
                    {(instance.events?.length || 0) > 3 && (
                      <div className="w-6 h-6 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-[10px] text-slate-500">
                        +{(instance.events?.length || 0) - 3}
                      </div>
                    )}
                  </div>
                  <Button 
                    size="sm" 
                    variant={instance.status === 'active' ? 'outline' : 'default'}
                    className={cn(
                      instance.status === 'active' && "text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200"
                    )}
                    onClick={() => onToggleStatus(instance.id, instance.status)}
                  >
                    {instance.status === 'active' ? (
                      <>
                        <Square className="w-3 h-3 mr-2 fill-current" /> Parar
                      </>
                    ) : (
                      <>
                        <Play className="w-3 h-3 mr-2 fill-current" /> Iniciar
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function WebhooksView({ instances }: { instances: Instance[] }) {
  const [webhooks, setWebhooks] = useState<WebhookType[]>([]);
  const [selectedInstance, setSelectedInstance] = useState<string>(instances[0]?.id || '');
  const [url, setUrl] = useState('');
  const [selectedEvents, setSelectedEvents] = useState<string[]>([]);
  const [urlError, setUrlError] = useState('');

  useEffect(() => {
    if (selectedInstance) {
      fetchWebhooks(selectedInstance);
    }
  }, [selectedInstance]);

  const fetchWebhooks = async (instanceId: string) => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/instances/${instanceId}/webhooks`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      setWebhooks(data);
    } catch (error) {
      console.error('Failed to fetch webhooks', error);
    }
  };

  const createWebhook = async (e: FormEvent) => {
    e.preventDefault();
    if (!url || !selectedInstance) return;

    try {
      new URL(url);
      setUrlError('');
    } catch (_) {
      setUrlError('URL inválida. Inclua http:// ou https://');
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/webhooks', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          instance_id: selectedInstance,
          url,
          events: selectedEvents
        }),
      });
      const newWebhook = await res.json();
      setWebhooks([...webhooks, newWebhook]);
      setUrl('');
      setSelectedEvents([]);
    } catch (error) {
      console.error('Failed to create webhook', error);
    }
  };

  const deleteWebhook = async (id: string) => {
    try {
      const token = localStorage.getItem('token');
      await fetch(`/api/webhooks/${id}`, { 
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      setWebhooks(webhooks.filter(w => w.id !== id));
    } catch (error) {
      console.error('Failed to delete webhook', error);
    }
  };

  const toggleEvent = (eventId: string) => {
    if (selectedEvents.includes(eventId)) {
      setSelectedEvents(selectedEvents.filter(e => e !== eventId));
    } else {
      setSelectedEvents([...selectedEvents, eventId]);
    }
  };

  if (instances.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-[50vh] text-slate-500">
        <Server className="w-12 h-12 mb-4 opacity-50" />
        <p>Você precisa criar uma instância primeiro.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Webhooks</h1>
        <p className="text-slate-500 mt-1">Configure integrações externas para suas instâncias.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Form Column */}
        <div className="lg:col-span-1 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Novo Webhook</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={createWebhook} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">Instância</label>
                  <select 
                    className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                    value={selectedInstance}
                    onChange={(e) => setSelectedInstance(e.target.value)}
                  >
                    {instances.map(i => (
                      <option key={i.id} value={i.id}>{i.name}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">URL de Destino</label>
                  <Input 
                    placeholder="https://seu-sistema.com/api/webhook" 
                    value={url}
                    onChange={(e) => {
                      setUrl(e.target.value);
                      if (urlError) setUrlError('');
                    }}
                    className={urlError ? "border-red-500 focus-visible:ring-red-500" : ""}
                  />
                  {urlError && <p className="text-xs text-red-500">{urlError}</p>}
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">Eventos</label>
                  <div className="space-y-2 border border-slate-200 rounded-lg p-3 max-h-48 overflow-y-auto">
                    {AVAILABLE_EVENTS.map(event => (
                      <label key={event.id} className="flex items-center space-x-2 cursor-pointer hover:bg-slate-50 p-1 rounded">
                        <input 
                          type="checkbox" 
                          className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                          checked={selectedEvents.includes(event.id)}
                          onChange={() => toggleEvent(event.id)}
                        />
                        <span className="text-sm text-slate-600">{event.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <Button type="submit" className="w-full">
                  <Plus className="w-4 h-4 mr-2" /> Adicionar Webhook
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>

        {/* List Column */}
        <div className="lg:col-span-2 space-y-4">
          <h2 className="text-lg font-semibold">Webhooks Ativos</h2>
          {webhooks.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-xl border border-slate-200 border-dashed text-slate-400">
              <Webhook className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>Nenhum webhook configurado para esta instância.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {webhooks.map(webhook => (
                <Card key={webhook.id}>
                  <div className="p-4 flex items-start justify-between">
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <span className="font-mono text-xs bg-slate-100 px-2 py-1 rounded text-slate-600">POST</span>
                        <span className="font-medium text-sm truncate max-w-md" title={webhook.url}>{webhook.url}</span>
                      </div>
                      <div className="flex flex-wrap gap-2 mt-2">
                        {webhook.events.map(event => (
                          <span key={event} className="text-xs bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full border border-emerald-100">
                            {AVAILABLE_EVENTS.find(e => e.id === event)?.label || event}
                          </span>
                        ))}
                      </div>
                    </div>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="text-slate-400 hover:text-red-600"
                      onClick={() => deleteWebhook(webhook.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function PlansView() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [isCreating, setIsCreating] = useState(false);
  const [editingPlan, setEditingPlan] = useState<Plan | null>(null);
  const [formData, setFormData] = useState({ name: '', max_instances: 1, price: 0 });

  useEffect(() => {
    fetchPlans();
  }, []);

  const fetchPlans = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/admin/plans', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      setPlans(data);
    } catch (error) {
      console.error('Failed to fetch plans', error);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    
    try {
      if (editingPlan) {
        await fetch(`/api/admin/plans/${editingPlan.id}`, {
          method: 'PUT',
          headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(formData),
        });
      } else {
        await fetch('/api/admin/plans', {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(formData),
        });
      }
      
      fetchPlans();
      setIsCreating(false);
      setEditingPlan(null);
      setFormData({ name: '', max_instances: 1, price: 0 });
    } catch (error) {
      console.error('Failed to save plan', error);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir este plano?')) return;
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/admin/plans/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (!res.ok) {
        const error = await res.json();
        alert(error.error || 'Erro ao excluir plano');
        return;
      }
      
      setPlans(plans.filter(p => p.id !== id));
    } catch (error) {
      console.error('Failed to delete plan', error);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Planos</h1>
          <p className="text-slate-500 mt-1">Gerencie os planos de assinatura.</p>
        </div>
        <Button onClick={() => { setIsCreating(true); setEditingPlan(null); setFormData({ name: '', max_instances: 1, price: 0 }); }}>
          <Plus className="w-4 h-4 mr-2" />
          Novo Plano
        </Button>
      </div>

      {(isCreating || editingPlan) && (
        <Card>
          <CardHeader>
            <CardTitle>{editingPlan ? 'Editar Plano' : 'Novo Plano'}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">Nome do Plano</label>
                  <Input 
                    value={formData.name} 
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })} 
                    required 
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">Max. Instâncias</label>
                  <Input 
                    type="number"
                    value={formData.max_instances} 
                    onChange={(e) => setFormData({ ...formData, max_instances: parseInt(e.target.value) })} 
                    required 
                    min="1"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">Preço (R$)</label>
                  <Input 
                    type="number"
                    value={formData.price} 
                    onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) })} 
                    required 
                    min="0"
                    step="0.01"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-3">
                <Button type="button" variant="ghost" onClick={() => { setIsCreating(false); setEditingPlan(null); }}>Cancelar</Button>
                <Button type="submit">Salvar</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {plans.map(plan => (
          <Card key={plan.id}>
            <CardContent className="p-6">
              <div className="flex justify-between items-start mb-4">
                <div className="p-3 bg-indigo-100 text-indigo-600 rounded-lg">
                  <CreditCard className="w-6 h-6" />
                </div>
                <div className="flex space-x-1">
                  <Button 
                    variant="ghost" 
                    size="sm"
                    onClick={() => {
                      setEditingPlan(plan);
                      setFormData({ name: plan.name, max_instances: plan.max_instances, price: plan.price });
                      setIsCreating(false);
                    }}
                  >
                    <Edit className="w-4 h-4" />
                  </Button>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="text-red-500 hover:text-red-600"
                    onClick={() => handleDelete(plan.id)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
              <h3 className="text-xl font-bold text-slate-900">{plan.name}</h3>
              <div className="mt-4 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Instâncias:</span>
                  <span className="font-medium">{plan.max_instances}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Preço:</span>
                  <span className="font-medium">R$ {plan.price.toFixed(2)}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

function UsersView() {
  const [users, setUsers] = useState<User[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [isCreating, setIsCreating] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [formData, setFormData] = useState({ name: '', email: '', password: '', plan_id: '' });

  useEffect(() => {
    fetchUsers();
    fetchPlans();
  }, []);

  const fetchUsers = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/admin/users', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      setUsers(data);
    } catch (error) {
      console.error('Failed to fetch users', error);
    }
  };

  const fetchPlans = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/admin/plans', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      setPlans(data);
    } catch (error) {
      console.error('Failed to fetch plans', error);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    
    try {
      if (editingUser) {
        await fetch(`/api/admin/users/${editingUser.id}`, {
          method: 'PUT',
          headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(formData),
        });
      } else {
        await fetch('/api/admin/users', {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(formData),
        });
      }
      
      fetchUsers();
      setIsCreating(false);
      setEditingUser(null);
      setFormData({ name: '', email: '', password: '', plan_id: '' });
    } catch (error) {
      console.error('Failed to save user', error);
      alert('Erro ao salvar usuário. Verifique se o email já existe.');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir este usuário?')) return;
    try {
      const token = localStorage.getItem('token');
      await fetch(`/api/admin/users/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      setUsers(users.filter(u => u.id !== id));
    } catch (error) {
      console.error('Failed to delete user', error);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Clientes</h1>
          <p className="text-slate-500 mt-1">Gerencie os usuários do sistema.</p>
        </div>
        <Button onClick={() => { 
          setIsCreating(true); 
          setEditingUser(null); 
          setFormData({ name: '', email: '', password: '', plan_id: plans[0]?.id || '' }); 
        }}>
          <Plus className="w-4 h-4 mr-2" />
          Novo Cliente
        </Button>
      </div>

      {(isCreating || editingUser) && (
        <Card>
          <CardHeader>
            <CardTitle>{editingUser ? 'Editar Cliente' : 'Novo Cliente'}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">Nome</label>
                  <Input 
                    value={formData.name} 
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })} 
                    required 
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">Email</label>
                  <Input 
                    type="email"
                    value={formData.email} 
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })} 
                    required 
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">Senha {editingUser && '(Deixe em branco para manter)'}</label>
                  <Input 
                    type="password"
                    value={formData.password} 
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })} 
                    required={!editingUser}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">Plano</label>
                  <select 
                    className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                    value={formData.plan_id}
                    onChange={(e) => setFormData({ ...formData, plan_id: e.target.value })}
                    required
                  >
                    <option value="">Selecione um plano</option>
                    {plans.map(plan => (
                      <option key={plan.id} value={plan.id}>{plan.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-3">
                <Button type="button" variant="ghost" onClick={() => { setIsCreating(false); setEditingUser(null); }}>Cancelar</Button>
                <Button type="submit">Salvar</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-500 font-medium border-b border-slate-200">
            <tr>
              <th className="px-6 py-4">Nome</th>
              <th className="px-6 py-4">Email</th>
              <th className="px-6 py-4">Plano</th>
              <th className="px-6 py-4 text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.map(user => (
              <tr key={user.id} className="hover:bg-slate-50">
                <td className="px-6 py-4 font-medium text-slate-900">{user.name}</td>
                <td className="px-6 py-4 text-slate-500">{user.email}</td>
                <td className="px-6 py-4">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-50 text-indigo-700">
                    {user.plan_name || 'Sem plano'}
                  </span>
                </td>
                <td className="px-6 py-4 text-right space-x-2">
                  <button 
                    className="text-slate-400 hover:text-slate-600"
                    onClick={() => {
                      setEditingUser(user);
                      setFormData({ 
                        name: user.name, 
                        email: user.email, 
                        password: '', 
                        plan_id: user.plan_id || '' 
                      });
                      setIsCreating(false);
                    }}
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  <button 
                    className="text-slate-400 hover:text-red-600"
                    onClick={() => handleDelete(user.id)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function TeamView() {
  const [members, setMembers] = useState<User[]>([]);
  const [isCreating, setIsCreating] = useState(false);
  const [formData, setFormData] = useState({ name: '', email: '', password: '' });

  useEffect(() => {
    fetchMembers();
  }, []);

  const fetchMembers = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/team', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      setMembers(data);
    } catch (error) {
      console.error('Failed to fetch team members', error);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    
    try {
      await fetch('/api/team', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData),
      });
      
      fetchMembers();
      setIsCreating(false);
      setFormData({ name: '', email: '', password: '' });
    } catch (error) {
      console.error('Failed to create member', error);
      alert('Erro ao criar membro. Verifique se o email já existe.');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir este membro?')) return;
    try {
      const token = localStorage.getItem('token');
      await fetch(`/api/team/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      setMembers(members.filter(m => m.id !== id));
    } catch (error) {
      console.error('Failed to delete member', error);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Equipe</h1>
          <p className="text-slate-500 mt-1">Gerencie os membros da sua equipe.</p>
        </div>
        <Button onClick={() => setIsCreating(true)}>
          <Plus className="w-4 h-4 mr-2" />
          Novo Membro
        </Button>
      </div>

      {isCreating && (
        <Card>
          <CardHeader>
            <CardTitle>Novo Membro</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">Nome</label>
                  <Input 
                    value={formData.name} 
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })} 
                    required 
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">Email</label>
                  <Input 
                    type="email"
                    value={formData.email} 
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })} 
                    required 
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">Senha</label>
                  <Input 
                    type="password"
                    value={formData.password} 
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })} 
                    required
                  />
                </div>
              </div>
              <div className="flex justify-end gap-3">
                <Button type="button" variant="ghost" onClick={() => setIsCreating(false)}>Cancelar</Button>
                <Button type="submit">Salvar</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-500 font-medium border-b border-slate-200">
            <tr>
              <th className="px-6 py-4">Nome</th>
              <th className="px-6 py-4">Email</th>
              <th className="px-6 py-4">Função</th>
              <th className="px-6 py-4 text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {members.map(member => (
              <tr key={member.id} className="hover:bg-slate-50">
                <td className="px-6 py-4 font-medium text-slate-900">{member.name}</td>
                <td className="px-6 py-4 text-slate-500">{member.email}</td>
                <td className="px-6 py-4">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
                    Membro
                  </span>
                </td>
                <td className="px-6 py-4 text-right">
                  <button 
                    className="text-slate-400 hover:text-red-600"
                    onClick={() => handleDelete(member.id)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function SettingsView() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Configurações</h1>
        <p className="text-slate-500 mt-1">Gerencie suas preferências.</p>
      </div>
      
      <Card>
        <CardContent className="p-6">
          <p className="text-slate-500">Configurações gerais do sistema estarão disponíveis em breve.</p>
        </CardContent>
      </Card>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

function AppContent() {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <AuthenticatedApp /> : <LoginPage />;
}
