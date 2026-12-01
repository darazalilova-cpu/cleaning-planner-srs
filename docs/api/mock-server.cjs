'use strict';

const http = require('node:http');
const collection = require('./cleaning-planner.postman_collection.json');
const defaultPort = 3006;
const examples = collection.item.flatMap(folder => folder.item.flatMap(item => item.response));

function route(url) {
  const resolved = new URL(url.replace('{{base_url}}', 'http://localhost'));
  resolved.searchParams.sort();
  return resolved.pathname + '?' + resolved.searchParams;
}

function createServer() {
  return http.createServer((request, response) => {
    const name = request.headers['x-mock-response-name'];
    const target = route('http://localhost' + request.url);
    const example = examples.find(candidate =>
      candidate.originalRequest.method === request.method &&
      route(candidate.originalRequest.url) === target &&
      (!name || candidate.name === name)
    );

    request.resume();
    if (!example) {
      response.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' });
      response.end(JSON.stringify({ error: 'mock_example_not_found' }));
      return;
    }

    const headers = Object.fromEntries(example.header.map(({ key, value }) => [key, value]));
    response.writeHead(example.code, headers);
    response.end(example.body);
  });
}

if (require.main === module) {
  const port = process.env.PORT === undefined ? defaultPort : Number(process.env.PORT);
  createServer().listen(port, '127.0.0.1', () => {
    console.log(`Mock API доступен на http://127.0.0.1:${port}`);
  });
}

module.exports = { createServer };
