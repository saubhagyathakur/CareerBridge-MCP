import { useEffect, useState } from 'react';
import { Check, Copy, Play, Terminal } from 'lucide-react';
import { apiRequest } from '../lib/api';
import type { McpManifestResponse } from '../types';

export function McpConsoleView() {
  const [manifest, setManifest] = useState<McpManifestResponse | null>(null);
  const [selectedToolName, setSelectedToolName] = useState('analyze_skill_gap');
  const [argsJson, setArgsJson] = useState('');
  const [running, setRunning] = useState(false);
  const [error, setError] = useState('');
  const [trace, setTrace] = useState<{
    jsonRpcRequest: Record<string, unknown>;
    jsonRpcResponse: Record<string, unknown>;
    durationMs: number;
  } | null>(null);
  const [resourceData, setResourceData] = useState<{ uri: string; data: unknown } | null>(null);
  const [copiedConfig, setCopiedConfig] = useState(false);

  useEffect(() => {
    void (async () => {
      try {
        const data = await apiRequest<McpManifestResponse>('/api/mcp/manifest');
        setManifest(data);
        const firstTool = data.tools[0];
        if (firstTool) {
          setSelectedToolName(firstTool.name);
          setArgsJson(JSON.stringify(firstTool.sampleArgs, null, 2));
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load MCP manifest.');
      }
    })();
  }, []);

  function handleSelectTool(toolName: string) {
    setSelectedToolName(toolName);
    setError('');
    const found = manifest?.tools.find((t) => t.name === toolName);
    if (found) {
      setArgsJson(JSON.stringify(found.sampleArgs, null, 2));
    }
  }

  async function handleInvokeTool() {
    setError('');
    setRunning(true);
    try {
      const parsedArgs = JSON.parse(argsJson || '{}') as Record<string, unknown>;
      const res = await apiRequest<{
        jsonRpcRequest: Record<string, unknown>;
        jsonRpcResponse: Record<string, unknown>;
        durationMs: number;
      }>('/api/mcp/call', {
        method: 'POST',
        body: { toolName: selectedToolName, arguments: parsedArgs },
      });
      setTrace(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid JSON arguments or MCP call error.');
    } finally {
      setRunning(false);
    }
  }

  async function handleReadResource(uri: string) {
    setError('');
    try {
      const res = await apiRequest<{ uri: string; data: unknown }>(
        `/api/mcp/resource?uri=${encodeURIComponent(uri)}`,
      );
      setResourceData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to read MCP resource.');
    }
  }

  async function handleCopyConfig() {
    if (!manifest) return;
    await navigator.clipboard.writeText(JSON.stringify(manifest.clientConfigSnippet, null, 2));
    setCopiedConfig(true);
    setTimeout(() => setCopiedConfig(false), 1800);
  }

  return (
    <div className="space-y-6">
      {/* Server Header Summary */}
      <section className="rounded-xl bg-white border border-slate-200 p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              CareerBridge Model Context Protocol Server
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              {manifest
                ? `${manifest.server.name} · v${manifest.server.version} · ${manifest.server.transport}`
                : 'Loading MCP server manifest...'}
            </p>
          </div>
          {manifest && (
            <button
              type="button"
              onClick={handleCopyConfig}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              {copiedConfig ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copiedConfig ? 'Copied Client Config' : 'Copy IDE MCP Config'}</span>
            </button>
          )}
        </div>

        {manifest && (
          <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-1 lg:grid-cols-2 gap-4 items-center">
            <div className="text-xs text-slate-600">
              <span className="font-medium text-slate-800">Streamable HTTP Endpoint:</span>{' '}
              <code className="font-mono text-slate-900 bg-slate-100 px-2 py-0.5 rounded">
                {manifest.server.endpoint}
              </code>
            </div>
            <div className="text-xs text-slate-500 lg:text-right font-mono tabular-nums">
              {manifest.tools.length} Tools Registered · {manifest.resources.length} Resources Exposed
            </div>
          </div>
        )}
      </section>

      {/* Interactive Tool Runner */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-xl bg-white border border-slate-200 p-5">
            <h3 className="text-sm font-semibold text-slate-900">Registered MCP Tools</h3>
            <div className="mt-3 divide-y divide-slate-100">
              {manifest?.tools.map((tool) => {
                const active = tool.name === selectedToolName;
                return (
                  <button
                    key={tool.name}
                    type="button"
                    onClick={() => handleSelectTool(tool.name)}
                    className={`w-full text-left py-3 px-3 rounded-lg transition-colors ${
                      active ? 'bg-blue-50/70 text-slate-900' : 'hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium">{tool.title}</span>
                      <span className="font-mono text-[11px] text-slate-500">{tool.name}</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1 leading-relaxed">{tool.description}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl bg-white border border-slate-200 p-5">
            <h3 className="text-sm font-semibold text-slate-900">MCP Resources</h3>
            <div className="mt-3 space-y-2.5">
              {manifest?.resources.map((res) => (
                <div
                  key={res.uri}
                  className="rounded-lg border border-slate-200 p-3 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-mono text-slate-900 truncate">{res.uri}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{res.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleReadResource(res.uri)}
                    className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                  >
                    Read
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-xl bg-white border border-slate-200 p-5">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <Terminal className="h-4 w-4 text-slate-700" />
                <h3 className="text-sm font-semibold text-slate-900">
                  Tool Playground: <span className="font-mono">{selectedToolName}</span>
                </h3>
              </div>
              <button
                type="button"
                disabled={running}
                onClick={handleInvokeTool}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-60 transition-colors whitespace-nowrap"
              >
                <Play className="h-3.5 w-3.5" />
                <span>{running ? 'Running...' : 'Invoke MCP Tool'}</span>
              </button>
            </div>

            <label className="block text-xs font-medium text-slate-600 mt-4 mb-1.5">
              Tool Arguments (JSON)
            </label>
            <textarea
              rows={7}
              value={argsJson}
              onChange={(e) => setArgsJson(e.target.value)}
              spellCheck={false}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />

            {error && (
              <div className="mt-3 rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                {error}
              </div>
            )}

            {trace && (
              <div className="mt-5 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800">JSON-RPC 2.0 Response</span>
                  <span className="font-mono tabular-nums text-emerald-700">
                    200 OK · {trace.durationMs} ms
                  </span>
                </div>
                <pre className="max-h-80 overflow-auto rounded-lg bg-slate-900 p-4 font-mono text-xs text-slate-100 leading-relaxed">
                  {JSON.stringify(trace.jsonRpcResponse, null, 2)}
                </pre>
              </div>
            )}

            {resourceData && (
              <div className="mt-5 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800">
                    Resource Snapshot ({resourceData.uri})
                  </span>
                  <button
                    type="button"
                    onClick={() => setResourceData(null)}
                    className="text-slate-500 hover:text-slate-900"
                  >
                    Dismiss
                  </button>
                </div>
                <pre className="max-h-72 overflow-auto rounded-lg bg-slate-900 p-4 font-mono text-xs text-slate-100 leading-relaxed">
                  {JSON.stringify(resourceData.data, null, 2)}
                </pre>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
