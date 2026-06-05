# ⚡ QUICK START - Começar em 30 minutos

**Objetivo:** Ter o sistema Lean rodando localmente em 30 minutos  
**Pré-requisitos:** Node.js, npm, git, VS Code

---

## ✅ PASSO 1: Clonar e Preparar (5 minutos)

```bash
# Terminal - Na pasta do projeto
cd C:\Users\rphll\OneDrive\Desktop\OS

# Garantir que está na branch correta
git branch

# Instalar dependências se precisar
npm install
cd frontend && npm install && cd ..
```

---

## ✅ PASSO 2: Copiar Arquivos Backend (3 minutos)

Copiar 3 arquivos para `src/modules/reliability/`:

1. **failure-history.entity.ts**
   ```
   De: Este projeto
   Para: src/modules/reliability/domain/entities/failure-history.entity.ts
   ```

2. **failure-analysis.dto.ts**
   ```
   De: Este projeto
   Para: src/modules/reliability/application/dto/failure-analysis.dto.ts
   ```

3. **reliability-analysis.service.ts**
   ```
   De: Este projeto
   Para: src/modules/reliability/application/services/reliability-analysis.service.ts
   ```

---

## ✅ PASSO 3: Copiar Arquivos Frontend (3 minutos)

Copiar 7 arquivos para `frontend/src/`:

1. **Páginas:**
   ```
   frontend/src/pages/reliability/dashboard/reliability-dashboard.page.tsx
   frontend/src/pages/rca/create/rca-create.page.tsx
   frontend/src/pages/rca/list/rca-list.page.tsx
   ```

2. **Componentes:**
   ```
   frontend/src/widgets/reliability/reliability-metrics-card.tsx
   frontend/src/widgets/reliability/charts.tsx
   frontend/src/widgets/reliability/reliability-widgets.module.css
   frontend/src/widgets/reliability/index.ts
   ```

---

## ✅ PASSO 4: Adicionar Rotas (5 minutos)

Editar `frontend/src/app/router/app-router.tsx`:

```tsx
// Adicionar imports
import { ReliabilityDashboardPage } from '@/pages/reliability/dashboard/reliability-dashboard.page';
import { RCACreatePage } from '@/pages/rca/create/rca-create.page';
import { RCAListPage } from '@/pages/rca/list/rca-list.page';

// Adicionar rotas dentro do <Routes>
<Route path="/reliability" element={<ReliabilityDashboardPage />} />
<Route path="/rca" element={<RCAListPage />} />
<Route path="/rca/create" element={<RCACreatePage />} />
```

---

## ✅ PASSO 5: Adicionar Navegação (3 minutos)

Editar `frontend/src/widgets/navigation/navigation-items.tsx`:

```tsx
// Adicionar ao menu de navegação
{
  label: 'Confiabilidade',
  href: '/reliability',
  icon: 'TrendingUp'
},
{
  label: 'RCA',
  href: '/rca',
  icon: 'Search'
}
```

---

## ✅ PASSO 6: Corrigir Prisma (2 minutos)

Editar `prisma/schema.prisma`:

```prisma
datasource db {
  provider = "postgresql"  // ← MUDAR DE "sqlite"
  url      = env("DATABASE_URL")
}
```

Executar:
```bash
npx prisma generate
```

---

## ✅ PASSO 7: Testar Localmente (9 minutos)

```bash
# Terminal 1 - Backend
npm run start:dev

# Terminal 2 - Frontend
cd frontend
npm run dev

# Abrir browser
http://localhost:5173

# Clicar em "Confiabilidade"
# Clicar em "RCA"
```

---

## ✅ RESULTADO ESPERADO

Você verá:

1. **Dashboard de Confiabilidade:**
   - 4 métricas (MTTR, MTBF, Disponibilidade, Confiabilidade)
   - Gráfico de Pareto
   - Ranking de Ativos
   - Análise ABC

2. **Página de RCA:**
   - Listagem de RCAs
   - Botão "Nova RCA"
   - Formulários (5 Porquês, Ishikawa, Árvore)

---

## 🎯 PRÓXIMOS PASSOS

### Imediato (HOJE):
- [ ] Copiar e testar arquivos
- [ ] Validar interfaces no browser
- [ ] Confirmar que não há erros

### ESTA SEMANA:
- [ ] Conectar com APIs reais
- [ ] Integrar dados de falhas
- [ ] Testar com dados reais

### PRÓXIMAS 2 SEMANAS:
- [ ] Implementar RCA Detail Page
- [ ] Deploy em staging
- [ ] Testes de integração

---

## 🚀 ATALHO ULTRA-RÁPIDO (< 5 minutos)

Se você só quer ver funcionando:

```bash
# Opção 1: Clonar direto
git clone <repo>
npm install
cd frontend && npm install && cd ..

# Opção 2: Copiar APENAS contas e widgets
# (ignora rotas por enquanto)

# Opção 3: Ver em staging se existir
# (perguntar ao arquiteto)
```

---

## ❌ COMMON ISSUES

### Erro: "Module not found"
```
Solução: Verificar paths em tsconfig.json
Arquivo: tsconfig.app.json
```

### Erro: "Prisma Client not generated"
```
Solução: Executar npx prisma generate
```

### Erro: "Port 5173 already in use"
```
Solução: npm run dev -- --port 5174
```

### Erro: "Routes not found"
```
Solução: Verificar imports em app-router.tsx
```

---

## 📞 AJUDA RÁPIDA

**Copiou os arquivos mas não funciona?**

1. Verificar Console (F12) para erros
2. Verificar Terminal para avisos
3. Confirmar todos 10 arquivos foram copiados
4. Confirmar rotas foram adicionadas
5. Limpar node_modules e reinstalar

**Dúvida sobre algum componente?**

Ver: `FRONTEND-IMPLEMENTATION-SUMMARY.md`

**Precisa integrar com API?**

Ver: `CHECKLIST-IMPLEMENTACAO-LEAN.md`

**Entender o porquê?**

Ver: `RESUMO-EXECUTIVO-AUDITORIA.md`

---

## ✨ BÔNUS: Customizar Rápido

### Mudar cores do gráfico:
```css
/* Arquivo: reliability-widgets.module.css */
.progressSuccess {
  background: #sua-cor-aqui;
}
```

### Mudar dados mock:
```tsx
/* Arquivo: reliability-dashboard.page.tsx */
const mockData = useMemo(() => ({
  metrics: {
    mttr: 120,  // ← Mudar aqui
    mtbf: 240,
    // ...
  }
}), []);
```

### Adicionar novo métrico:
```tsx
<ReliabilityMetricsCard
  label="Seu Métrico"
  value={95}
  unit="unidade"
  target={100}
  trend={5}
/>
```

---

## 🎊 CELEBRAÇÃO

Quando você vir aparecer:
- Métricas com números
- Gráficos animados
- Tabela de ativos
- Análise ABC

**= Você conseguiu! Parabéns! 🎉**

---

## 📊 TEMPO ESTIMADO POR PASSO

| Passo | Tarefa | Tempo | Acumulado |
|-------|--------|-------|-----------|
| 1 | Preparar | 5 min | 5 min |
| 2 | Backend | 3 min | 8 min |
| 3 | Frontend | 3 min | 11 min |
| 4 | Rotas | 5 min | 16 min |
| 5 | Navegação | 3 min | 19 min |
| 6 | Prisma | 2 min | 21 min |
| 7 | Testar | 9 min | 30 min |
| **TOTAL** | | | **30 min** |

---

## 🎯 O QUE VOCÊ TERÁ AO FINAL

✅ Dashboard de Confiabilidade rodando  
✅ Páginas de RCA criadas  
✅ Componentes Lean integrados  
✅ Interface visual linda  
✅ Dados mock carregando  
✅ Rotas funcionando  
✅ Pronto para integração com API

---

**Tempo Estimado:** 30 minutos  
**Dificuldade:** ⭐⭐ (Fácil)  
**Pronto para Produção:** Não (use staging primeiro)

---

**LET'S GO! 🚀**

Se ficar preso: Vê o arquivo `FRONTEND-IMPLEMENTATION-SUMMARY.md`

Sucesso!
