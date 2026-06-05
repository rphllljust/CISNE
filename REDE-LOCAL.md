# 🌐 ACESSO REDE LOCAL - OMS System

**IP Local:** `192.168.1.89`  
**Status:** ✅ Pronto para acesso de qualquer máquina na rede

---

## 🚀 INICIAR O SISTEMA

### Opção 1: Script PowerShell (Recomendado)

```powershell
# Abra PowerShell como Administrator
# Navegue até a pasta do projeto
cd C:\Users\rphll\OneDrive\Desktop\OS

# Execute o script
.\START-LOCAL-NETWORK.ps1
```

### Opção 2: Script Batch

```batch
# Abra cmd.exe
# Navegue até a pasta do projeto
cd C:\Users\rphll\OneDrive\Desktop\OS

# Execute o batch
START-LOCAL-NETWORK.bat
```

### Opção 3: Manual (Dois Terminais)

**Terminal 1 - Backend:**
```bash
cd C:\Users\rphll\OneDrive\Desktop\OS
npm run dev
```

**Terminal 2 - Frontend:**
```bash
cd C:\Users\rphll\OneDrive\Desktop\OS\frontend
npm run dev
```

---

## 🌍 ACESSAR NA REDE LOCAL

Depois que o sistema iniciar, acesse de qualquer máquina na mesma rede:

### Frontend
```
http://192.168.1.89:5173
```

### Backend (API)
```
http://192.168.1.89:3000
```

### Swagger Documentation
```
http://192.168.1.89:3000/api/v1/docs
```

---

## 📋 O QUE CADA SCRIPT FAZ

### START-LOCAL-NETWORK.ps1
- ✅ Detecta IP local automaticamente
- ✅ Inicia Backend em nova janela
- ✅ Aguarda backend inicializar
- ✅ Inicia Frontend em outra janela
- ✅ Exibe URLs de acesso
- ✅ Mostra PIDs dos processos

### START-LOCAL-NETWORK.bat
- ✅ Similar ao PowerShell
- ✅ Detecta IP automaticamente
- ✅ Mais compatível com Windows antigo
- ✅ Exibe informações claras

---

## 🔧 CONFIGURAÇÕES APLICADAS

### Backend (.env)
```env
PORT=3000
LISTEN_HOST=0.0.0.0          # Escuta em todas as interfaces
CORS_ORIGIN=...,http://192.168.1.89:*,...  # Aceita CORS de qualquer porta em 192.168.1.89
```

### Frontend (frontend/.env.local)
```env
VITE_PROXY_TARGET=http://192.168.1.89:3000  # Proxy para backend remoto
```

---

## ✅ VERIFICAÇÃO

### Backend está rodando?
```bash
# Teste a saúde da API
curl http://192.168.1.89:3000/api/v1/health

# Ou abra no navegador
http://192.168.1.89:3000/api/v1/health
```

**Resposta esperada:**
```json
{"status":"ok"}
```

### Frontend está rodando?
```
Abra no navegador: http://192.168.1.89:5173
```

### Swagger disponível?
```
http://192.168.1.89:3000/api/v1/docs
```

---

## 📱 ACESSO DE DIFERENTES MÁQUINAS

### De outro computador na rede WiFi
```
http://192.168.1.89:5173
```

### De um celular na mesma rede
```
http://192.168.1.89:5173
```

### De uma máquina virtual
```
http://192.168.1.89:5173
```

### Localhost (mesma máquina)
```
http://localhost:5173
```

---

## 🚨 TROUBLESHOOTING

### Erro: "Conexão recusada"

**Solução:**
1. ✅ Verificar se ambos os servidores estão rodando
2. ✅ Verificar firewall do Windows
3. ✅ Verificar se IP está correto: `ipconfig | findstr "IPv4"`
4. ✅ Testar com curl: `curl http://192.168.1.89:3000/api/v1/health`

### Erro: "CORS bloqueado"

**Solução:**
1. ✅ Verificar `.env` do backend
2. ✅ Confirmar que CORS_ORIGIN inclui seu IP
3. ✅ Reiniciar backend

### Erro: "Porta em uso"

**Solução:**
1. ✅ Porta 3000: `netstat -ano | findstr ":3000"` e matar processo
2. ✅ Porta 5173: `netstat -ano | findstr ":5173"` e matar processo
3. ✅ Ou usar ports diferentes em .env

### Erro: "Não consegue conectar ao banco de dados"

**Solução:**
1. ✅ Verificar se PostgreSQL está rodando
2. ✅ Verificar DATABASE_URL em .env
3. ✅ Executar migrations: `npm run db:migrate`

---

## 🔐 CREDENCIAIS DE TESTE

Use as seguintes credenciais para fazer login:

```
Email: admin@example.com
Senha: Admin@123456
```

Ou outras credenciais conforme seedado no banco de dados.

---

## 📊 PORTAS UTILIZADAS

```
3000  → Backend (NestJS)
5173  → Frontend (Vite)
5432  → PostgreSQL (local)
```

Se precisar mudar:
- Backend: Alterar `PORT` em `.env`
- Frontend: Alterar porta em `vite.config.ts`

---

## 🎯 PRÓXIMOS PASSOS

Depois de acessar:

1. **Faça Login**
   - Use credenciais de teste
   - Ou crie novo usuário

2. **Teste os Módulos**
   - ✅ Vehicles (Veículos)
   - ✅ Drivers (Motoristas)
   - ✅ Costs (Custos)
   - ✅ Measurements (Medições)
   - ✅ Gloss (Glosas)
   - ✅ Schedules (Agenda)
   - ✅ Service Orders (Ordens de Serviço)

3. **Verifique as Funcionalidades**
   - ✅ CRUD (Create, Read, Update, Delete)
   - ✅ Filtros e Busca
   - ✅ DataTables
   - ✅ Formulários
   - ✅ Modais

---

## 📞 SUPORTE

Se encontrar problemas:

1. **Verificar logs do backend:**
   - Terminal do backend mostrará erros

2. **Verificar logs do frontend:**
   - DevTools (F12) → Console

3. **Testar API diretamente:**
   ```bash
   curl http://192.168.1.89:3000/api/v1/health
   curl http://192.168.1.89:3000/api/v1/users
   ```

4. **Verificar configurações:**
   - `.env` (backend)
   - `frontend/.env.local` (frontend)

---

## 📝 INFORMAÇÕES DO SISTEMA

```
Sistema:       OMS (Operations Management System)
Desenvolvedor: Cisne Serviços
Data:          05 de Junho de 2026
IP Local:      192.168.1.89
Backend Port:  3000
Frontend Port: 5173
Status:        ✅ PRONTO PARA REDE LOCAL
```

---

**Desenvolvido com ❤️ para funcionar em qualquer máquina da rede**
