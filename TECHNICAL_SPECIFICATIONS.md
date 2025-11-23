# Technical Specifications - Prompt2Form

## Project Overview
**Name:** Prompt2Form  
**Version:** 1.0.0  
**Type:** AI-Powered Form Builder Platform  
**Architecture:** Full-Stack Web Application with Microservices  

## Technology Stack

### Frontend
- **Framework:** React 18.2.0 with TypeScript 5.2.2
- **Build Tool:** Vite 5.0.8
- **State Management:** React Hooks (useState, useEffect, useContext)
- **Styling:** CSS3 with CSS Modules
- **UI Components:** Custom components with Material Design principles
- **HTTP Client:** Axios 1.6.5
- **Real-time Features:** WebSockets for live updates

### Backend
- **Runtime:** Node.js 18.x
- **Framework:** Express.js 4.18.2
- **CORS:** cors 2.8.5
- **File Upload:** Multer 1.4.5
- **Environment:** dotenv 16.3.1
- **HTTP Client:** Axios for external API calls

### AI & Watson Services Integration
- **IBM watsonx.ai:** Foundation Models (Granite-13b-chat-v2)
- **IBM watsonx Orchestrate:** Workflow automation
- **Watson Speech-to-Text:** Real-time voice transcription
- **Watson Text-to-Speech:** Audio generation
- **Watson Language Translator:** Multi-language support

### Email Service
- **Provider:** Resend API
- **Features:** Transactional emails, form sharing, notifications

### Deployment
- **Container:** Docker with multi-stage builds
- **Cloud Platform:** IBM Cloud Code Engine
- **Registry:** IBM Container Registry
- **Environment:** Production-ready with environment variables

## System Architecture

### Component Architecture
```
┌─────────────────────────────────────────────────────┐
│                    Frontend (React)                  │
├─────────────────────────────────────────────────────┤
│  Components Layer                                    │
│  ├── FormBuilder (Main orchestrator)                 │
│  ├── FormCanvas (Visual editor)                      │
│  ├── SharePanel (Distribution)                       │
│  ├── ResultsPanel (Analytics)                        │
│  ├── LanguageSelector (i18n)                         │
│  ├── STTButton (Voice input)                         │
│  └── TTSButton (Audio output)                        │
├─────────────────────────────────────────────────────┤
│  Services Layer                                      │
│  ├── watsonxService (AI operations)                  │
│  ├── translationService (Multi-language)             │
│  ├── speechToTextService (Voice processing)          │
│  └── textToSpeechService (Audio generation)          │
└─────────────────────────────────────────────────────┘
                           ↕
┌─────────────────────────────────────────────────────┐
│                 Backend (Express.js)                 │
├─────────────────────────────────────────────────────┤
│  API Endpoints                                       │
│  ├── /api/generate-form (AI form creation)           │
│  ├── /api/edit-form (AI form modification)           │
│  ├── /api/translate (Language translation)           │
│  ├── /api/speech-to-text (Voice processing)          │
│  ├── /api/text-to-speech (Audio generation)          │
│  ├── /api/send-emails (Email distribution)           │
│  ├── /api/publish-form (Form deployment)             │
│  ├── /api/submit-response/:formId (Data collection)  │
│  └── /api/responses/:formId (Analytics)              │
└─────────────────────────────────────────────────────┘
                           ↕
┌─────────────────────────────────────────────────────┐
│              External Services Layer                 │
├─────────────────────────────────────────────────────┤
│  ├── IBM watsonx.ai (LLM Processing)                 │
│  ├── IBM watsonx Orchestrate (Workflow)              │
│  ├── Watson STT/TTS (Voice Services)                 │
│  ├── Watson Language Translator                      │
│  └── Resend API (Email Service)                      │
└─────────────────────────────────────────────────────┘
```

## API Specifications

### Core Endpoints

#### 1. Form Generation
```http
POST /api/generate-form
Content-Type: application/json

{
  "prompt": "string - Natural language description"
}

Response: {
  "success": boolean,
  "form": {
    "title": "string",
    "description": "string",
    "questions": Question[]
  }
}
```

#### 2. Form Editing
```http
POST /api/edit-form
Content-Type: application/json

{
  "prompt": "string - Edit instruction",
  "currentForm": FormStructure
}

Response: {
  "success": boolean,
  "form": FormStructure
}
```

#### 3. Translation
```http
POST /api/translate
Content-Type: application/json

{
  "text": "string",
  "targetLanguage": "es|fr|de|it|pt|ja|zh|ar",
  "sourceLanguage": "string",
  "context": "ui|form|error|general"
}

Response: {
  "success": boolean,
  "translatedText": "string"
}
```

#### 4. Speech-to-Text
```http
POST /api/speech-to-text
Content-Type: multipart/form-data

FormData: {
  "audio": File (webm/wav),
  "model": "string"
}

Response: {
  "success": boolean,
  "transcript": "string",
  "confidence": number
}
```

## Data Models

### Question Schema
```typescript
interface Question {
  id: string;
  type: 'text' | 'email' | 'number' | 'date' | 
        'select' | 'textarea' | 'radio' | 'checkbox';
  label: string;
  required: boolean;
  options?: string[];
  placeholder?: string;
  validation?: ValidationRule;
}
```

### Form Structure
```typescript
interface FormStructure {
  id?: string;
  title: string;
  description: string;
  questions: Question[];
  theme?: ThemeConfig;
  settings?: FormSettings;
  createdAt?: Date;
  updatedAt?: Date;
}
```

### Response Schema
```typescript
interface FormResponse {
  id: string;
  formId: string;
  answers: Record<string, any>;
  metadata: {
    source: string;
    timestamp: string;
    ip?: string;
    userAgent?: string;
  };
}
```

## Security Specifications

### Authentication & Authorization
- API key-based authentication for Watson services
- CORS configuration for cross-origin requests
- Environment variable protection for sensitive data
- Secure token handling for IBM Cloud services

### Data Protection
- HTTPS enforcement in production
- Input sanitization and validation
- XSS protection through React's built-in escaping
- SQL injection prevention (using parameterized queries)
- Rate limiting on API endpoints

### Privacy Compliance
- No PII storage without encryption
- Secure form submission handling
- Email address validation and consent
- Data retention policies

## Performance Specifications

### Frontend Performance
- Code splitting for optimal bundle size
- Lazy loading of components
- Optimized re-renders with React.memo
- Debounced API calls
- Client-side caching with service layer

### Backend Performance
- Response caching for translations
- Connection pooling for database
- Async/await for non-blocking operations
- Stream processing for large files
- Compression middleware (gzip)

### AI Processing
- Model: Granite-13b-chat-v2
- Max tokens: 2000 per request
- Temperature: 0.3-0.7 (context-dependent)
- Response time: <3 seconds average
- Concurrent requests: Supported

## Scalability Specifications

### Horizontal Scaling
- Stateless backend design
- Container-based deployment
- Load balancer ready
- Microservices architecture

### Vertical Scaling
- Memory optimization for large forms
- Efficient data structures
- Streaming for large responses
- Batch processing capabilities

## Monitoring & Logging

### Application Monitoring
- Console logging with emoji indicators
- Error tracking and reporting
- Performance metrics collection
- User activity tracking

### Infrastructure Monitoring
- Container health checks
- Resource utilization metrics
- API response time tracking
- Error rate monitoring

## Browser Compatibility

### Supported Browsers
- Chrome 90+ (Full support)
- Firefox 88+ (Full support)
- Safari 14+ (Full support)
- Edge 90+ (Full support)
- Mobile browsers (Responsive design)

### Progressive Enhancement
- Fallback for unsupported features
- Graceful degradation for older browsers
- Mobile-first responsive design
- Touch-friendly interfaces

## Internationalization (i18n)

### Supported Languages
- English (en)
- Spanish (es)
- French (fr)
- German (de)
- Italian (it)
- Portuguese (pt)
- Japanese (ja)
- Chinese (zh)
- Arabic (ar)

### Translation Features
- Real-time UI translation
- Form content translation
- RTL language support
- Locale-specific formatting

## Development Specifications

### Code Standards
- ESLint configuration
- Prettier formatting
- TypeScript strict mode
- Component documentation
- Unit test coverage

### Git Workflow
- Feature branch strategy
- Semantic versioning
- Commit message conventions
- Code review process

### Build Process
- Development: `npm run dev`
- Production: `npm run build`
- Testing: `npm test`
- Linting: `npm run lint`

## Deployment Specifications

### Docker Configuration
- Multi-stage build
- Node.js Alpine base image
- Optimized layer caching
- Environment variable injection

### IBM Cloud Deployment
- Code Engine configuration
- Auto-scaling policies
- Health check endpoints
- Rolling updates

### Environment Variables
```env
NODE_ENV=production
PORT=8080
RESEND_API_KEY=<api_key>
IBM_PROJECT_ID=<project_id>
WATSON_API_KEY=<api_key>
WATSON_URL=<service_url>
```

## Compliance & Standards

### Accessibility (WCAG 2.1)
- Keyboard navigation
- Screen reader support
- Color contrast compliance
- Focus indicators

### Web Standards
- HTML5 semantic markup
- CSS3 modern features
- ES6+ JavaScript
- RESTful API design

### Industry Standards
- OAuth 2.0 ready
- OpenAPI specification
- JSON Schema validation
- HTTP status code compliance