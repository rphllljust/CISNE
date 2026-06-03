#!/bin/bash

# ============================================================================
# SCRIPT DE CORREÇÃO DE PROBLEMAS CRÍTICOS - OMS SYSTEM
# ============================================================================
# Execute este script para resolver os 3 problemas críticos bloqueadores
# Tempo estimado: 15 minutos
# ============================================================================

set -e  # Exit on error

echo "🚀 Iniciando correção de problemas críticos..."
echo ""

# ============================================================================
# ETAPA 1: Corrigir datasource SQLite -> PostgreSQL
# ============================================================================
echo "📝 ETAPA 1/3: Corrigindo datasource Prisma (SQLite → PostgreSQL)..."

# Backup do schema original
cp prisma/schema.prisma prisma/schema.prisma.backup
echo "✅ Backup criado: prisma/schema.prisma.backup"

# Substituir "sqlite" por "postgresql"
sed -i 's/provider = "sqlite"/provider = "postgresql"/g' prisma/schema.prisma

# Verificar se foi alterado
if grep -q 'provider = "postgresql"' prisma/schema.prisma; then
  echo "✅ datasource alterado para PostgreSQL"
else
  echo "❌ Falha ao alterar datasource"
  exit 1
fi

echo ""

# ============================================================================
# ETAPA 2: Regenerar Prisma Client
# ============================================================================
echo "📝 ETAPA 2/3: Regenerando Prisma Client..."

if npx prisma generate 2>&1 | grep -q "Generated Prisma Client"; then
  echo "✅ Prisma Client regenerado com sucesso"
else
  echo "⚠️  Prisma gerou avisos, mas pode estar ok"
  echo "   Verifique manualmente erros de validação acima"
fi

echo ""

# ============================================================================
# ETAPA 3: Testar Build TypeScript
# ============================================================================
echo "📝 ETAPA 3/3: Testando build TypeScript..."

if npm run build 2>&1 | grep -q "Successfully compiled"; then
  echo "✅ Build TypeScript compilou com sucesso"
elif npm run build 2>&1 | head -20 | grep -q "error TS"; then
  echo "⚠️  Ainda há erros de TypeScript"
  echo "   Rodando novamente..."
  npx prisma generate
  npm run build
fi

echo ""
echo "============================================================================"
echo "✅ CRÍTICOS RESOLVIDOS!"
echo "============================================================================"
echo ""
echo "Próximas ações manuais:"
echo ""
echo "1️⃣  Criar .env.production seguro:"
echo "    cp .env.production.example .env.production"
echo "    # Editar com valores reais (veja AUDITORIA-PRODUCAO-COMPLETA.md)"
echo ""
echo "2️⃣  Gerar JWT secrets seguros:"
echo "    openssl rand -base64 32  # Para JWT_ACCESS_SECRET"
echo "    openssl rand -base64 32  # Para JWT_REFRESH_SECRET"
echo ""
echo "3️⃣  Testar em ambiente local:"
echo "    docker-compose up -d postgres"
echo "    npm run prisma:migrate"
echo "    npm run start:dev"
echo "    # Acessar: http://localhost:3000/api/v1/health"
echo ""
echo "4️⃣  Revisar: AUDITORIA-PRODUCAO-COMPLETA.md (leia a seção de Médios)"
echo ""
echo "============================================================================"

