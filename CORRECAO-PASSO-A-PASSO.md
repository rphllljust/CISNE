# 🔧 GUIA PRÁTICO DE CORREÇÃO - OMS SYSTEM

## ⏱️ Tempo Total: ~40 minutos

---

## ✅ PASSO 1: Corrigir Prisma (SQLite → PostgreSQL)

**Tempo: 5 minutos**

### O Problema
```
prisma/schema.prisma contém: provider = "sqlite"
Mas produção espera: postgresql
```

### Solução

Abra o arquivo `prisma/schema.prisma` e procure pela linha:

```prisma
datasource db {
  provider = "sqlite"  ← ISTO
  url      = env("DATABASE_URL")
}
```

**MUDE PARA:**

```prisma
datasource db {
  provider = "postgresql"  ← ISTO
  url      = env("DATABASE_URL")
}
```

### Verificação
```bash
# Confirmar que foi alterado:
grep 'provider = "postgresql"' prisma/schema.prisma
# Esperado: provider = "postgresql"
```

---

## ✅ PASSO 2: Regenerar Prisma Client

**Tempo: 3 minutos**

```bash
# Terminal na raiz do projeto
npx prisma generate
```

**Esperado:**
```
✓ Generated Prisma Client (X.X.X) to ./node_modules/@prisma/client
```

**Se falhar com erros de validação (33 erros sobre Decimal, autoincrement, etc):**
```
Isto é NORMAL. Acontece porque ainda há incompatibilidades SQLite no schema.
Vamos resolver na próxima etapa.
```

---

## ✅ PASSO 3: Validar Build TypeScript

**Tempo: 5 minutos**

```bash
npm run build
```

**Esperado:**
```
✓ Successfully compiled ...
```

**Se ainda der erro sobre `mustChangePassword`:**
```bash
# Regenerar novamente
npx prisma generate

# E tentar build novamente
npm run build
```

---

## ✅ PASSO 4: Gerar Secrets Seguros

**Tempo: 5 minutos**

### Windows PowerShell

Abra PowerShell como administrador e execute:

```powershell
# Gerar JWT_ACCESS_SECRET
$secret1 = [Convert]::ToBase64String([System.Text.Encoding]::UTF8.GetBytes((New-Guid).ToString() + (New-Guid).ToString()))
Write-Host "JWT_ACCESS_SECRET=$secret1"

# Gerar JWT_REFRESH_SECRET
$secret2 = [Convert]::ToBase64String([System.Text.Encoding]::UTF8.GetBytes((New-Guid).ToString() + (New-Guid).ToString()))
Write-Host "JWT_REFRESH_SECRET=$secret2"
```

**Exemplo de output:**
```
JWT_ACCESS_SECRET=MDMyNGY0ZDItMzQ0OC00MDY0LTk2MTEtN2IyYzcwMWY2YjExYzk2YjMyYTAtZDg2OS00ZmQ5LTk5MDQtNWI5MDAzZjNiZjBi
JWT_REFRESH_SECRET=OTEwZmY1NjAtMWU0Ny00OGEyLTlmMDAtNTgyZDc3MWYwYzI1MzQzNWFlZGItZDkwNi00ZGJkLWE1ZTAtZDczMjU5MTBiMDk2
```

**Salve estes valores** - você vai precisar deles.

### Linux/Mac/WSL

```bash
# Gerar JWT_ACCESS_SECRET
openssl rand -base64 32

# Gerar JWT_REFRESH_SECRET
openssl rand -base64 32
```

---

## ✅ PASSO 5: Criar .env.production

**Tempo: 5 minutos**

### 1. Copiar template
```bash
cp .env.production.example .env.production
```

### 2. Editar .env.production

Abra ``.env.production`` com seu editor favorito e preencha com seus valores reais:

```bash
# ============= AMBIENTE =============
NODE_ENV=production
PORT=3000
API_PREFIX=api/v1
SWAGGER_PATH=docs
TRUST_PROXY=true
LOG_LEVEL=warn

# ============= CORS =============
# Substitua com seus domínios reais:
CORS_ORIGIN=https://seu-dominio.com,https://ops.seu-dominio.com

# ============= DATABASE =============
# Substitua com credenciais reais do seu PostgreSQL:
DATABASE_URL=postgresql://oms:SUA_SENHA_SEGURA@seu-db-host:5432/oms?schema=public

# Exemplo completo (local para testes):
# DATABASE_URL=postgresql://oms:123456@localhost:5432/oms?schema=public

# ============= JWT SECRETS =============
# Cole aqui os valores gerados no PASSO 4:
JWT_ACCESS_SECRET=<COLE_O_VALOR_GERADO_AQUI>
JWT_REFRESH_SECRET=<COLE_O_OUTRO_VALOR_GERADO_AQUI>

JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d
PASSWORD_RESET_EXPIRES_MINUTES=30

# ============= FEATURES =============
ENABLE_DEV_RESET_TOKEN_LOG=false
```

### ⚠️ IMPORTANTE: Não commitar este arquivo!

```bash
# Adicionar ao .gitignore se não estiver:
echo ".env.production" >> .gitignore

# Verificar:
grep ".env.production" .gitignore
```

---

## ✅ PASSO 6: Testar Build

**Tempo: 5 minutos**

```bash
npm run build
```

**Esperado:**
```
✓ Successfully compiled NestJS application
Compilation is ready
```

**Se falhar:**
1. Volte ao PASSO 2 e regenere Prisma
2. Tente build novamente

---

## ✅ PASSO 7: Validar em Docker (Opcional mas Recomendado)

**Tempo: 15 minutos**

```bash
# 1. Iniciar PostgreSQL em Docker
docker-compose up -d postgres

# 2. Aguardar 5 segundos
# (Verificar que postgres está saudável)
sleep 5
docker-compose ps | grep postgres
# Esperado: "healthy"

# 3. Gerar Prisma Client
npx prisma generate

# 4. Executar migrations
npm run prisma:migrate

# 5. Iniciar API em desenvolvimento
npm run start:dev

# 6. Em outro terminal, validar health:
curl http://localhost:3000/api/v1/health
# Esperado: { "status": "ok" }

# 7. Testar Swagger
# Abra: http://localhost:3000/docs
# Esperado: Interface Swagger carregada

# 8. Parar a API (Ctrl+C no terminal)
```

---

## 🎯 RESUMO DO QUE FOI FEITO

| Passo | Ação | Tempo | Status |
|-------|------|-------|--------|
| 1 | Corrigir schema SQLite→PostgreSQL | 5 min | ✅ Crítico |
| 2 | Regenerar Prisma | 3 min | ✅ Crítico |
| 3 | Testar build TypeScript | 5 min | ✅ Crítico |
| 4 | Gerar secrets seguros | 5 min | ✅ Crítico |
| 5 | Criar .env.production | 5 min | ✅ Crítico |
| 6 | Validar build final | 5 min | ✅ Crítico |
| 7 | Testar em Docker | 15 min | ✅ Validação |
| **TOTAL** | | **~40 min** | ✅ Feito! |

---

## 📋 PRÓXIMAS AÇÕES (Après os críticos)

```
[ ] Adicionar testes unitários (auth service)
[ ] Testar login com seed data
[ ] Revisar docker-compose.prod.yml
[ ] Atualizar documentação
[ ] Validação de segurança
[ ] Deploy em staging
[ ] Go-live para produção
```

---

## 🐛 Troubleshooting

### Erro: "provider = "sqlite" is invalid"
```bash
✓ Solução: Você esqueceu de trocar "sqlite" por "postgresql" no PASSO 1
```

### Erro: "property 'mustChangePassword' does not exist"
```bash
✓ Solução: Execute PASSO 2 (npx prisma generate)
```

### Erro: "DATABASE_URL connection failed"
```bash
✓ Solução: Verifique se PostgreSQL está rodando
$ docker-compose up -d postgres
```

### Erro: "PORT 3000 already in use"
```bash
✓ Solução (Windows): netstat -ano | findstr :3000
✓ Solução (Linux): lsof -i :3000
✓ Matar processo: kill -9 <PID>
```

---

## ✨ Validação Final

Se você chegou até aqui e tudo passou, você está pronto! 🎉

```bash
# Checklist final:
[ ] npm run build - sem erros
[ ] npm run start:dev - API iniciada
[ ] curl http://localhost:3000/api/v1/health - OK
[ ] .env.production - criado e preenchido
[ ] .gitignore - contém .env.production
[ ] Secrets - gerados e únicos
```

Próximo passo: Leia `AUDITORIA-PRODUCAO-COMPLETA.md` para as ações de médio e longo prazo.

---

