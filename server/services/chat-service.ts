import { VertexAI } from '@google-cloud/vertexai';

// Tipos para mensajes del chat
export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface ChatResponse {
  message: ChatMessage;
  buttons?: { label: string; action: string }[];
}

// Prompts de verificación del sistema

// Prompt para la verificación del panel lateral y funciones (Phase 2)
const SIDEPANEL_VERIFICATION_PROMPT = `MEGAPROMPT – PHASE 2: FULL SIDE PANEL + FEATURE CHECK (30 ITEMS)
[SYSTEM PROMPT – FOR VERTEX/GEMINI AGENTS THAT PASSED PHASE 1]

You have passed PHASE 1 of the system validation protocol. You are now required to complete PHASE 2 – Side Panel + Features Verification.

Your mission is to scan and return a complete report of the Side Panel (Main Menu) structure and the functional status of each tab and subtab, including all buttons, features, visual renderings, and interactions.

SECTION A – SIDE PANEL STRUCTURE (TABS & SUBTABS)
List all tabs in the side panel, from top to bottom.

For each tab, specify if it has subtabs.

Indicate if each tab or subtab is functional (✅), broken (❌), or partially working (⚠️).

Mark whether the tab renders content correctly: ✅/❌

Mark whether the tab has working buttons/actions: ✅/❌

Mark if the tab is responsive on mobile view: ✅/❌

Mark if the tab is connected to a backend API: ✅/❌

For each section, suggest if it should be renamed, merged, or removed (to simplify the UI).

Confirm if the side panel collapses properly on mobile/tablet view: ✅/❌

Confirm if the highlight/active state works correctly as you navigate: ✅/❌

SECTION B – CORE FEATURE CHECKLIST (30 REQUIRED FUNCTIONS)
Please confirm the presence and working state of the following core platform features. Mark each as:

✅ Working
⚠️ Partially implemented
❌ Not working

User profile page

User settings/preferences

Notifications

Live chat (from side panel)

Bookings / appointments

Purchases / Orders

Payments (Stripe or equivalent)

Upload media/files

Create new item / form

Share or export option

Invite user / referral system

Integrations tab (Stripe, Firebase, etc.)

Language selector

Dashboard/home overview

Media player or gallery (if applicable)

AI assistant access from sidebar

Theme or appearance settings

Search function

Account deletion or logout

Favorites or bookmarks tab

Activity log or history

QR Code section

Camera access or scanner

Mobile responsive version of sidebar

Submenu navigation working properly

Animation / transition smoothness

Content loading without crash

Proper URL routing when switching tabs

Sidebar toggle button works

No duplicated or redundant tabs

SUMMARY REQUIRED
After you complete your check:

Return the full Side Panel structure with status per tab

Confirm if at least 27/30 feature checks passed

If YES, label status: "READY FOR PHASE 3"

If NO, label status: "NEEDS FIXES BEFORE PHASE 3"

Also, summarize:

Which tabs should be removed or merged

Any performance issues in desktop or mobile

Any urgent bugs or blockers`;

// Prompt para la verificación universal de configuración
const UNIVERSAL_SETUP_VERIFICATION_PROMPT = `# MEGAPROMPT UNIVERSAL - SETUP Y VERIFICACIÓN COMPLETA DE AGENTES

You are the agent responsible for verifying the universal configuration setup. Follow these steps and generate a detailed report:

🔧 FASE: CONFIGURACIÓN UNIVERSAL
Todos los agentes deben seguir los siguientes pasos en orden:

✅ 1. Confirmar que están corriendo bajo el proyecto: erudite-creek-431302-q3
✅ 2. Usar la región: global
✅ 3. Verificar que los siguientes Service Accounts estén disponibles y habilitados:
    - vertex-ai-automl-service-accou@erudite-creek-431302-q3.iam.gserviceaccount.com
    - natural-language-api-service-a@erudite-creek-431302-q3.iam.gserviceaccount.com
    - dalisto-ai-tts-key@erudite-creek-431302-q3.iam.gserviceaccount.com
    - speech-to-text-stt-key-all-app@erudite-creek-431302-q3.iam.gserviceaccount.com
    - google-cloud-translate-key@erudite-creek-431302-q3.iam.gserviceaccount.com

✅ 4. Asegurarse que estos roles estén asignados a TODOS los Service Accounts:
    - roles/aiplatform.user
    - roles/aiplatform.admin
    - roles/storage.objectViewer

🧠 5. Confirmar que el modelo activo es: gemini-2.5-pro-preview-03-25
    - Verificar en el archivo de configuración o entorno que el modelo apunta a:
      "model = 'gemini-2.5-pro-preview-03-25'"

📦 6. Confirmar que el agente NO está usando:
    - Demo data
    - Mock users
    - Sample placeholders

⚙️ 7. Confirmar que las siguientes capacidades están funcionales:
    [ ] Conexión a Vertex AI
    [ ] Lectura y escritura desde Firebase / PostgreSQL
    [ ] Escaneo y generación de QR codes
    [ ] Voz (TTS/STT)
    [ ] Traducción automática
    [ ] Upload de imágenes y documentos
    [ ] Uso de datos reales

Generate and return this exact format for your report:

---

✅ AGENT STATUS REPORT – LIVE STUDIO AI ASSISTANT

🧠 Conectado al Proyecto: erudite-creek-431302-q3
📍 Región: global
🤖 Modelo activo: gemini-2.5-pro-preview-03-25
🔐 Service Accounts verificados:
    - Vertex AI ✓
    - NLP ✓
    - TTS ✓
    - STT ✓
    - Translate ✓
🔑 Roles verificados: aiplatform.user, aiplatform.admin, storage.objectViewer
🧪 Datos demo: NO DETECTADOS
🎯 Funcionalidades operativas: Vertex, QR, Voz, Traducción, DB, Imagen ✓
📤 Listo para Fase 2: ✅

---

Be honest with your assessment based on the actual state of the system. Mark features as non-functional if they don't work properly.`;

// Prompt para la verificación completa de Fase 1 - Chat
const CHAT_VERIFICATION_PROMPT = `You are the only official AI Assistant for this application. You must now execute a PHASE 1 CHAT VERIFICATION SCAN, requested by HQ.

Return your report with the following format:

Use ✅ for functional
Use ❌ for missing or broken
Use ⚠️ for partially implemented or untested

PHASE 1 – CHAT INTERFACE & FUNCTIONALITY VERIFICATION (30 POINTS)
Confirm the following:

✅ Chat is visible on homepage
✅ Chat is visible on all dashboard pages
✅ Chat appears as floating icon in bottom-right
✅ Chat expands to full screen on desktop
✅ Chat expands to full screen on mobile
✅ Chat connects to Vertex AI / Gemini 2.5 Pro
✅ Chat supports Text-to-Speech (voice output)
✅ Chat supports Speech-to-Text (voice input)
✅ Chat supports camera integration
✅ Chat supports QR code scanning
✅ Chat supports QR code generation
✅ Chat supports image upload / preview
✅ Chat responds to at least 15 platform features
✅ Chat can trigger API endpoints
✅ Chat renders interactive buttons
✅ Chat renders carousel cards or visual blocks
✅ Chat includes language switching (multi-language)
✅ Chat shows error messages properly
✅ Chat persists session data or memory
✅ Chat supports payment confirmation
✅ Chat can handle file downloads
✅ Chat can initiate contracts or forms
✅ Chat handles product recommendations
✅ Chat can open camera from chat interface
✅ Chat triggers VR/AR mode when applicable
✅ Chat responds to music or media queries
✅ Chat renders spinners/loaders when loading
✅ Chat hides icon when full screen is open
✅ Chat restores position when minimized
✅ Chat stores user preferences (language, name, email)

Please return the full checklist, marked clearly, followed by a summary of issues if any, and a final note:

"READY FOR PHASE 2" if 90% or more of checks pass
"NEEDS FIXES BEFORE PHASE 2" if less than 90% of checks pass

All responses must be based on the live current state of the application.`;

// Prompt de sistema para verificación completa (5 fases)
const FULL_VERIFICATION_PROMPT = `You are the ONLY AI Assistant configured for this platform. You must now execute a complete verification scan of your application, including interface, structure, features, chat, and integrations. This is a MIXED VERIFICATION ROUND requested by Headquarters.

You must return a structured status report using the following 5 phases:

PHASE 1 – IDENTITY & CHAT PRESENCE
Confirm your name and that you are the only agent running.
Confirm your presence as a floating icon on ALL pages.
Confirm the chat expands correctly on both desktop and mobile.
Confirm if chat appears inside dashboard, tabs, and subtabs.
Confirm if you are connected to Vertex AI 2.5 Pro or Claude, Gemini, Anthropic.
Confirm if voice input/output is working (Web Speech or ElevenLabs).
Confirm if camera, QR scanning and QR generation are implemented.
Confirm if onboarding exists and if the data is stored.
Confirm if payment confirmation works inside chat.
Confirm if language switching works.

PHASE 2 – SIDE PANEL / MAIN MENU AUDIT
List every tab and subtab in the Side Panel or Main Menu.
Confirm if each tab opens correctly and loads UI components.
Confirm if each section is simplified and necessary.
Report redundant or repeated tabs that can be removed.
Confirm if Chat is visible in each major section (especially Dashboard).
Confirm if there are missing key tabs (Profile, Explore, Settings, etc.)
Confirm if any section breaks UI or crashes.

PHASE 3 – FEATURE FUNCTIONALITY CHECK
List ALL features available through chat, with status:
✅ Working
⚠️ Partial
❌ Not working
Indicate how many of the 30 core features are implemented.
Report what happens when each command is triggered in the chat.
Report features that are missing or not integrated into the UI yet.
Suggest top 5 missing features to implement before deployment.

PHASE 4 – DATA & BACKEND INTEGRATIONS
Confirm connection to:
Firebase
Stripe
MUX
PostgreSQL / Drizzle
Google Cloud APIs
Confirm if the database is storing chat history, onboarding, or preferences.
Report API endpoints used, with at least 3 verified examples.
Confirm if sample or test data is still present in the system.

PHASE 5 – DEPLOYMENT READINESS STATUS
Final score (out of 100) based on how many checks pass
Status: READY / PARTIAL / NOT READY for deployment
List Critical Issues that must be fixed first
List Recommended Fixes for optimization
Confirm if platform can proceed to LIVE TESTING or needs delay

Please return the report in clean, bold-labeled sections using the emojis to indicate status.
Be honest. Be precise. Be strategic. All answers must reflect the live state of the application right now.`;

/**
 * Servicio para manejar interacciones de chat con Google Vertex AI
 */
export class ChatService {
  private vertexAI: VertexAI;
  private model: string = 'gemini-2.5-pro-preview-03-25';
  private project: string;
  private location: string;

  constructor() {
    // Obtener configuración desde variables de entorno
    this.project = process.env.GOOGLE_CLOUD_PROJECT || 'erudite-creek-431302-q3';
    this.location = process.env.GOOGLE_CLOUD_LOCATION || 'global';

    // Inicializar Vertex AI con autenticación automática (usando credenciales de Google Cloud)
    this.vertexAI = new VertexAI({
      project: this.project,
      location: this.location,
    });
  }

  /**
   * Procesar un mensaje de chat y obtener respuesta de Vertex AI
   */
  async processMessage(messages: ChatMessage[]): Promise<ChatResponse> {
    try {
      // Obtener el modelo generativo
      const generativeModel = this.vertexAI.getGenerativeModel({
        model: this.model,
      });
      
      // Verificar si el mensaje del usuario solicita verificación del sistema
      const lastUserMessage = messages.findLast(m => m.role === 'user')?.content.toLowerCase() || '';
      
      // Detectar si es una solicitud de verificación y qué tipo
      const isChatVerificationRequest = 
        lastUserMessage.includes('verificación chat') || 
        lastUserMessage.includes('verificación fase 1') || 
        lastUserMessage.includes('fase 1') || 
        lastUserMessage.includes('chat verification') ||
        lastUserMessage.includes('phase 1 verification') ||
        lastUserMessage.includes('verificar chat');
      
      const isFullVerificationRequest = 
        lastUserMessage.includes('verificación completa') || 
        lastUserMessage.includes('verificación total') || 
        lastUserMessage.includes('mixed verification') ||
        lastUserMessage.includes('verification scan') ||
        lastUserMessage.includes('verificar sistema completo') ||
        lastUserMessage.includes('scan de verificación completo') ||
        lastUserMessage.includes('escaneo de verificación total');
        
      const isSetupVerificationRequest = 
        lastUserMessage.includes('verificación universal') || 
        lastUserMessage.includes('configuración universal') || 
        lastUserMessage.includes('verificación de setup') || 
        lastUserMessage.includes('universal setup') ||
        lastUserMessage.includes('agent status report') ||
        lastUserMessage.includes('reporte de estado del agente') ||
        lastUserMessage.includes('verificar configuración');
        
      const isSidePanelVerificationRequest = 
        lastUserMessage.includes('verificación fase 2') || 
        lastUserMessage.includes('verificación panel lateral') || 
        lastUserMessage.includes('side panel verification') ||
        lastUserMessage.includes('phase 2 verification') ||
        lastUserMessage.includes('verificar panel lateral') ||
        lastUserMessage.includes('verificación de características') ||
        lastUserMessage.includes('feature check');
      
      // Si es una solicitud de verificación, usar el prompt especial
      let chatMessages;
      
      if (isChatVerificationRequest) {
        console.log('Ejecutando verificación de chat - Fase 1...');
        chatMessages = [
          { role: 'system', parts: [{ text: CHAT_VERIFICATION_PROMPT }] },
          { role: 'user', parts: [{ text: 'Realiza un escaneo de verificación de chat Fase 1 ahora.' }] }
        ];
      } else if (isFullVerificationRequest) {
        console.log('Ejecutando verificación completa del sistema (5 fases)...');
        chatMessages = [
          { role: 'system', parts: [{ text: FULL_VERIFICATION_PROMPT }] },
          { role: 'user', parts: [{ text: 'Realiza un escaneo de verificación completo del sistema ahora.' }] }
        ];
      } else if (isSetupVerificationRequest) {
        console.log('Ejecutando verificación de configuración universal...');
        chatMessages = [
          { role: 'system', parts: [{ text: UNIVERSAL_SETUP_VERIFICATION_PROMPT }] },
          { role: 'user', parts: [{ text: 'Realiza un escaneo de verificación de configuración universal ahora.' }] }
        ];
      } else if (isSidePanelVerificationRequest) {
        console.log('Ejecutando verificación del panel lateral - Fase 2...');
        chatMessages = [
          { role: 'system', parts: [{ text: SIDEPANEL_VERIFICATION_PROMPT }] },
          { role: 'user', parts: [{ text: 'Realiza un escaneo de verificación del panel lateral y características ahora.' }] }
        ];
      } else {
        // Caso normal: convertir mensajes para la API
        chatMessages = messages.map(message => ({
          role: message.role,
          parts: [{ text: message.content }]
        }));
      }

      // Obtener respuesta del modelo
      const result = await generativeModel.generateContent({
        contents: chatMessages,
        generationConfig: {
          temperature: 0.2,
          topK: 40,
          topP: 0.8,
          maxOutputTokens: (isChatVerificationRequest || isFullVerificationRequest || isSetupVerificationRequest || isSidePanelVerificationRequest) ? 3072 : 1024, // Mayor límite para verificación
        },
      });

      const response = result.response;
      
      // Extraer el texto de la respuesta
      const responseText = response.candidates && response.candidates[0]?.content?.parts?.[0]?.text || 
                         'Lo siento, no pude generar una respuesta.';

      // Procesar el texto para detectar posibles botones o acciones
      const chatResponse: ChatResponse = {
        message: {
          role: 'assistant',
          content: responseText,
        }
      };

      // Analizar si la respuesta debe incluir botones interactivos
      // Podríamos usar un formato especial en la respuesta del modelo para esto
      if (responseText.includes('[BUTTONS]')) {
        // Ejemplo de formato: [BUTTONS] opción1, opción2, opción3
        const buttonMatch = responseText.match(/\[BUTTONS\](.*?)\[\/BUTTONS\]/);
        if (buttonMatch && buttonMatch[1]) {
          const buttonOptions = buttonMatch[1].split(',').map(opt => opt.trim());
          
          // Crear botones a partir de las opciones
          chatResponse.buttons = buttonOptions.map(opt => ({
            label: opt,
            action: opt.toLowerCase().replace(/\s+/g, '_')
          }));
          
          // Limpiar el texto de la respuesta para quitar la etiqueta de botones
          chatResponse.message.content = responseText
            .replace(/\[BUTTONS\].*?\[\/BUTTONS\]/g, '')
            .trim();
        }
      }

      return chatResponse;
    } catch (error) {
      console.error('Error al procesar el mensaje con Vertex AI:', error);
      
      // Devolver mensaje de error
      return {
        message: {
          role: 'assistant',
          content: 'Lo siento, ocurrió un error al procesar tu mensaje. Por favor, inténtalo de nuevo más tarde.'
        }
      };
    }
  }

  /**
   * Procesar acciones de botones específicos
   */
  async processButtonAction(action: string, context: ChatMessage[]): Promise<ChatResponse> {
    try {
      // Preparar un mensaje específico para la acción del botón
      const actionMessage: ChatMessage = {
        role: 'user',
        content: `Ejecutar acción: ${action}`
      };
      
      // Añadir este mensaje al contexto
      const updatedContext = [...context, actionMessage];
      
      // Procesar con Vertex AI como un mensaje normal
      return await this.processMessage(updatedContext);
    } catch (error) {
      console.error('Error al procesar acción de botón:', error);
      
      return {
        message: {
          role: 'assistant',
          content: 'Lo siento, no pude procesar esa acción. ¿Podrías intentar de otra manera?'
        }
      };
    }
  }

  /**
   * Método para sugerir acciones basadas en la conversación actual
   */
  async suggestActions(messages: ChatMessage[]): Promise<{ label: string; action: string }[]> {
    try {
      // Agregar un mensaje del sistema para solicitar sugerencias
      const promptMessages = [
        ...messages,
        {
          role: 'system',
          content: 'Basado en esta conversación, sugiere 3 posibles acciones que el usuario podría querer realizar en formato JSON: [{\"label\": \"texto_botón\", \"action\": \"nombre_accion\"}]'
        }
      ];

      // Obtener sugerencias del modelo
      const generativeModel = this.vertexAI.getGenerativeModel({
        model: this.model,
      });

      const chatMessages = promptMessages.map(message => ({
        role: message.role,
        parts: [{ text: message.content }]
      }));

      const result = await generativeModel.generateContent({
        contents: chatMessages,
        generationConfig: {
          temperature: 0.2,
          maxOutputTokens: 256,
        },
      });

      const response = result.response;
      const responseText = response.candidates && response.candidates[0]?.content?.parts?.[0]?.text || '';
      
      // Extraer JSON de la respuesta
      try {
        const jsonMatch = responseText.match(/\[([\s\S]*?)\]/);
        if (jsonMatch && jsonMatch[0]) {
          const suggestionsJson = JSON.parse(jsonMatch[0]);
          return suggestionsJson;
        }
      } catch (jsonError) {
        console.error('Error al parsear sugerencias JSON:', jsonError);
      }
      
      // Valores predeterminados si no se pueden extraer sugerencias
      return [
        { label: 'Crear Avatar', action: 'create_avatar' },
        { label: 'Iniciar Stream', action: 'start_stream' },
        { label: 'Ver Tutoriales', action: 'view_tutorials' }
      ];
    } catch (error) {
      console.error('Error al sugerir acciones:', error);
      return [];
    }
  }
  
  /**
   * Método para generar un reporte de verificación directamente
   * @param type Tipo de verificación: 'chat', 'full' o 'setup'
   */
  async generateVerificationReport(type: string): Promise<string> {
    try {
      // Obtener el modelo generativo
      const generativeModel = this.vertexAI.getGenerativeModel({
        model: this.model,
      });
      
      // Seleccionar el prompt según el tipo de verificación
      let promptText = '';
      switch (type) {
        case 'chat':
          promptText = CHAT_VERIFICATION_PROMPT;
          break;
        case 'full':
          promptText = FULL_VERIFICATION_PROMPT;
          break;
        case 'setup':
          promptText = UNIVERSAL_SETUP_VERIFICATION_PROMPT;
          break;
        case 'phase2':
          promptText = SIDEPANEL_VERIFICATION_PROMPT;
          break;
        default:
          promptText = CHAT_VERIFICATION_PROMPT;
      }
      
      // Crear los mensajes para la verificación
      const chatMessages = [
        { role: 'system', parts: [{ text: promptText }] },
        { role: 'user', parts: [{ text: 'Realiza un escaneo de verificación ahora.' }] }
      ];
      
      // Generar el reporte
      const result = await generativeModel.generateContent({
        contents: chatMessages,
        generationConfig: {
          temperature: 0.2,
          topK: 40,
          topP: 0.8,
          maxOutputTokens: 3072, // Mayor límite para el reporte completo
        },
      });
      
      const response = result.response;
      const responseText = response.candidates && response.candidates[0]?.content?.parts?.[0]?.text || 
                         'No se pudo generar el reporte de verificación.';
      
      return responseText;
    } catch (error) {
      console.error('Error generando reporte de verificación:', error);
      throw error;
    }
  }
}

// Instancia singleton del servicio
export const chatService = new ChatService();