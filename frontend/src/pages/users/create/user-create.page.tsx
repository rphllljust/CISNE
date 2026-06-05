import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { httpClient } from '@/shared/api/http-client';
import { Alert, Button, Card, Input, PageHeader } from '@/shared/ui';

export default function UserCreatePage() {
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [department, setDepartment] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [role, setRole] = useState('ATTENDANT');

  const createMutation = useMutation({
    mutationFn: async (payload: any) => {
      const { data } = await httpClient.post('/users', payload);
      return data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['users'] });
      navigate('/users');
    }
  });

  const handleSubmit = () => {
    createMutation.mutate({ email, fullName, password, department, jobTitle, role });
  };

  return (
    <section className="page-grid">
      <PageHeader
        eyebrow="Usuarios"
        title="Novo Usuario"
        subtitle="Crie uma nova conta de acesso ao sistema"
        actions={<Button variant="secondary" onClick={() => navigate('/users')}>Voltar</Button>}
      />

      <Card>
        <div style={{ display: 'grid', gap: '1rem', gridTemplateColumns: '1fr 1fr' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, marginBottom: '0.25rem' }}>Nome Completo *</label>
            <Input value={fullName} onChange={(e: any) => setFullName(e.target.value)} placeholder="Ex: Joao Silva" />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, marginBottom: '0.25rem' }}>Email *</label>
            <Input type="email" value={email} onChange={(e: any) => setEmail(e.target.value)} placeholder="email@exemplo.com" />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, marginBottom: '0.25rem' }}>Senha *</label>
            <Input type="password" value={password} onChange={(e: any) => setPassword(e.target.value)} placeholder="Minimo 8 caracteres" />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, marginBottom: '0.25rem' }}>Departamento</label>
            <Input value={department} onChange={(e: any) => setDepartment(e.target.value)} placeholder="Ex: Operacoes" />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, marginBottom: '0.25rem' }}>Cargo</label>
            <Input value={jobTitle} onChange={(e: any) => setJobTitle(e.target.value)} placeholder="Ex: Tecnico" />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, marginBottom: '0.25rem' }}>Perfil *</label>
            <select value={role} onChange={(e: any) => setRole(e.target.value)}
              style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid #e5e7eb' }}>
              <option value="SUPER_ADMIN">Super Admin</option>
              <option value="OPERATIONS_MANAGER">Gerente Operacional</option>
              <option value="SUPERVISOR">Supervisor</option>
              <option value="TECHNICIAN">Tecnico</option>
              <option value="ATTENDANT">Atendente</option>
              <option value="FINANCIAL">Financeiro</option>
            </select>
          </div>
        </div>
      </Card>

      <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
        <Button variant="secondary" onClick={() => navigate('/users')}>Cancelar</Button>
        <Button onClick={handleSubmit} disabled={!fullName || !email || !password || createMutation.isPending}>
          {createMutation.isPending ? 'Criando...' : 'Criar Usuario'}
        </Button>
      </div>

      {createMutation.isError && (
        <Alert variant="danger" title="Erro" message={createMutation.error?.message ?? 'Erro ao criar usuario'} />
      )}
    </section>
  );
}
