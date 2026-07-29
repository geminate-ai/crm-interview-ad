# Optional Python agent service

This scaffold is for SE candidates who choose and justify a separate agent service.
Intern and ASE candidates should use the default TypeScript implementation.

Create a virtual environment, install `requirements.txt`, then run:

```bash
python -m uvicorn services.agent_python.app.main:app --host 127.0.0.1 --port 8001
```

Configure the TanStack app:

```text
AGENT_SERVICE_URL=http://127.0.0.1:8001/chat
AGENT_SERVICE_SHARED_SECRET=use-the-same-random-value-in-both-processes
```

After installing the Python dependencies, `npm run dev:all` starts the web application
and this service together.

The browser contract remains `POST /api/agent/chat`. The TypeScript gateway owns the
customer session, creates a short-lived CRM token, forwards it in a server-only header,
and relays the service's plain-text stream. Never put that token in a model prompt,
response, or log.
