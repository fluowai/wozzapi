export interface Instance {
  id: string;
  name: string;
  description?: string;
  status: 'active' | 'stopped' | 'connecting';
  events: string[];
  created_at?: string;
}

export interface Webhook {
  id: string;
  instance_id: string;
  url: string;
  events: string[];
  created_at?: string;
}

export interface Plan {
  id: string;
  name: string;
  max_instances: number;
  price: number;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'super_admin' | 'admin' | 'member';
  plan_id?: string;
  plan_name?: string;
  max_instances?: number;
  subscription_expires_at?: string;
  payment_method?: string;
}

export interface Ticket {
  id: string;
  subject: string;
  message: string;
  status: 'open' | 'closed' | 'answered';
  type?: 'bug' | 'question' | 'feature_request' | 'other';
  priority?: 'critical' | 'high' | 'medium' | 'low';
  sla_deadline?: string;
  ai_analysis?: string;
  admin_response?: string;
  created_at: string;
  user_name?: string;
  user_email?: string;
}

export const AVAILABLE_EVENTS = [
  { id: 'onMessage', label: 'Ao Receber Mensagem' },
  { id: 'onConnect', label: 'Ao Conectar' },
  { id: 'onDisconnect', label: 'Ao Desconectar' },
  { id: 'onQrCode', label: 'Gerar QR Code' },
  { id: 'onStatusChange', label: 'Mudança de Status' },
];
