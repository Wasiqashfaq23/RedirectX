// Route catalogue generated from the implemented controllers.
import { enhanceOpenApi } from './services/openapi-schemas.js';
export const openapi = enhanceOpenApi({
  openapi: '3.0.3',
  info: {
    title: 'ScaleLink management API',
    version: '2.0.0',
    description:
      'Cookie-authenticated mutations require X-CSRF-Token from sl_csrf plus the configured Origin. API keys use Authorization: Bearer and X-Workspace-Id. Keys with write can modify editor resources; read permits reads; conversions permits event ingestion. Administrator, ownership and account operations require a browser session. Requests are rate limited; inspect HTTP 429, Retry-After and RateLimit-Remaining. JSON bodies are limited to 1 MB. See docs/API.md for validation rules and webhook signature verification.',
  },
  servers: [{ url: '/api/v1' }],
  paths: {
    '/auth/register': {
      post: {
        operationId: 'post_auth_register',
        tags: ['auth'],
        summary: 'POST /auth/register',
        description: 'Public endpoint with rate limiting.',
        security: [],
        parameters: [],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: {
            'application/json': {
              schema: { type: 'object' },
              example: { name: 'Ada', email: 'ada@example.org', password: 'choose-a-unique-long-password' },
            },
          },
        },
      },
    },
    '/auth/login': {
      post: {
        operationId: 'post_auth_login',
        tags: ['auth'],
        summary: 'POST /auth/login',
        description: 'Public endpoint with rate limiting.',
        security: [],
        parameters: [],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: {
            'application/json': {
              schema: { type: 'object' },
              example: { email: 'ada@example.org', password: 'your-password', remember: false },
            },
          },
        },
      },
    },
    '/auth/verify-email': {
      post: {
        operationId: 'post_auth_verify_email',
        tags: ['auth'],
        summary: 'POST /auth/verify-email',
        description: 'Public endpoint with rate limiting.',
        security: [],
        parameters: [],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: {
            'application/json': { schema: { type: 'object' }, example: { token: 'token_from_email' } },
          },
        },
      },
    },
    '/auth/forgot-password': {
      post: {
        operationId: 'post_auth_forgot_password',
        tags: ['auth'],
        summary: 'POST /auth/forgot-password',
        description: 'Public endpoint with rate limiting.',
        security: [],
        parameters: [],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/auth/reset-password': {
      post: {
        operationId: 'post_auth_reset_password',
        tags: ['auth'],
        summary: 'POST /auth/reset-password',
        description: 'Public endpoint with rate limiting.',
        security: [],
        parameters: [],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/auth/me': {
      get: {
        operationId: 'get_auth_me',
        tags: ['auth'],
        summary: 'GET /auth/me',
        description: 'Authenticated account session required.',
        security: [{ cookieAuth: [], csrf: [] }],
        parameters: [],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
      },
    },
    '/auth/resend-verification': {
      post: {
        operationId: 'post_auth_resend_verification',
        tags: ['auth'],
        summary: 'POST /auth/resend-verification',
        description: 'Authenticated account session required.',
        security: [{ cookieAuth: [], csrf: [] }],
        parameters: [],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/auth/logout': {
      post: {
        operationId: 'post_auth_logout',
        tags: ['auth'],
        summary: 'POST /auth/logout',
        description: 'Authenticated account session required.',
        security: [{ cookieAuth: [], csrf: [] }],
        parameters: [],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/auth/sessions': {
      get: {
        operationId: 'get_auth_sessions',
        tags: ['auth'],
        summary: 'GET /auth/sessions',
        description: 'Authenticated account session required.',
        security: [{ cookieAuth: [], csrf: [] }],
        parameters: [],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
      },
    },
    '/auth/sessions/{id}': {
      delete: {
        operationId: 'delete_auth_sessions__id',
        tags: ['auth'],
        summary: 'DELETE /auth/sessions/{id}',
        description: 'Authenticated account session required.',
        security: [{ cookieAuth: [], csrf: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/auth/logout-all': {
      post: {
        operationId: 'post_auth_logout_all',
        tags: ['auth'],
        summary: 'POST /auth/logout-all',
        description: 'Authenticated account session required.',
        security: [{ cookieAuth: [], csrf: [] }],
        parameters: [],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/auth/2fa/setup': {
      post: {
        operationId: 'post_auth_2fa_setup',
        tags: ['auth'],
        summary: 'POST /auth/2fa/setup',
        description: 'Authenticated account session required.',
        security: [{ cookieAuth: [], csrf: [] }],
        parameters: [],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/auth/2fa/enable': {
      post: {
        operationId: 'post_auth_2fa_enable',
        tags: ['auth'],
        summary: 'POST /auth/2fa/enable',
        description: 'Authenticated account session required.',
        security: [{ cookieAuth: [], csrf: [] }],
        parameters: [],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/auth/2fa/disable': {
      post: {
        operationId: 'post_auth_2fa_disable',
        tags: ['auth'],
        summary: 'POST /auth/2fa/disable',
        description: 'Authenticated account session required.',
        security: [{ cookieAuth: [], csrf: [] }],
        parameters: [],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/account': {
      patch: {
        operationId: 'patch_account',
        tags: ['account'],
        summary: 'PATCH /account',
        description: 'Authenticated account session required.',
        security: [{ cookieAuth: [], csrf: [] }],
        parameters: [],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
      delete: {
        operationId: 'delete_account',
        tags: ['account'],
        summary: 'DELETE /account',
        description: 'Authenticated account session required.',
        security: [{ cookieAuth: [], csrf: [] }],
        parameters: [],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/account/preferences': {
      put: {
        operationId: 'put_account_preferences',
        tags: ['account'],
        summary: 'PUT /account/preferences',
        description: 'Authenticated account session required.',
        security: [{ cookieAuth: [], csrf: [] }],
        parameters: [],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/account/email': {
      post: {
        operationId: 'post_account_email',
        tags: ['account'],
        summary: 'POST /account/email',
        description: 'Authenticated account session required.',
        security: [{ cookieAuth: [], csrf: [] }],
        parameters: [],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/account/password': {
      post: {
        operationId: 'post_account_password',
        tags: ['account'],
        summary: 'POST /account/password',
        description: 'Authenticated account session required.',
        security: [{ cookieAuth: [], csrf: [] }],
        parameters: [],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/account/export': {
      get: {
        operationId: 'get_account_export',
        tags: ['account'],
        summary: 'GET /account/export',
        description: 'Authenticated account session required.',
        security: [{ cookieAuth: [], csrf: [] }],
        parameters: [],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
      },
    },
    '/workspaces': {
      get: {
        operationId: 'get_workspaces',
        tags: ['workspaces'],
        summary: 'GET /workspaces',
        description:
          'Workspace membership required. Mutations require VIEWER or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
      },
      post: {
        operationId: 'post_workspaces',
        tags: ['workspaces'],
        summary: 'POST /workspaces',
        description:
          'Workspace membership required. Mutations require VIEWER or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [],
        responses: {
          '201': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: {
            'application/json': {
              schema: { type: 'object' },
              example: { name: 'Marketing', slug: 'marketing-team' },
            },
          },
        },
      },
    },
    '/workspaces/invitations/respond': {
      post: {
        operationId: 'post_workspaces_invitations_respond',
        tags: ['workspaces'],
        summary: 'POST /workspaces/invitations/respond',
        description:
          'Workspace membership required. Mutations require VIEWER or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/workspaces/current': {
      patch: {
        operationId: 'patch_workspaces_current',
        tags: ['workspaces'],
        summary: 'PATCH /workspaces/current',
        description:
          'Workspace membership required. Mutations require ADMIN or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [{ $ref: '#/components/parameters/workspace' }],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
      delete: {
        operationId: 'delete_workspaces_current',
        tags: ['workspaces'],
        summary: 'DELETE /workspaces/current',
        description:
          'Workspace membership required. Mutations require OWNER or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [{ $ref: '#/components/parameters/workspace' }],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/workspaces/current/settings': {
      put: {
        operationId: 'put_workspaces_current_settings',
        tags: ['workspaces'],
        summary: 'PUT /workspaces/current/settings',
        description:
          'Workspace membership required. Mutations require ADMIN or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [{ $ref: '#/components/parameters/workspace' }],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/workspaces/current/members': {
      get: {
        operationId: 'get_workspaces_current_members',
        tags: ['workspaces'],
        summary: 'GET /workspaces/current/members',
        description:
          'Workspace membership required. Mutations require VIEWER or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [{ $ref: '#/components/parameters/workspace' }],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
      },
    },
    '/workspaces/current/invitations': {
      post: {
        operationId: 'post_workspaces_current_invitations',
        tags: ['workspaces'],
        summary: 'POST /workspaces/current/invitations',
        description:
          'Workspace membership required. Mutations require ADMIN or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [{ $ref: '#/components/parameters/workspace' }],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/workspaces/current/invitations/{id}': {
      delete: {
        operationId: 'delete_workspaces_current_invitations__id',
        tags: ['workspaces'],
        summary: 'DELETE /workspaces/current/invitations/{id}',
        description:
          'Workspace membership required. Mutations require ADMIN or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          { $ref: '#/components/parameters/workspace' },
        ],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/workspaces/current/members/{userId}': {
      patch: {
        operationId: 'patch_workspaces_current_members__userId',
        tags: ['workspaces'],
        summary: 'PATCH /workspaces/current/members/{userId}',
        description:
          'Workspace membership required. Mutations require ADMIN or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [
          { name: 'userId', in: 'path', required: true, schema: { type: 'string' } },
          { $ref: '#/components/parameters/workspace' },
        ],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
      delete: {
        operationId: 'delete_workspaces_current_members__userId',
        tags: ['workspaces'],
        summary: 'DELETE /workspaces/current/members/{userId}',
        description:
          'Workspace membership required. Mutations require ADMIN or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [
          { name: 'userId', in: 'path', required: true, schema: { type: 'string' } },
          { $ref: '#/components/parameters/workspace' },
        ],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/workspaces/current/leave': {
      post: {
        operationId: 'post_workspaces_current_leave',
        tags: ['workspaces'],
        summary: 'POST /workspaces/current/leave',
        description:
          'Workspace membership required. Mutations require VIEWER or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [{ $ref: '#/components/parameters/workspace' }],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/workspaces/current/transfer': {
      post: {
        operationId: 'post_workspaces_current_transfer',
        tags: ['workspaces'],
        summary: 'POST /workspaces/current/transfer',
        description:
          'Workspace membership required. Mutations require OWNER or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [{ $ref: '#/components/parameters/workspace' }],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/links': {
      get: {
        operationId: 'get_links',
        tags: ['links'],
        summary: 'GET /links',
        description:
          'Workspace membership required. Mutations require VIEWER or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [
          { $ref: '#/components/parameters/workspace' },
          { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100, default: 25 } },
        ],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
      },
      post: {
        operationId: 'post_links',
        tags: ['links'],
        summary: 'POST /links',
        description:
          'Workspace membership required. Mutations require EDITOR or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [{ $ref: '#/components/parameters/workspace' }],
        responses: {
          '201': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: {
            'application/json': {
              schema: { type: 'object' },
              example: {
                destination: 'https://example.org/launch',
                title: 'Product launch',
                status: 'DRAFT',
              },
            },
          },
        },
      },
    },
    '/links/export': {
      get: {
        operationId: 'get_links_export',
        tags: ['links'],
        summary: 'GET /links/export',
        description:
          'Workspace membership required. Mutations require VIEWER or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [{ $ref: '#/components/parameters/workspace' }],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
      },
    },
    '/links/import': {
      post: {
        operationId: 'post_links_import',
        tags: ['links'],
        summary: 'POST /links/import',
        description:
          'Workspace membership required. Mutations require EDITOR or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [{ $ref: '#/components/parameters/workspace' }],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/links/bulk': {
      post: {
        operationId: 'post_links_bulk',
        tags: ['links'],
        summary: 'POST /links/bulk',
        description:
          'Workspace membership required. Mutations require EDITOR or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [{ $ref: '#/components/parameters/workspace' }],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/links/{id}': {
      get: {
        operationId: 'get_links__id',
        tags: ['links'],
        summary: 'GET /links/{id}',
        description:
          'Workspace membership required. Mutations require VIEWER or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          { $ref: '#/components/parameters/workspace' },
        ],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
      },
      patch: {
        operationId: 'patch_links__id',
        tags: ['links'],
        summary: 'PATCH /links/{id}',
        description:
          'Workspace membership required. Mutations require EDITOR or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          { $ref: '#/components/parameters/workspace' },
        ],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
      delete: {
        operationId: 'delete_links__id',
        tags: ['links'],
        summary: 'DELETE /links/{id}',
        description:
          'Workspace membership required. Mutations require ADMIN or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          { $ref: '#/components/parameters/workspace' },
        ],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/links/{id}/duplicate': {
      post: {
        operationId: 'post_links__id__duplicate',
        tags: ['links'],
        summary: 'POST /links/{id}/duplicate',
        description:
          'Workspace membership required. Mutations require EDITOR or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          { $ref: '#/components/parameters/workspace' },
        ],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/links/{id}/history': {
      get: {
        operationId: 'get_links__id__history',
        tags: ['links'],
        summary: 'GET /links/{id}/history',
        description:
          'Workspace membership required. Mutations require VIEWER or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          { $ref: '#/components/parameters/workspace' },
        ],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
      },
    },
    '/links/{id}/favorite': {
      put: {
        operationId: 'put_links__id__favorite',
        tags: ['links'],
        summary: 'PUT /links/{id}/favorite',
        description:
          'Workspace membership required. Mutations require VIEWER or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          { $ref: '#/components/parameters/workspace' },
        ],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/links/{id}/rules': {
      get: {
        operationId: 'get_links__id__rules',
        tags: ['links'],
        summary: 'GET /links/{id}/rules',
        description:
          'Workspace membership required. Mutations require VIEWER or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          { $ref: '#/components/parameters/workspace' },
        ],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
      },
      put: {
        operationId: 'put_links__id__rules',
        tags: ['links'],
        summary: 'PUT /links/{id}/rules',
        description:
          'Workspace membership required. Mutations require EDITOR or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          { $ref: '#/components/parameters/workspace' },
        ],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/links/{id}/simulate': {
      post: {
        operationId: 'post_links__id__simulate',
        tags: ['links'],
        summary: 'POST /links/{id}/simulate',
        description:
          'Workspace membership required. Mutations require VIEWER or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          { $ref: '#/components/parameters/workspace' },
        ],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/experiments': {
      get: {
        operationId: 'get_experiments',
        tags: ['experiments'],
        summary: 'GET /experiments',
        description:
          'Workspace membership required. Mutations require VIEWER or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [{ $ref: '#/components/parameters/workspace' }],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
      },
    },
    '/experiments/{id}/results': {
      get: {
        operationId: 'get_experiments__id__results',
        tags: ['experiments'],
        summary: 'GET /experiments/{id}/results',
        description:
          'Workspace membership required. Mutations require VIEWER or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          { $ref: '#/components/parameters/workspace' },
        ],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
      },
    },
    '/links/{id}/experiments': {
      post: {
        operationId: 'post_links__id__experiments',
        tags: ['links'],
        summary: 'POST /links/{id}/experiments',
        description:
          'Workspace membership required. Mutations require EDITOR or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          { $ref: '#/components/parameters/workspace' },
        ],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/experiments/{id}': {
      patch: {
        operationId: 'patch_experiments__id',
        tags: ['experiments'],
        summary: 'PATCH /experiments/{id}',
        description:
          'Workspace membership required. Mutations require EDITOR or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          { $ref: '#/components/parameters/workspace' },
        ],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/conversions': {
      post: {
        operationId: 'post_conversions',
        tags: ['conversions'],
        summary: 'POST /conversions',
        description:
          'Workspace membership required. Mutations require VIEWER or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [{ $ref: '#/components/parameters/workspace' }],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: {
            'application/json': {
              schema: { type: 'object' },
              example: { linkId: 'link_id', eventKey: 'unique_external_event_id', goal: 'signup', value: 0 },
            },
          },
        },
      },
    },
    '/approvals': {
      get: {
        operationId: 'get_approvals',
        tags: ['approvals'],
        summary: 'GET /approvals',
        description:
          'Workspace membership required. Mutations require VIEWER or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [{ $ref: '#/components/parameters/workspace' }],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
      },
    },
    '/links/{id}/submit': {
      post: {
        operationId: 'post_links__id__submit',
        tags: ['links'],
        summary: 'POST /links/{id}/submit',
        description:
          'Workspace membership required. Mutations require EDITOR or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          { $ref: '#/components/parameters/workspace' },
        ],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/approvals/{id}/decision': {
      post: {
        operationId: 'post_approvals__id__decision',
        tags: ['approvals'],
        summary: 'POST /approvals/{id}/decision',
        description:
          'Workspace membership required. Mutations require ADMIN or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          { $ref: '#/components/parameters/workspace' },
        ],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/folders': {
      get: {
        operationId: 'get_folders',
        tags: ['folders'],
        summary: 'GET /folders',
        description:
          'Workspace membership required. Mutations require VIEWER or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [{ $ref: '#/components/parameters/workspace' }],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
      },
      post: {
        operationId: 'post_folders',
        tags: ['folders'],
        summary: 'POST /folders',
        description:
          'Workspace membership required. Mutations require EDITOR or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [{ $ref: '#/components/parameters/workspace' }],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/folders/{id}': {
      patch: {
        operationId: 'patch_folders__id',
        tags: ['folders'],
        summary: 'PATCH /folders/{id}',
        description:
          'Workspace membership required. Mutations require EDITOR or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          { $ref: '#/components/parameters/workspace' },
        ],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
      delete: {
        operationId: 'delete_folders__id',
        tags: ['folders'],
        summary: 'DELETE /folders/{id}',
        description:
          'Workspace membership required. Mutations require EDITOR or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          { $ref: '#/components/parameters/workspace' },
        ],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/tags': {
      get: {
        operationId: 'get_tags',
        tags: ['tags'],
        summary: 'GET /tags',
        description:
          'Workspace membership required. Mutations require VIEWER or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [{ $ref: '#/components/parameters/workspace' }],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
      },
      post: {
        operationId: 'post_tags',
        tags: ['tags'],
        summary: 'POST /tags',
        description:
          'Workspace membership required. Mutations require EDITOR or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [{ $ref: '#/components/parameters/workspace' }],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/tags/{id}': {
      patch: {
        operationId: 'patch_tags__id',
        tags: ['tags'],
        summary: 'PATCH /tags/{id}',
        description:
          'Workspace membership required. Mutations require EDITOR or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          { $ref: '#/components/parameters/workspace' },
        ],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
      delete: {
        operationId: 'delete_tags__id',
        tags: ['tags'],
        summary: 'DELETE /tags/{id}',
        description:
          'Workspace membership required. Mutations require EDITOR or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          { $ref: '#/components/parameters/workspace' },
        ],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/campaigns': {
      get: {
        operationId: 'get_campaigns',
        tags: ['campaigns'],
        summary: 'GET /campaigns',
        description:
          'Workspace membership required. Mutations require VIEWER or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [{ $ref: '#/components/parameters/workspace' }],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
      },
      post: {
        operationId: 'post_campaigns',
        tags: ['campaigns'],
        summary: 'POST /campaigns',
        description:
          'Workspace membership required. Mutations require EDITOR or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [{ $ref: '#/components/parameters/workspace' }],
        responses: {
          '201': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: {
            'application/json': {
              schema: { type: 'object' },
              example: { name: 'Spring launch', objective: 'Measure launch interest', status: 'DRAFT' },
            },
          },
        },
      },
    },
    '/campaigns/{id}': {
      patch: {
        operationId: 'patch_campaigns__id',
        tags: ['campaigns'],
        summary: 'PATCH /campaigns/{id}',
        description:
          'Workspace membership required. Mutations require EDITOR or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          { $ref: '#/components/parameters/workspace' },
        ],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
      delete: {
        operationId: 'delete_campaigns__id',
        tags: ['campaigns'],
        summary: 'DELETE /campaigns/{id}',
        description:
          'Workspace membership required. Mutations require ADMIN or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          { $ref: '#/components/parameters/workspace' },
        ],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/campaigns/{id}/duplicate': {
      post: {
        operationId: 'post_campaigns__id__duplicate',
        tags: ['campaigns'],
        summary: 'POST /campaigns/{id}/duplicate',
        description:
          'Workspace membership required. Mutations require EDITOR or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          { $ref: '#/components/parameters/workspace' },
        ],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/campaigns/{id}/goals': {
      put: {
        operationId: 'put_campaigns__id__goals',
        tags: ['campaigns'],
        summary: 'PUT /campaigns/{id}/goals',
        description:
          'Workspace membership required. Mutations require EDITOR or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          { $ref: '#/components/parameters/workspace' },
        ],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/campaigns/{id}/links': {
      put: {
        operationId: 'put_campaigns__id__links',
        tags: ['campaigns'],
        summary: 'PUT /campaigns/{id}/links',
        description:
          'Workspace membership required. Mutations require EDITOR or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          { $ref: '#/components/parameters/workspace' },
        ],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/campaigns/{id}/goal-progress': {
      get: {
        operationId: 'get_campaigns__id__goal_progress',
        tags: ['campaigns'],
        summary: 'GET /campaigns/{id}/goal-progress',
        description:
          'Workspace membership required. Mutations require VIEWER or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          { $ref: '#/components/parameters/workspace' },
        ],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
      },
    },
    '/qr-codes': {
      get: {
        operationId: 'get_qr_codes',
        tags: ['qr-codes'],
        summary: 'GET /qr-codes',
        description:
          'Workspace membership required. Mutations require VIEWER or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [{ $ref: '#/components/parameters/workspace' }],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
      },
      post: {
        operationId: 'post_qr_codes',
        tags: ['qr-codes'],
        summary: 'POST /qr-codes',
        description:
          'Workspace membership required. Mutations require EDITOR or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [{ $ref: '#/components/parameters/workspace' }],
        responses: {
          '201': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/qr-codes/bulk': {
      post: {
        operationId: 'post_qr_codes_bulk',
        tags: ['qr-codes'],
        summary: 'POST /qr-codes/bulk',
        description:
          'Workspace membership required. Mutations require EDITOR or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [{ $ref: '#/components/parameters/workspace' }],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/qr-codes/{id}': {
      patch: {
        operationId: 'patch_qr_codes__id',
        tags: ['qr-codes'],
        summary: 'PATCH /qr-codes/{id}',
        description:
          'Workspace membership required. Mutations require EDITOR or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          { $ref: '#/components/parameters/workspace' },
        ],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
      delete: {
        operationId: 'delete_qr_codes__id',
        tags: ['qr-codes'],
        summary: 'DELETE /qr-codes/{id}',
        description:
          'Workspace membership required. Mutations require EDITOR or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          { $ref: '#/components/parameters/workspace' },
        ],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/qr-codes/{id}/duplicate': {
      post: {
        operationId: 'post_qr_codes__id__duplicate',
        tags: ['qr-codes'],
        summary: 'POST /qr-codes/{id}/duplicate',
        description:
          'Workspace membership required. Mutations require EDITOR or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          { $ref: '#/components/parameters/workspace' },
        ],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/analytics': {
      get: {
        operationId: 'get_analytics',
        tags: ['analytics'],
        summary: 'GET /analytics',
        description:
          'Workspace membership required. Mutations require VIEWER or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [{ $ref: '#/components/parameters/workspace' }],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
      },
    },
    '/dashboard': {
      get: {
        operationId: 'get_dashboard',
        tags: ['dashboard'],
        summary: 'GET /dashboard',
        description:
          'Workspace membership required. Mutations require VIEWER or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [{ $ref: '#/components/parameters/workspace' }],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
      },
    },
    '/reports': {
      get: {
        operationId: 'get_reports',
        tags: ['reports'],
        summary: 'GET /reports',
        description:
          'Workspace membership required. Mutations require VIEWER or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [{ $ref: '#/components/parameters/workspace' }],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
      },
      post: {
        operationId: 'post_reports',
        tags: ['reports'],
        summary: 'POST /reports',
        description:
          'Workspace membership required. Mutations require EDITOR or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [{ $ref: '#/components/parameters/workspace' }],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/reports/{id}': {
      delete: {
        operationId: 'delete_reports__id',
        tags: ['reports'],
        summary: 'DELETE /reports/{id}',
        description:
          'Workspace membership required. Mutations require EDITOR or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          { $ref: '#/components/parameters/workspace' },
        ],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/reports/{id}/share': {
      post: {
        operationId: 'post_reports__id__share',
        tags: ['reports'],
        summary: 'POST /reports/{id}/share',
        description:
          'Workspace membership required. Mutations require ADMIN or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          { $ref: '#/components/parameters/workspace' },
        ],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/reports/shares/{id}': {
      delete: {
        operationId: 'delete_reports_shares__id',
        tags: ['reports'],
        summary: 'DELETE /reports/shares/{id}',
        description:
          'Workspace membership required. Mutations require ADMIN or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          { $ref: '#/components/parameters/workspace' },
        ],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/reports/{id}/schedules': {
      post: {
        operationId: 'post_reports__id__schedules',
        tags: ['reports'],
        summary: 'POST /reports/{id}/schedules',
        description:
          'Workspace membership required. Mutations require ADMIN or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          { $ref: '#/components/parameters/workspace' },
        ],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/reports/schedules/{id}': {
      delete: {
        operationId: 'delete_reports_schedules__id',
        tags: ['reports'],
        summary: 'DELETE /reports/schedules/{id}',
        description:
          'Workspace membership required. Mutations require ADMIN or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          { $ref: '#/components/parameters/workspace' },
        ],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/shared/{token}': {
      get: {
        operationId: 'get_shared__token',
        tags: ['shared'],
        summary: 'GET /shared/{token}',
        description: 'Public endpoint with rate limiting.',
        security: [],
        parameters: [{ name: 'token', in: 'path', required: true, schema: { type: 'string' } }],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
      },
    },
    '/domains': {
      get: {
        operationId: 'get_domains',
        tags: ['domains'],
        summary: 'GET /domains',
        description:
          'Workspace membership required. Mutations require VIEWER or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [{ $ref: '#/components/parameters/workspace' }],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
      },
      post: {
        operationId: 'post_domains',
        tags: ['domains'],
        summary: 'POST /domains',
        description:
          'Workspace membership required. Mutations require ADMIN or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [{ $ref: '#/components/parameters/workspace' }],
        responses: {
          '201': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/domains/{id}/verify': {
      post: {
        operationId: 'post_domains__id__verify',
        tags: ['domains'],
        summary: 'POST /domains/{id}/verify',
        description:
          'Workspace membership required. Mutations require ADMIN or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          { $ref: '#/components/parameters/workspace' },
        ],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/domains/{id}': {
      patch: {
        operationId: 'patch_domains__id',
        tags: ['domains'],
        summary: 'PATCH /domains/{id}',
        description:
          'Workspace membership required. Mutations require ADMIN or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          { $ref: '#/components/parameters/workspace' },
        ],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
      delete: {
        operationId: 'delete_domains__id',
        tags: ['domains'],
        summary: 'DELETE /domains/{id}',
        description:
          'Workspace membership required. Mutations require ADMIN or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          { $ref: '#/components/parameters/workspace' },
        ],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/health': {
      get: {
        operationId: 'get_health',
        tags: ['health'],
        summary: 'GET /health',
        description:
          'Workspace membership required. Mutations require VIEWER or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [{ $ref: '#/components/parameters/workspace' }],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
      },
    },
    '/links/{id}/health-history': {
      get: {
        operationId: 'get_links__id__health_history',
        tags: ['links'],
        summary: 'GET /links/{id}/health-history',
        description:
          'Workspace membership required. Mutations require VIEWER or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          { $ref: '#/components/parameters/workspace' },
        ],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
      },
    },
    '/links/{id}/monitoring': {
      put: {
        operationId: 'put_links__id__monitoring',
        tags: ['links'],
        summary: 'PUT /links/{id}/monitoring',
        description:
          'Workspace membership required. Mutations require EDITOR or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          { $ref: '#/components/parameters/workspace' },
        ],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/links/{id}/check': {
      post: {
        operationId: 'post_links__id__check',
        tags: ['links'],
        summary: 'POST /links/{id}/check',
        description:
          'Workspace membership required. Mutations require EDITOR or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          { $ref: '#/components/parameters/workspace' },
        ],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/security': {
      get: {
        operationId: 'get_security',
        tags: ['security'],
        summary: 'GET /security',
        description:
          'Workspace membership required. Mutations require ADMIN or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [{ $ref: '#/components/parameters/workspace' }],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
      },
    },
    '/security/links/{id}/moderate': {
      post: {
        operationId: 'post_security_links__id__moderate',
        tags: ['security'],
        summary: 'POST /security/links/{id}/moderate',
        description:
          'Workspace membership required. Mutations require ADMIN or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          { $ref: '#/components/parameters/workspace' },
        ],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/api-keys': {
      get: {
        operationId: 'get_api_keys',
        tags: ['api-keys'],
        summary: 'GET /api-keys',
        description:
          'Workspace membership required. Mutations require ADMIN or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [{ $ref: '#/components/parameters/workspace' }],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
      },
      post: {
        operationId: 'post_api_keys',
        tags: ['api-keys'],
        summary: 'POST /api-keys',
        description:
          'Workspace membership required. Mutations require ADMIN or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [{ $ref: '#/components/parameters/workspace' }],
        responses: {
          '201': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: {
            'application/json': {
              schema: { type: 'object' },
              example: { name: 'Integration', scopes: ['read'], dailyQuota: 10000, rateLimit: 120 },
            },
          },
        },
      },
    },
    '/api-keys/{id}/rotate': {
      post: {
        operationId: 'post_api_keys__id__rotate',
        tags: ['api-keys'],
        summary: 'POST /api-keys/{id}/rotate',
        description:
          'Workspace membership required. Mutations require ADMIN or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          { $ref: '#/components/parameters/workspace' },
        ],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/api-keys/{id}': {
      delete: {
        operationId: 'delete_api_keys__id',
        tags: ['api-keys'],
        summary: 'DELETE /api-keys/{id}',
        description:
          'Workspace membership required. Mutations require ADMIN or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          { $ref: '#/components/parameters/workspace' },
        ],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/webhooks': {
      get: {
        operationId: 'get_webhooks',
        tags: ['webhooks'],
        summary: 'GET /webhooks',
        description:
          'Workspace membership required. Mutations require ADMIN or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [{ $ref: '#/components/parameters/workspace' }],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
      },
      post: {
        operationId: 'post_webhooks',
        tags: ['webhooks'],
        summary: 'POST /webhooks',
        description:
          'Workspace membership required. Mutations require ADMIN or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [{ $ref: '#/components/parameters/workspace' }],
        responses: {
          '201': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: {
            'application/json': {
              schema: { type: 'object' },
              example: {
                name: 'Events',
                url: 'https://example.org/webhook',
                events: ['link.created'],
                enabled: true,
              },
            },
          },
        },
      },
    },
    '/webhooks/{id}': {
      patch: {
        operationId: 'patch_webhooks__id',
        tags: ['webhooks'],
        summary: 'PATCH /webhooks/{id}',
        description:
          'Workspace membership required. Mutations require ADMIN or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          { $ref: '#/components/parameters/workspace' },
        ],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
      delete: {
        operationId: 'delete_webhooks__id',
        tags: ['webhooks'],
        summary: 'DELETE /webhooks/{id}',
        description:
          'Workspace membership required. Mutations require ADMIN or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          { $ref: '#/components/parameters/workspace' },
        ],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/webhooks/{id}/rotate': {
      post: {
        operationId: 'post_webhooks__id__rotate',
        tags: ['webhooks'],
        summary: 'POST /webhooks/{id}/rotate',
        description:
          'Workspace membership required. Mutations require ADMIN or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          { $ref: '#/components/parameters/workspace' },
        ],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/webhooks/{id}/test': {
      post: {
        operationId: 'post_webhooks__id__test',
        tags: ['webhooks'],
        summary: 'POST /webhooks/{id}/test',
        description:
          'Workspace membership required. Mutations require ADMIN or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          { $ref: '#/components/parameters/workspace' },
        ],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/webhook-deliveries/{id}/retry': {
      post: {
        operationId: 'post_webhook_deliveries__id__retry',
        tags: ['webhook-deliveries'],
        summary: 'POST /webhook-deliveries/{id}/retry',
        description:
          'Workspace membership required. Mutations require ADMIN or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          { $ref: '#/components/parameters/workspace' },
        ],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/audit-logs': {
      get: {
        operationId: 'get_audit_logs',
        tags: ['audit-logs'],
        summary: 'GET /audit-logs',
        description:
          'Workspace membership required. Mutations require ADMIN or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [
          { $ref: '#/components/parameters/workspace' },
          { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100, default: 25 } },
        ],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
      },
    },
    '/notifications': {
      get: {
        operationId: 'get_notifications',
        tags: ['notifications'],
        summary: 'GET /notifications',
        description: 'Authenticated account session required.',
        security: [{ cookieAuth: [], csrf: [] }],
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100, default: 25 } },
        ],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
      },
    },
    '/notifications/read-all': {
      post: {
        operationId: 'post_notifications_read_all',
        tags: ['notifications'],
        summary: 'POST /notifications/read-all',
        description: 'Authenticated account session required.',
        security: [{ cookieAuth: [], csrf: [] }],
        parameters: [],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/notifications/{id}': {
      patch: {
        operationId: 'patch_notifications__id',
        tags: ['notifications'],
        summary: 'PATCH /notifications/{id}',
        description: 'Authenticated account session required.',
        security: [{ cookieAuth: [], csrf: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/abuse': {
      post: {
        operationId: 'post_abuse',
        tags: ['abuse'],
        summary: 'POST /abuse',
        description: 'Public endpoint with rate limiting.',
        security: [],
        parameters: [],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/admin/overview': {
      get: {
        operationId: 'get_admin_overview',
        tags: ['admin'],
        summary: 'GET /admin/overview',
        description: 'Platform administrator browser session required.',
        security: [{ cookieAuth: [], csrf: [] }],
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100, default: 25 } },
        ],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
      },
    },
    '/admin/users': {
      get: {
        operationId: 'get_admin_users',
        tags: ['admin'],
        summary: 'GET /admin/users',
        description: 'Platform administrator browser session required.',
        security: [{ cookieAuth: [], csrf: [] }],
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100, default: 25 } },
        ],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
      },
    },
    '/admin/users/{id}': {
      patch: {
        operationId: 'patch_admin_users__id',
        tags: ['admin'],
        summary: 'PATCH /admin/users/{id}',
        description: 'Platform administrator browser session required.',
        security: [{ cookieAuth: [], csrf: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/admin/workspaces': {
      get: {
        operationId: 'get_admin_workspaces',
        tags: ['admin'],
        summary: 'GET /admin/workspaces',
        description: 'Platform administrator browser session required.',
        security: [{ cookieAuth: [], csrf: [] }],
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100, default: 25 } },
        ],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
      },
    },
    '/admin/workspaces/{id}': {
      patch: {
        operationId: 'patch_admin_workspaces__id',
        tags: ['admin'],
        summary: 'PATCH /admin/workspaces/{id}',
        description: 'Platform administrator browser session required.',
        security: [{ cookieAuth: [], csrf: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/admin/links': {
      get: {
        operationId: 'get_admin_links',
        tags: ['admin'],
        summary: 'GET /admin/links',
        description: 'Platform administrator browser session required.',
        security: [{ cookieAuth: [], csrf: [] }],
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100, default: 25 } },
        ],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
      },
    },
    '/admin/links/{id}/moderate': {
      post: {
        operationId: 'post_admin_links__id__moderate',
        tags: ['admin'],
        summary: 'POST /admin/links/{id}/moderate',
        description: 'Platform administrator browser session required.',
        security: [{ cookieAuth: [], csrf: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/admin/abuse': {
      get: {
        operationId: 'get_admin_abuse',
        tags: ['admin'],
        summary: 'GET /admin/abuse',
        description: 'Platform administrator browser session required.',
        security: [{ cookieAuth: [], csrf: [] }],
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100, default: 25 } },
        ],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
      },
    },
    '/admin/abuse/{id}': {
      patch: {
        operationId: 'patch_admin_abuse__id',
        tags: ['admin'],
        summary: 'PATCH /admin/abuse/{id}',
        description: 'Platform administrator browser session required.',
        security: [{ cookieAuth: [], csrf: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/admin/blocked-domains': {
      get: {
        operationId: 'get_admin_blocked_domains',
        tags: ['admin'],
        summary: 'GET /admin/blocked-domains',
        description: 'Platform administrator browser session required.',
        security: [{ cookieAuth: [], csrf: [] }],
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100, default: 25 } },
        ],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
      },
      post: {
        operationId: 'post_admin_blocked_domains',
        tags: ['admin'],
        summary: 'POST /admin/blocked-domains',
        description: 'Platform administrator browser session required.',
        security: [{ cookieAuth: [], csrf: [] }],
        parameters: [],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/admin/blocked-domains/{id}': {
      delete: {
        operationId: 'delete_admin_blocked_domains__id',
        tags: ['admin'],
        summary: 'DELETE /admin/blocked-domains/{id}',
        description: 'Platform administrator browser session required.',
        security: [{ cookieAuth: [], csrf: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/admin/domains': {
      get: {
        operationId: 'get_admin_domains',
        tags: ['admin'],
        summary: 'GET /admin/domains',
        description: 'Platform administrator browser session required.',
        security: [{ cookieAuth: [], csrf: [] }],
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100, default: 25 } },
        ],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
      },
    },
    '/admin/security-events': {
      get: {
        operationId: 'get_admin_security_events',
        tags: ['admin'],
        summary: 'GET /admin/security-events',
        description: 'Platform administrator browser session required.',
        security: [{ cookieAuth: [], csrf: [] }],
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100, default: 25 } },
        ],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
      },
    },
    '/admin/audit-logs': {
      get: {
        operationId: 'get_admin_audit_logs',
        tags: ['admin'],
        summary: 'GET /admin/audit-logs',
        description: 'Platform administrator browser session required.',
        security: [{ cookieAuth: [], csrf: [] }],
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100, default: 25 } },
        ],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
      },
    },
    '/admin/settings': {
      get: {
        operationId: 'get_admin_settings',
        tags: ['admin'],
        summary: 'GET /admin/settings',
        description: 'Platform administrator browser session required.',
        security: [{ cookieAuth: [], csrf: [] }],
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100, default: 25 } },
        ],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
      },
      patch: {
        operationId: 'patch_admin_settings',
        tags: ['admin'],
        summary: 'PATCH /admin/settings',
        description: 'Platform administrator browser session required.',
        security: [{ cookieAuth: [], csrf: [] }],
        parameters: [],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/admin/jobs': {
      get: {
        operationId: 'get_admin_jobs',
        tags: ['admin'],
        summary: 'GET /admin/jobs',
        description: 'Platform administrator browser session required.',
        security: [{ cookieAuth: [], csrf: [] }],
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100, default: 25 } },
        ],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
      },
    },
    '/admin/jobs/{id}/retry': {
      post: {
        operationId: 'post_admin_jobs__id__retry',
        tags: ['admin'],
        summary: 'POST /admin/jobs/{id}/retry',
        description: 'Platform administrator browser session required.',
        security: [{ cookieAuth: [], csrf: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
    '/qr-codes/{id}/pdf': {
      post: {
        operationId: 'post_qr_codes__id__pdf',
        tags: ['qr-codes'],
        summary: 'POST /qr-codes/{id}/pdf',
        description:
          'Workspace membership required. Mutations require VIEWER or higher; scoped API keys can access authorized management resources.',
        security: [{ bearerAuth: [] }, { cookieAuth: [], csrf: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          { $ref: '#/components/parameters/workspace' },
        ],
        responses: {
          '200': {
            description: 'Operation succeeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } },
          },
          '400': {
            description: 'Malformed request',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': {
            description: 'Authentication required or expired',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '403': {
            description: 'Role, workspace, scope, verification or CSRF denied',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Resource not found in authorized scope',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'Conflict or stale resource',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '429': {
            description: 'Quota or rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object' }, example: {} } },
        },
      },
    },
  },
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer' },
      cookieAuth: { type: 'apiKey', in: 'cookie', name: 'sl_session' },
      csrf: { type: 'apiKey', in: 'header', name: 'X-CSRF-Token' },
    },
    parameters: {
      workspace: { name: 'X-Workspace-Id', in: 'header', required: true, schema: { type: 'string' } },
    },
    schemas: {
      Envelope: {
        type: 'object',
        properties: {
          data: {},
          meta: {
            type: 'object',
            properties: {
              page: { type: 'integer' },
              limit: { type: 'integer' },
              total: { type: 'integer' },
              pages: { type: 'integer' },
            },
          },
        },
      },
      Error: {
        type: 'object',
        properties: {
          error: {
            type: 'object',
            required: ['code', 'message'],
            properties: { code: { type: 'string' }, message: { type: 'string' }, issues: { type: 'object' } },
          },
        },
      },
      WebhookEvent: {
        type: 'object',
        required: ['id', 'event', 'createdAt', 'data'],
        properties: {
          id: { type: 'string' },
          event: { type: 'string' },
          createdAt: { type: 'string', format: 'date-time' },
          data: { type: 'object' },
        },
      },
    },
  },
});
