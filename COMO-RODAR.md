# 🚀 COMO RODAR O SISTEMA

## ⚠️ PROBLEMA ENCONTRADO

**Erro:** `ERR_CONNECTION_REFUSED` ao acessar `192.168.1.89`

**Causa:** Frontend tentando acessar backend em localhost enquanto acesso é de outra máquina

**Solução:** Configurar para acesso remoto

---

## 🔧 SETUP PARA DESENVOLVIMENTO LOCAL

### 1. Backend (Porta 3000)

```bash
cd c:\Users\rphll\OneDrive\Desktop\OS

# Instalar dependências
npm install

# Rodar migrations do banco de dados (primeira vez)
npm run db:migrate

# Iniciar servidor (modo desenvolvimento)
npm run dev
```

**Resultado esperado:**
```
✅ Server listening on port 3000
✅ Swagger docs available at http://localhost:3000/api/v1/docs
```

---

### 2. Frontend (Porta 5173)

```bash
cd c:\Users\rphll\OneDrive\Desktop\OS\frontend

# Instalar dependências
npm install

# Iniciar dev server
npm run dev
```

**Resultado esperado:**
```
✅ VITE v5.x.x  ready in xxx ms
✅ ➜  Local:   http://localhost:5173/
✅ ➜  Press q to quit
```

---

## 🌐 ACESSO REMOTO (De outra máquina)

Se você quer acessar o sistema de outra máquina na rede (ex: `192.168.1.89`):

### Passo 1: Atualizar configuração do Backend

**Arquivo:** `.env`

```env
# Adicione seu IP à lista de CORS_ORIGIN
CORS_ORIGIN=http://localhost:5173,http://*:5173,http://192.168.1.89:*
```

### Passo 2: Atualizar configuração do Frontend

**Arquivo:** `frontend/.env.local` (criar se não existir)

```env
VITE_APP_NAME=CISNE RONDONIA COMERCIO E SERVICOS
VITE_APP_ENV=development
VITE_API_BASE_URL=/api/v1
VITE_PROXY_TARGET=http://192.168.1.89:3000
```

### Passo 3: Rodar os servidores

**Terminal 1 - Backend:**
```bash
cd c:\Users\rphll\OneDrive\Desktop\OS
npm run dev
```

**Terminal 2 - Frontend:**
```bash
cd c:\Users\rphll\OneDrive\Desktop\OS\frontend
npm run dev
```

### Passo 4: Acessar

Abra o navegador e acesse:
```
http://192.168.1.89:5173
```

---

## 🔍 VERIFICAR STATUS

### Backend rodando?

```bash
# Windows
netstat -ano | findstr ":3000"

# Ou teste a API
curl http://192.168.1.89:3000/api/v1/health
```

**Resposta esperada:**
```json
{"status":"ok"}
```

### Frontend rodando?

```bash
# Verificar se porta 5173 está em uso
netstat -ano | findstr ":5173"
```

### CORS funcionando?

Abra o DevTools do navegador (F12) → Console e veja se há erros CORS

---

## 🐛 TROUBLESHOOTING

### Erro: "Conexão recusada em 192.168.1.89:3000"

**Soluções:**
1. ✅ Verificar se backend está rodando: `npm run dev` na raiz
2. ✅ Verificar firewall do Windows - pode estar bloqueando porta 3000
3. ✅ Verificar CORS_ORIGIN no `.env` - deve incluir seu IP
4. ✅ Usar `http://127.0.0.1` se estiver na mesma máquina

### Erro: "CORS bloqueado"

**Solução:**
```env
# No .env do backend, adicione:
CORS_ORIGIN=http://192.168.1.89:*
```

### Erro: "ERR_PROXY"

**Solução:**
```env
# No frontend/.env.local, aponte para o IP correto:
VITE_PROXY_TARGET=http://192.168.1.89:3000
```

---

## 📋 CHECKLIST

- [ ] Backend rodando na porta 3000
- [ ] Frontend rodando na porta 5173
- [ ] `.env` do backend com CORS configurado
- [ ] `.env.local` do frontend com proxy correto
- [ ] Firewall permitindo portas 3000 e 5173
- [ ] Banco de dados PostgreSQL rodando
- [ ] Migrations aplicadas (`npm run db:migrate`)

---

## 🚀 PRÓXIMOS PASSOS

Depois de rodar:

1. **Abra** http://192.168.1.89:5173
2. **Faça login** com credenciais de teste
3. **Teste os módulos:**
   - ✅ Vehicles (Veículos)
   - ✅ Drivers (Motoristas)
   - ✅ Costs (Custos)
   - ✅ Measurements (Medições)
   - ✅ Gloss (Glosas)
   - ✅ Schedules (Agenda)

---

## 📞 SUPORTE

Se encontrar problemas:

1. Verifique os logs no terminal do backend
2. Abra DevTools (F12) → Console para erros no frontend
3. Verifique `.env` e `.env.local`
4. Teste com curl: `curl http://192.168.1.89:3000/api/v1/health`

---

**Data:** 05 de Junho de 2026  
**Sistema:** OMS (Operations Management System)  
**Status:** ✅ Pronto para rodar
