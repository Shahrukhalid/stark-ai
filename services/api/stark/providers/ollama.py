"""Opt-in loopback Ollama adapter. Never falls back to a cloud provider."""
from __future__ import annotations

import asyncio
import ipaddress
import re
from urllib.parse import urlsplit

import httpx

from .base import ModelRequest, ProviderError
from .openai_compat import OpenAICompatProvider


GENERATE_S = 600  # a small computer can need minutes for a long answer (it arrives in one piece)


class OllamaProvider(OpenAICompatProvider):
    def __init__(self, base_url: str, model: str = '', *, transport=None):
        url = urlsplit(base_url)
        try:
            ip = ipaddress.ip_address(url.hostname or '')
            port = url.port or 11434
        except ValueError:
            ip, port = None, 0
        if (ip is None or not ip.is_loopback or url.scheme != 'http' or url.username or url.password
                or url.path not in ('', '/') or url.query or url.fragment or not 0 < port < 65536):
            raise ValueError('Ollama must use a literal loopback HTTP address, e.g. http://127.0.0.1:11434')
        self._generation_slots = asyncio.Semaphore(2)
        # Rebuilt from the checked parts only, so requests can never leave this machine.
        host = f'[{ip}]' if ip.version == 6 else str(ip)
        self.root = f'http://{host}:{int(port)}'
        self.default_model = model
        super().__init__('ollama', self.root + '/v1', transport=transport, timeout_s=GENERATE_S)

    def _client(self):
        return httpx.AsyncClient(timeout=httpx.Timeout(GENERATE_S, connect=3), transport=self._transport,
                                 trust_env=False, follow_redirects=False)

    async def _json(self, method, path, body=None, timeout=None):
        try:
            async with self._client() as client:
                async with client.stream(method, self.root + path, json=body,
                                         timeout=timeout or (3 if method == 'GET' else 30)) as response:
                    if response.status_code != 200:
                        if response.status_code == 404 and body:
                            raise ProviderError(f"The model {body.get('model')} is not installed in Ollama. Download it "
                                                "on the Models page.", status=400)
                        raise ProviderError(f'Ollama HTTP {response.status_code}', status=response.status_code)
                    raw = bytearray()
                    async for chunk in response.aiter_bytes():
                        raw.extend(chunk)
                        if len(raw) > 4 * 1024 * 1024:
                            raise ProviderError('Ollama response exceeds 4 MiB')
            import json
            data = json.loads(raw)
            if not isinstance(data, dict) or data.get('error'):
                raise ProviderError('Ollama returned an error or invalid response')
            return data
        except httpx.TimeoutException:
            if method == 'GET':
                raise ProviderError('Local Ollama is unavailable') from None
            raise ProviderError('The local model took too long to answer. Try a smaller model.', status=400) from None
        except (httpx.HTTPError, ValueError):
            raise ProviderError('Local Ollama is unavailable or returned invalid JSON') from None

    async def health(self):
        try:
            await self._json('GET', '/api/tags')
            return True, 'Local Ollama reachable'
        except ProviderError:
            return False, 'Local Ollama unavailable'

    async def list_models(self):
        data = await self._json('GET', '/api/tags')
        return [m['name'] for m in data.get('models', []) if isinstance(m, dict) and isinstance(m.get('name'), str)]

    async def inspect_model(self, model):
        if not re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9._:/-]{0,199}', model) or 'cloud' in model.lower():
            raise ProviderError('Choose an installed local model', status=400)
        data = await self._json('POST', '/api/show', {'model': model})
        if data.get('remote_model') or data.get('remote_host'):
            raise ProviderError('Cloud-backed Ollama models are disabled', status=400)
        return data

    async def complete(self, request: ModelRequest):
        from .openai_compat import to_openai_messages, to_openai_tools, from_openai_response
        info = await self.inspect_model(request.model)
        if request.tools and 'tools' not in info.get('capabilities', []):
            raise ProviderError('The selected local model does not advertise tool support', status=400)
        messages = to_openai_messages(request.system, request.messages)
        names = {}
        import json
        for message in messages:
            for call in message.get('tool_calls', []):
                names[call['id']] = call['function']['name']
                arguments = call['function'].get('arguments', '{}')
                if isinstance(arguments, str):
                    call['function']['arguments'] = json.loads(arguments)
            if message['role'] == 'tool':
                message['tool_name'] = names.get(message.get('tool_call_id'), '')
        body = {'model': request.model, 'messages': messages, 'think': False,
                'stream': False, 'options': {'num_predict': request.max_tokens, 'temperature': request.temperature}}
        if request.tools:
            body['tools'] = to_openai_tools(request.tools)
        async with self._generation_slots:  # waiting for a free slot does not count as answering time
            data = await self._json('POST', '/api/chat', body, timeout=httpx.Timeout(GENERATE_S, connect=3))
        if not isinstance(data.get('message'), dict):
            raise ProviderError('Ollama returned no chat message')
        converted = {'choices': [{'message': data['message'],
                                  'finish_reason': 'length' if data.get('done_reason') == 'length' else 'stop'}],
                     'usage': {'prompt_tokens': data.get('prompt_eval_count', 0),
                               'completion_tokens': data.get('eval_count', 0)}}
        result = from_openai_response(converted, self.name, request.model)
        if not result.content:
            raise ProviderError('Local model returned no text or tool calls')
        return result
