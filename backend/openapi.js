const bearer = [{ bearerAuth: [] }];
const response = description => ({ description });
const body = (type, properties) => ({
  required: true,
  content: { [type]: { schema: { type: 'object', properties, required: Object.keys(properties) } } },
});
const json = properties => body('application/json', properties);
const credentials = json({ email: { type: 'string', format: 'email' }, password: { type: 'string', minLength: 12 } });

export const openapi = {
  openapi: '3.0.3',
  info: { title: 'RAG API', version: '1.0.0' },
  components: { securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer' } } },
  security: bearer,
  paths: {
    '/api/health': { get: { security: [], responses: { 200: response('Running') } } },
    '/api/auth/register': { post: { security: [], requestBody: credentials, responses: { 201: response('JWT issued') } } },
    '/api/auth/login': { post: { security: [], requestBody: credentials, responses: { 200: response('JWT issued') } } },
    '/api/documents': {
      get: { responses: { 200: response('Owned documents') } },
      post: { requestBody: body('multipart/form-data', { file: { type: 'string', format: 'binary' } }), responses: { 201: response('PDF indexed') } },
    },
    '/api/documents/{id}': { delete: {
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
      responses: { 204: response('Deleted'), 404: response('Document missing') },
    } },
    '/api/query': { post: {
      requestBody: json({ question: { type: 'string', maxLength: 2000 } }),
      responses: { 200: response('Answer with page citations') },
    } },
  },
};
