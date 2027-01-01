// Verifies that headless Chrome on this machine exposes a real (non-software) WebGPU adapter.
import { chromium } from 'playwright-core';
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const p = await b.newPage(); await p.goto('https://example.com');
console.log(await p.evaluate(async () => { const a = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' }); if (!a) return 'no adapter'; const i = a.info; return JSON.stringify({ vendor: i.vendor, arch: i.architecture, desc: i.description, fallback: i.isFallbackAdapter, f: [...a.features].filter(x => /bc|timestamp|float32|f16|subgroups/.test(x)), tex: a.limits.maxTextureDimension2D, storage: a.limits.maxStorageBuffersPerShaderStage }); }));
await b.close();
