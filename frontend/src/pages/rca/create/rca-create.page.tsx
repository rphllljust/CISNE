import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Alert,
  Breadcrumbs,
  Button,
  Input,
  PageHeader,
} from '@/shared/ui';
import { appRoutes } from '@/shared/constants/routes';

import '../../pages.css';

type RCAMethod = 'FIVE_WHYS' | 'ISHIKAWA' | 'FAULT_TREE';

interface FiveWhysStep {
  level: 1 | 2 | 3 | 4 | 5;
  question: string;
  answer: string;
}

/**
 * Página de criação de RCA (Root Cause Analysis)
 * Suporta 3 métodos: 5 Porquês, Ishikawa e Árvore de Falhas
 */
export function RCACreatePage(): React.JSX.Element {
  const navigate = useNavigate();
  const [method, setMethod] = useState<RCAMethod>('FIVE_WHYS');
  const [failureHistoryId, setFailureHistoryId] = useState('');
  const [problem, setProblem] = useState('');
  const [fiveWhysChain, setFiveWhysChain] = useState<FiveWhysStep[]>([
    { level: 1, question: 'Por quê?', answer: '' },
    { level: 2, question: 'Por quê?', answer: '' },
    { level: 3, question: 'Por quê?', answer: '' },
    { level: 4, question: 'Por quê?', answer: '' },
    { level: 5, question: 'Por quê?', answer: '' }
  ]);
  const [rootCause, setRootCause] = useState('');
  const [contributingFactors, setContributingFactors] = useState('');
  const [preventiveAction, setPreventiveAction] = useState('');
  const [correctiveAction, setCorrectiveAction] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleAddWhyLevel = (index: number, answer: string) => {
    const newChain = [...fiveWhysChain];
    if (!newChain[index]) {
      return;
    }

    newChain[index].answer = answer;
    setFiveWhysChain(newChain);
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      // Simular envio
      await new Promise((resolve) => setTimeout(resolve, 1000));

      // Redirecionar para lista de RCA
      navigate(appRoutes.rcaList);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="page-grid">
      <PageHeader
        eyebrow="Análise de Falhas"
        breadcrumbs={
          <Breadcrumbs
            items={[
              { label: 'Painel', to: appRoutes.dashboard },
              { label: 'RCA', to: '#' },
              { label: 'Novo' }
            ]}
          />
        }
        title="Análise de Causa Raiz (RCA)"
        subtitle="Identifique a causa fundamental das falhas usando metodologias estruturadas"
      />

      <div style={{ display: 'grid', gap: '24px' }}>
        {/* Informações Básicas */}
        <div
          style={{
            background: 'white',
            border: '1px solid #e5e7eb',
            borderRadius: '8px',
            padding: '20px'
          }}
        >
          <h2 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '16px', marginTop: 0 }}>
            Informações da Análise
          </h2>

          <div style={{ display: 'grid', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, marginBottom: '6px' }}>
                ID da Falha*
              </label>
              <Input
                type="text"
                placeholder="Selecione a falha a analisar"
                value={failureHistoryId}
                onChange={(e) => setFailureHistoryId(e.target.value)}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, marginBottom: '6px' }}>
                Descrição do Problema*
              </label>
              <textarea
                style={{
                  width: '100%',
                  minHeight: '100px',
                  padding: '12px',
                  borderRadius: '6px',
                  border: '1px solid #e5e7eb',
                  fontFamily: 'inherit',
                  fontSize: '14px'
                }}
                placeholder="Descreva o problema em detalhes"
                value={problem}
                onChange={(e) => setProblem(e.target.value)}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, marginBottom: '6px' }}>
                Método de Análise*
              </label>
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value as RCAMethod)}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  borderRadius: '6px',
                  border: '1px solid #e5e7eb',
                  fontSize: '14px',
                  fontFamily: 'inherit'
                }}
              >
                <option value="FIVE_WHYS">5 Porquês (Rápido e simples)</option>
                <option value="ISHIKAWA">Diagrama de Ishikawa (Colaborativo)</option>
                <option value="FAULT_TREE">Árvore de Falhas (Complexo)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Método: 5 Porquês */}
        {method === 'FIVE_WHYS' && (
          <div
            style={{
              background: 'white',
              border: '1px solid #e5e7eb',
              borderRadius: '8px',
              padding: '20px'
            }}
          >
            <h2 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '16px', marginTop: 0 }}>
              Análise dos 5 Porquês
            </h2>

            <div style={{ display: 'grid', gap: '20px' }}>
              {fiveWhysChain.map((step, idx) => (
                <div key={idx} style={{ borderLeft: '3px solid #3b82f6', paddingLeft: '16px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', marginBottom: '8px' }}>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        width: '28px',
                        height: '28px',
                        borderRadius: '50%',
                        background: '#dbeafe',
                        color: '#1e40af',
                        fontWeight: 600,
                        fontSize: '14px',
                        marginRight: '8px'
                      }}
                    >
                      {step.level}
                    </span>
                    <label style={{ fontSize: '14px', fontWeight: 500, margin: 0 }}>
                      {step.question} - {step.answer ? `✓ Respondido` : 'Pendente'}
                    </label>
                  </div>
                  <textarea
                    style={{
                      width: '100%',
                      minHeight: '80px',
                      padding: '12px',
                      borderRadius: '6px',
                      border: '1px solid #e5e7eb',
                      fontFamily: 'inherit',
                      fontSize: '14px'
                    }}
                    placeholder={`Responda: ${step.question}`}
                    value={step.answer}
                    onChange={(e) => handleAddWhyLevel(idx, e.target.value)}
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Método: Ishikawa */}
        {method === 'ISHIKAWA' && (
          <div
            style={{
              background: 'white',
              border: '1px solid #e5e7eb',
              borderRadius: '8px',
              padding: '20px'
            }}
          >
            <h2 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '16px', marginTop: 0 }}>
              Diagrama de Ishikawa (Espinha de Peixe)
            </h2>

            <Alert
              variant="info"
              title="Método Colaborativo"
              message="Identifique fatores em cada categoria que contribuem para o problema"
            />

            <div style={{ display: 'grid', gap: '16px', marginTop: '16px' }}>
              {['PESSOAS', 'PROCESSO', 'MATERIAIS', 'TECNOLOGIA', 'AMBIENTE', 'GESTÃO'].map(
                (category) => (
                  <div key={category}>
                    <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, marginBottom: '6px' }}>
                      {category}
                    </label>
                    <textarea
                      style={{
                        width: '100%',
                        minHeight: '60px',
                        padding: '12px',
                        borderRadius: '6px',
                        border: '1px solid #e5e7eb',
                        fontFamily: 'inherit',
                        fontSize: '14px'
                      }}
                      placeholder={`Fatores de ${category.toLowerCase()} que contribuem`}
                    />
                  </div>
                )
              )}
            </div>
          </div>
        )}

        {/* Método: Árvore de Falhas */}
        {method === 'FAULT_TREE' && (
          <div
            style={{
              background: 'white',
              border: '1px solid #e5e7eb',
              borderRadius: '8px',
              padding: '20px'
            }}
          >
            <h2 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '16px', marginTop: 0 }}>
              Árvore de Falhas (Fault Tree Analysis)
            </h2>

            <Alert
              variant="info"
              title="Análise Probabilística"
              message="Mapeie como múltiplas falhas se combinam para causar a falha crítica"
            />

            <div style={{ marginTop: '16px' }}>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, marginBottom: '6px' }}>
                Modos de Falha Potenciais
              </label>
              <textarea
                style={{
                  width: '100%',
                  minHeight: '100px',
                  padding: '12px',
                  borderRadius: '6px',
                  border: '1px solid #e5e7eb',
                  fontFamily: 'inherit',
                  fontSize: '14px'
                }}
                placeholder="Liste os diferentes caminhos que levam ao problema"
              />
            </div>
          </div>
        )}

        {/* Conclusões */}
        <div
          style={{
            background: 'white',
            border: '1px solid #e5e7eb',
            borderRadius: '8px',
            padding: '20px'
          }}
        >
          <h2 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '16px', marginTop: 0 }}>
            Conclusões e Ações
          </h2>

          <div style={{ display: 'grid', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, marginBottom: '6px' }}>
                Causa Raiz Identificada*
              </label>
              <textarea
                style={{
                  width: '100%',
                  minHeight: '80px',
                  padding: '12px',
                  borderRadius: '6px',
                  border: '1px solid #e5e7eb',
                  fontFamily: 'inherit',
                  fontSize: '14px'
                }}
                placeholder="Qual é a causa fundamental (não sintoma)?"
                value={rootCause}
                onChange={(e) => setRootCause(e.target.value)}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, marginBottom: '6px' }}>
                Fatores Contribuintes
              </label>
              <textarea
                style={{
                  width: '100%',
                  minHeight: '60px',
                  padding: '12px',
                  borderRadius: '6px',
                  border: '1px solid #e5e7eb',
                  fontFamily: 'inherit',
                  fontSize: '14px'
                }}
                placeholder="Outros fatores que contribuíram"
                value={contributingFactors}
                onChange={(e) => setContributingFactors(e.target.value)}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, marginBottom: '6px' }}>
                Ação Preventiva*
              </label>
              <textarea
                style={{
                  width: '100%',
                  minHeight: '60px',
                  padding: '12px',
                  borderRadius: '6px',
                  border: '1px solid #e5e7eb',
                  fontFamily: 'inherit',
                  fontSize: '14px'
                }}
                placeholder="Como evitar que isso aconteça novamente?"
                value={preventiveAction}
                onChange={(e) => setPreventiveAction(e.target.value)}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, marginBottom: '6px' }}>
                Ação Corretiva*
              </label>
              <textarea
                style={{
                  width: '100%',
                  minHeight: '60px',
                  padding: '12px',
                  borderRadius: '6px',
                  border: '1px solid #e5e7eb',
                  fontFamily: 'inherit',
                  fontSize: '14px'
                }}
                placeholder="Ações imediatas para resolver o problema"
                value={correctiveAction}
                onChange={(e) => setCorrectiveAction(e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* Botões */}
        <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
          <Button variant="secondary" onClick={() => navigate(appRoutes.rcaList)}>
            Cancelar
          </Button>
          <Button
            onClick={() => void handleSubmit()}
            disabled={isSubmitting || !failureHistoryId || !problem || !rootCause}
            style={{ opacity: isSubmitting ? 0.6 : 1 }}
          >
            {isSubmitting ? 'Salvando...' : 'Salvar RCA'}
          </Button>
        </div>
      </div>
    </section>
  );
}
