# 🔴 AUDITORIA DE SEGURANÇA - ENVIO DE DADOS PARA TERCEIROS

## Resumo Executivo

Esta auditoria identificou **7 pontos críticos** onde a aplicação envia dados para serviços de terceiros. Alguns desses envios podem incluir informações sensíveis como mensagens do WhatsApp, dados de usuários e credenciais.

---

## ⚠️ PROBLEMAS CRÍTICOS ENCONTRADOS

### 1. 🔴 **SENTRY - Monitoramento de Erros (CRÍTICO)**

**Localização:** `backend/src/app.ts` e múltiplos arquivos

**Problema:** 
- O Sentry está configurado e captura exceções com dados extras
- **ENVIA MENSAGENS COMPLETAS DO WHATSAPP** para o serviço Sentry

**Arquivos Afetados:**
- `backend/src/app.ts:21` - Inicialização do Sentry
- `backend/src/services/WbotServices/wbotMessageListener.ts:1032` - Envia mensagem completa do WhatsApp
- `backend/src/services/WbotServices/wbotMessageListener.ts:526` - Envia objeto `msg` completo
- `backend/src/services/WbotServices/wbotMessageListener.ts:373` - Envia erros com dados extras

**Código Problemático:**
```typescript
// backend/src/services/WbotServices/wbotMessageListener.ts:1032
Sentry.setExtra("Mensagem", { BodyMsg: msg.message, msg, msgType });
Sentry.captureException(new Error("Novo Tipo de Mensagem em isValidMsg"));

// backend/src/services/WbotServices/wbotMessageListener.ts:526
Sentry.setExtra("ERR_WAPP_DOWNLOAD_MEDIA", { msg });
Sentry.captureException(new Error("ERR_WAPP_DOWNLOAD_MEDIA"));
```

**Dados Enviados:**
- Mensagens completas do WhatsApp (incluindo conteúdo)
- Objetos de mensagem completos (`msg`)
- Erros com contexto completo
- Metadados de mensagens

**Risco:** 🔴 **ALTO** - Mensagens privadas do WhatsApp sendo enviadas para terceiros

**Solução Recomendada:**
- Desabilitar Sentry ou configurar filtros para não enviar dados sensíveis
- Remover ou sanitizar dados antes de enviar para Sentry
- Usar variável de ambiente `SENTRY_DSN` vazia para desabilitar

---

### 2. 🔴 **GOOGLE ANALYTICS - Rastreamento de Usuários**

**Localização:** `frontend/src/components/GoogleAnalytics/index.js`

**Problema:**
- Google Analytics está ativo e rastreia todos os usuários
- Tag ID hardcoded: `G-VXMW3XS5BD`

**Código Problemático:**
```javascript
const ga4Tag = "G-VXMW3XS5BD";
gtag('config', ga4Tag, {
  'page_title': window.location.host
});
```

**Dados Enviados:**
- Hostname da instalação
- Páginas visitadas
- Comportamento do usuário
- Dados de sessão

**Risco:** 🟡 **MÉDIO** - Rastreamento de comportamento dos usuários

**Solução Recomendada:**
- Remover ou tornar opcional via configuração
- Permitir desabilitar via variável de ambiente

---

### 3. 🔴 **REGISTRO DE INSTALAÇÃO (TicketzOSSController)**

**Localização:** `backend/src/controllers/TicketzOSSController.ts`

**Problema:**
- Envia dados de registro para serviço externo configurado em `TICKETZ_REGISTRY_URL`
- Dados incluem informações de identificação da instalação

**Código Problemático:**
```typescript
const registryData = {
  hostname,
  name: req.body.name,
  whatsapp: req.body.whatsapp,
  email: process.env.EMAIL_ADDRESS || "admin@ticketz.host",
  version: GitInfo.tagName || GitInfo.branchName || GitInfo.commitHash
};

await axios.post(process.env.TICKETZ_REGISTRY_URL, registryData);
```

**Dados Enviados:**
- Hostname da instalação
- Nome da empresa/instalação
- Número de WhatsApp
- Email do administrador
- Versão do código

**Risco:** 🟡 **MÉDIO** - Informações de identificação sendo enviadas para terceiros

**Solução Recomendada:**
- Tornar opcional (já verifica se `TICKETZ_REGISTRY_URL` existe)
- Documentar claramente o que é enviado
- Permitir desabilitar completamente

---

### 4. 🔴 **WEBHOOK PIXTICKETZ (n8n)**

**Localização:** `frontend/src/components/PaymentGateways/PixTicketz/PixTicketzSettings.js:129`

**Problema:**
- Envia dados pessoais para webhook externo ao criar conta PixTicketz
- URL hardcoded: `https://n8n.ticke.tz/webhook/8ff6a058-ca7c-453f-87e7-0764974ad510`

**Código Problemático:**
```javascript
const r = await axios.post("https://n8n.ticke.tz/webhook/8ff6a058-ca7c-453f-87e7-0764974ad510", values, { timeout: 3000 });
```

**Dados Enviados:**
- Nome completo
- CNPJ
- Email
- Número de WhatsApp

**Risco:** 🔴 **ALTO** - Dados pessoais e empresariais sendo enviados para terceiros

**Solução Recomendada:**
- Tornar URL configurável via variável de ambiente
- Documentar claramente o propósito
- Adicionar consentimento explícito do usuário

---

### 5. 🟡 **SERVIÇOS DE GEOLOCALIZAÇÃO**

**Localização:** `frontend/src/helpers/loadCountries.js`

**Problema:**
- Faz chamadas para serviços externos de geolocalização
- Pode expor localização dos usuários

**Serviços Chamados:**
1. `https://cdn.jsdelivr.net/gh/dr5hn/countries-states-cities-database@master/json/countries.json` - Lista de países (OK)
2. `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}` - Reverse geocoding
3. `https://ipinfo.io/json` - Geolocalização por IP

**Dados Enviados:**
- Coordenadas GPS (se usuário permitir)
- Endereço IP

**Risco:** 🟡 **MÉDIO** - Exposição de localização

**Solução Recomendada:**
- Tornar opcional
- Usar serviço próprio ou cache local

---

### 6. 🟡 **VERIFICAÇÃO DE PAÍS (Dashboard)**

**Localização:** `frontend/src/pages/Dashboard/index.js:304`

**Problema:**
- Faz chamada para `ipapi.co` para detectar país do usuário

**Código Problemático:**
```javascript
fetch('https://ipapi.co/json/')
  .then(res => res.json())
  .then(data => {
    if (data.country === 'BR') {
      setSupportPix(true);
      setSupportIsBr(true);
    }
  });
```

**Dados Enviados:**
- Endereço IP do usuário

**Risco:** 🟡 **BAIXO-MÉDIO** - Exposição de IP para terceiros

**Solução Recomendada:**
- Usar detecção no backend ou cache local

---

### 7. 🟡 **VERIFICAÇÃO DE VERSÃO (wbot.ts)**

**Localização:** `backend/src/libs/wbot.ts:133`

**Problema:**
- Faz fetch para `https://waversion.ticke.tz` para verificar versão

**Código Problemático:**
```typescript
const res = await fetch("https://waversion.ticke.tz");
const version = await res.json();
```

**Dados Enviados:**
- Possivelmente IP do servidor (implícito)

**Risco:** 🟢 **BAIXO** - Apenas verificação de versão

**Solução Recomendada:**
- Tornar opcional ou usar cache

---

## 📋 RECOMENDAÇÕES GERAIS

### Ações Imediatas (Críticas):

1. **DESABILITAR SENTRY** ou configurar filtros rigorosos
   ```bash
   # No .env do backend, deixar vazio ou remover:
   SENTRY_DSN=
   ```

2. **REVISAR ENVIO DE MENSAGENS PARA SENTRY**
   - Remover `msg` completo dos `setExtra`
   - Enviar apenas IDs ou hashes, nunca conteúdo

3. **REVISAR WEBHOOK PIXTICKETZ**
   - Tornar URL configurável
   - Adicionar consentimento explícito

### Ações Recomendadas:

4. **DESABILITAR GOOGLE ANALYTICS** ou tornar opcional
5. **DOCUMENTAR** todos os serviços externos
6. **ADICIONAR CONFIGURAÇÕES** para desabilitar cada serviço
7. **IMPLEMENTAR POLÍTICA DE PRIVACIDADE** clara

---

## 🔍 CHECKLIST DE VERIFICAÇÃO

- [ ] Sentry desabilitado ou filtrado
- [ ] Google Analytics removido ou opcional
- [ ] Webhook PixTicketz configurável
- [ ] Registro TicketzOSS opcional e documentado
- [ ] Serviços de geolocalização opcionais
- [ ] Variáveis de ambiente documentadas
- [ ] Política de privacidade atualizada

---

## 📝 NOTAS ADICIONAIS

- A maioria dos serviços pode ser desabilitada via variáveis de ambiente
- Alguns serviços têm fallbacks, então podem falhar silenciosamente
- O Sentry é o maior risco, pois envia conteúdo de mensagens do WhatsApp
- Google Analytics rastreia todos os usuários do frontend

---

**Data da Auditoria:** 16/12/2025
**Versão Analisada:** Baseada no código atual do repositório

