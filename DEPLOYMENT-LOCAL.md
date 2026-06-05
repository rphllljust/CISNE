# 🚀 Deployment Local - OMS System

## Status: ✅ ONLINE

**Data Deploy**: 03/06/2026 12:15 AM  
**Status**: Healthy  
**Branch**: fix/producao-critical

---

## 📍 Endpoints Disponíveis

| Serviço | URL | Status |
|---------|-----|--------|
| **API Base** | http://localhost:3000/api/v1 | ✅ Healthy |
| **Swagger/Docs** | http://localhost:3000/docs | ✅ Disponível |
| **Health Check** | http://localhost:3000/api/v1/health | ✅ OK |
| **PostgreSQL** | localhost:5432 | ✅ Healthy |

---

## 🔑 Credenciais Padrão

### Database PostgreSQL
```
Host: localhost
Port: 5432
User: oms
Password: oms
Database: oms
```

### API Endpoints (sem auth necessária para health)
```bash
# Verificar saúde da API
curl http://localhost:3000/api/v1/health

# Acessar Swagger UI
Abra no navegador: http://localhost:3000/docs
```

---

## 🐳 Containers Rodando

```
oms-api      - API Node.js/NestJS ✅ Healthy
oms-postgres - PostgreSQL 16 ✅ Healthy
```

---

## 📊 Logs

```bash
# Ver logs da API
docker-compose logs -f oms-api

# Ver logs do PostgreSQL
docker-compose logs -f oms-postgres

# Ver logs de tudo
docker-compose logs -f
```

---

## ⚙️ Operações

### Parar a aplicação
```bash
docker-compose down
```

### Reiniciar a aplicação
```bash
docker-compose restart
```

### Limpar tudo (containers + volumes)
```bash
docker-compose down -v
```

### Rebuild após mudanças
```bash
docker-compose up -d --build
```

---

## ✅ Checklist de Validação

- [x] PostgreSQL rodando (healthy)
- [x] Migrations executadas com sucesso
- [x] API respondendo (health: ok)
- [x] Swagger acessível
- [x] Endpoints disponíveis
- [x] Database conectando

---

## 🎯 Próximas Ações

1. Acessar http://localhost:3000/docs para explorar endpoints
2. Fazer login/criar usuários via API
3. Testar fluxos de negócio
4. Validar integração com frontend (se houver)

---

## 📝 Notas

- Database é persistida em volume Docker (`postgres_data`)
- API reinicia automaticamente se falhar
- Migrations rodam automaticamente no startup

